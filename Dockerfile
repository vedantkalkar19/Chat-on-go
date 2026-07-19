# ---- Frontend build ----
FROM denoland/deno:2.9.3 AS frontend

RUN apt-get update && apt-get install -y nodejs npm && rm -rf /var/lib/apt/lists/*

WORKDIR /src/frontend

COPY frontend/deno.json frontend/deno.lock frontend/tailwind.config.js ./
COPY frontend/src/ ./src/
COPY frontend/index.html ./
COPY frontend/build.ts ./

RUN deno task build

# ---- Backend build ----
FROM golang:1.22-alpine AS backend

WORKDIR /src/backend

COPY backend/go.mod backend/go.sum ./
RUN go mod download

COPY backend/ ./
RUN CGO_ENABLED=0 GOOS=linux go build -o /chat-server .

# ---- Runtime stage ----
FROM alpine:3.20

WORKDIR /app/backend

COPY --from=backend /chat-server ./chat-server
COPY --from=frontend /src/public/ /app/public/

EXPOSE 8080

CMD ["./chat-server"]
