# ---- Frontend build ----
FROM node:20-alpine AS frontend

WORKDIR /src/frontend

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build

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
