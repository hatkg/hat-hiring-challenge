FROM golang:1.25-alpine AS builder

WORKDIR /app

COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -o /bin/worker ./cmd/worker

FROM alpine:3.20

RUN adduser -D -g '' appuser
WORKDIR /app

COPY --from=builder /bin/worker /app/worker
COPY templates /app/templates

ENV HTTP_PORT=43871
EXPOSE 43871

USER appuser
CMD ["/app/worker"]
