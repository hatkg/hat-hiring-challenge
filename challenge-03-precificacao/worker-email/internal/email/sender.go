package email

import "context"

type Sender interface {
	Send(ctx context.Context, to, subject, htmlBody, textBody string) error
}
