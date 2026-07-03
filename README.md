# Chat-on-go

A lightweight, real-time anonymous chat application built with **Go** (WebSocket backend) and **vanilla JavaScript** (frontend). No sign-up required — just pick a username and start chatting.

## Features

- **Anonymous chat** — Join instantly with just a username, no accounts needed
- **Direct & group rooms** — Create 1-on-1 or multi-user chat rooms
- **Real-time messaging** — Powered by WebSockets for instant message delivery
- **Image sharing** — Send images as base64-encoded data URLs
- **Online user list** — See who's in the room with live updates
- **Room queue system** — When a room is full, users wait in a FIFO queue and are auto-promoted
- **Auto-reconnect** — Client automatically reconnects on disconnection
- **Dark theme** — GitHub-inspired dark UI
- **Responsive design** — Works on desktop and mobile
- **Docker support** — Multi-stage Docker build for easy deployment
- **In-memory state** — All data is ephemeral; no database required

## Tech Stack

| Layer      | Technology                              |
|------------|-----------------------------------------|
| Backend    | Go 1.21+                                |
| WebSocket  | Gorilla WebSocket v1.5.3                |
| Frontend   | Vanilla HTML5 / CSS3 / JavaScript       |
| Transport  | WebSocket (ws://)                       |
| Container  | Docker (multi-stage build)              |
| Database   | None (in-memory)                        |

## Quick Start

### Local

```bash
cd backend
go build -o chat-server .
./chat-server
```

Open `http://localhost:8080` in your browser.

### Docker

```bash
docker build -t chat-on-go .
docker run -p 8080:8080 chat-on-go
```

## Project Structure

```
├── backend/
│   ├── main.go          # HTTP server + WebSocket route
│   ├── hub.go           # Core logic: Hub, Room, User management
│   ├── go.mod
│   └── go.sum
├── public/
│   ├── index.html       # Single-page application
│   ├── style.css        # Dark-theme UI styles
│   └── script.js        # Client-side WebSocket logic
├── Dockerfile
└── README.md
```

## Future Roadmap

- **End-to-end encryption** — Encrypt messages so only intended recipients can read them
- **Read receipts** — Let users see when their messages have been read
- **Private rooms** — Password-protected or invite-only rooms
- **Theming** — Customizable themes (light mode, accent colors, custom backgrounds)
- **User authentication** — Optional OAuth / account-based login
- **Message persistence** — Store chat history in a database (PostgreSQL / SQLite)
- **File sharing** — Upload and share documents, audio, and video files
- **Typing indicators** — Show when someone is typing in the room
- **User profiles** — Profile pictures, status messages, bio
- **Admin controls** — Room moderation, user kick/ban, message deletion
- **Rate limiting** — Prevent spam and abuse
- **TLS/SSL** — Secure WebSocket (wss://) support
- **Notifications** — Desktop push notifications for new messages
- **Search** — Search through message history
- **Voice/video calls** — WebRTC-based real-time audio and video communication
- **Mobile app** — Native mobile clients (Android / iOS)
