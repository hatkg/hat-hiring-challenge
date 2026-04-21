package consumer

import (
	"bytes"
	"context"
	"encoding/json"
	"log"
	"text/template"
	"time"

	"github.com/rabbitmq/amqp091-go"

	"pricing-email-worker/internal/email"
	"pricing-email-worker/model"
)

type RabbitConsumer struct {
	conn         *amqp091.Connection
	ch           *amqp091.Channel
	queueName    string
	retryQueue   string
	sender       email.Sender
	maxRetry     int
	subject      string
	htmlTemplate *template.Template
	textTemplate *template.Template
	alertEmail   string
}

func NewRabbitConsumer(
	amqpURL, queueName, retryQueue string,
	sender email.Sender,
	maxRetry int,
	subject, htmlBody, textBody, alertEmail string,
) (*RabbitConsumer, error) {
	conn, err := amqp091.Dial(amqpURL)
	if err != nil {
		return nil, err
	}

	ch, err := conn.Channel()
	if err != nil {
		_ = conn.Close()
		return nil, err
	}

	if _, err := ch.QueueDeclare(queueName, true, false, false, false, nil); err != nil {
		_ = ch.Close()
		_ = conn.Close()
		return nil, err
	}

	if _, err := ch.QueueDeclare(retryQueue, true, false, false, false, nil); err != nil {
		_ = ch.Close()
		_ = conn.Close()
		return nil, err
	}

	if err := ch.Qos(1, 0, false); err != nil {
		_ = ch.Close()
		_ = conn.Close()
		return nil, err
	}

	htmlTpl, err := template.New("html").Parse(htmlBody)
	if err != nil {
		_ = ch.Close()
		_ = conn.Close()
		return nil, err
	}

	textTpl, err := template.New("text").Parse(textBody)
	if err != nil {
		_ = ch.Close()
		_ = conn.Close()
		return nil, err
	}

	return &RabbitConsumer{
		conn:         conn,
		ch:           ch,
		queueName:    queueName,
		retryQueue:   retryQueue,
		sender:       sender,
		maxRetry:     maxRetry,
		subject:      subject,
		htmlTemplate: htmlTpl,
		textTemplate: textTpl,
		alertEmail:   alertEmail,
	}, nil
}

func (c *RabbitConsumer) Start(ctx context.Context) error {
	mainMsgs, err := c.ch.Consume(c.queueName, "", false, false, false, false, nil)
	if err != nil {
		return err
	}

	retryMsgs, err := c.ch.Consume(c.retryQueue, "", false, false, false, false, nil)
	if err != nil {
		return err
	}

	log.Printf("consumindo filas: main=%s retry=%s", c.queueName, c.retryQueue)

	for {
		select {
		case <-ctx.Done():
			return nil
		case d, ok := <-mainMsgs:
			if !ok {
				return nil
			}
			c.handleMessage(ctx, d)
		case d, ok := <-retryMsgs:
			if !ok {
				return nil
			}
			c.handleMessage(ctx, d)
		}
	}
}

func (c *RabbitConsumer) handleMessage(ctx context.Context, d amqp091.Delivery) {
	var event model.HighDiscountEvent
	if err := json.Unmarshal(d.Body, &event); err != nil {
		log.Printf("payload invalido: %v", err)
		_ = d.Nack(false, false)
		return
	}

	if c.alertEmail == "" {
		log.Printf("ALERT_EMAIL nao configurado, descartando evento approval=%s", event.Payload.ApprovalID)
		_ = d.Ack(false)
		return
	}

	htmlBody, textBody, err := c.render(event)
	if err != nil {
		log.Printf("erro renderizando template: %v", err)
		_ = d.Nack(false, false)
		return
	}

	sendCtx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()

	err = c.sender.Send(sendCtx, c.alertEmail, c.subject, htmlBody, textBody)
	if err == nil {
		log.Printf("alert enviado: approval=%s proposal=%s to=%s accumulated=%.2f%%",
			event.Payload.ApprovalID, event.Payload.ProposalID, c.alertEmail, event.Payload.AccumulatedDiscount)
		_ = d.Ack(false)
		return
	}

	if event.Attempt >= c.maxRetry {
		log.Printf("max retry atingido: approval=%s err=%v", event.Payload.ApprovalID, err)
		_ = d.Ack(false)
		return
	}

	if retryErr := c.publishRetry(event); retryErr != nil {
		log.Printf("erro publicando retry approval=%s: %v", event.Payload.ApprovalID, retryErr)
		_ = d.Nack(false, true)
		return
	}

	log.Printf("envio falhou, retry publicado: approval=%s attempt=%d err=%v",
		event.Payload.ApprovalID, event.Attempt+1, err)
	_ = d.Ack(false)
}

func (c *RabbitConsumer) render(event model.HighDiscountEvent) (string, string, error) {
	data := map[string]any{
		"ProposalID":          event.Payload.ProposalID,
		"ApprovalID":          event.Payload.ApprovalID,
		"ApproverLevel":       event.Payload.ApproverLevel,
		"ApproverName":        event.Payload.ApproverName,
		"DiscountApplied":     event.Payload.DiscountApplied,
		"AccumulatedDiscount": event.Payload.AccumulatedDiscount,
		"PreviousAccumulated": event.Payload.PreviousAccumulated,
		"Threshold":           event.Payload.Threshold,
		"OccurredAt":          event.OccurredAt.Format(time.RFC3339),
	}

	var htmlBuf bytes.Buffer
	if err := c.htmlTemplate.Execute(&htmlBuf, data); err != nil {
		return "", "", err
	}

	var textBuf bytes.Buffer
	if err := c.textTemplate.Execute(&textBuf, data); err != nil {
		return "", "", err
	}

	return htmlBuf.String(), textBuf.String(), nil
}

func (c *RabbitConsumer) publishRetry(event model.HighDiscountEvent) error {
	retryEvent := event
	retryEvent.Attempt = event.Attempt + 1

	body, err := json.Marshal(retryEvent)
	if err != nil {
		return err
	}

	return c.ch.PublishWithContext(
		context.Background(),
		"",
		c.retryQueue,
		false,
		false,
		amqp091.Publishing{
			ContentType:  "application/json",
			DeliveryMode: amqp091.Persistent,
			Body:         body,
		},
	)
}

func (c *RabbitConsumer) Close() {
	if c.ch != nil {
		_ = c.ch.Close()
	}
	if c.conn != nil {
		_ = c.conn.Close()
	}
}
