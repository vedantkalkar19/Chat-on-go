# ---- Build stage ----
FROM golang:1.22-alpine AS builder

WORKDIR /src/backend

# Cache dependencies first
COPY backend/go.mod backend/go.sum ./
RUN go mod download

# Copy the rest of the backend source and build a static binary
COPY backend/ ./
RUN CGO_ENABLED=0 GOOS=linux go build -o /chat-server .

# ---- Runtime stage ----
FROM alpine:3.20

# main.go serves static files from "../public" relative to its own
# working directory, so we keep that same backend/public sibling layout.
WORKDIR /app/backend

COPY --from=builder /chat-server ./chat-server
COPY public/ /app/public/

EXPOSE 8080

CMD ["./chat-server"]
