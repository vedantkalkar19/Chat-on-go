# Chat-on-go

A lightweight, real-time anonymous chat application built with **Go** (WebSocket backend) and **TypeScript** (frontend). No sign-up required — just pick a username and start chatting. Also available as a **Tauri desktop app**.

## Features

- **Anonymous chat** — Join instantly with just a username, no accounts needed
- **Direct & group rooms** — Create 1-on-1 or multi-user chat rooms
- **Real-time messaging** — Powered by WebSockets for instant message delivery
- **Image sharing** — Send images as base64-encoded data URLs
- **Online user list** — See who's in the room with live updates
- **Room queue system** — When a room is full, users wait in a FIFO queue and are auto-promoted
- **Auto-reconnect** — Client automatically reconnects on disconnection
- **Docker support** — Multi-stage Docker build for easy deployment
- **In-memory state** — All data is ephemeral; no database required

## Tech Stack

| Layer        | Technology                             |
|--------------|----------------------------------------|
| Backend      | Go 1.21+                               |
| WebSocket    | Gorilla WebSocket v1.5.3               |
| Frontend     | Deno + TypeScript + Tailwind CSS        |
| Desktop      | Tauri v1 (Rust + Vue 3)                |
| Transport    | WebSocket (ws://)                      |
| Container    | Docker (multi-stage build)             |
| Database     | None (in-memory)                       |

## Prerequisites

- **Go** 1.21+
- **Deno** 1.41+ (for building the frontend)
- **Rust toolchain** (only for the Tauri desktop app)
- **Docker** (optional, for containerized deployment)

## Quick Start

### Web

```bash
# Build the frontend (requires Deno)
cd frontend
deno task build

# Start the backend
cd ../backend
go build -o chat-server .
./chat-server
# Open http://localhost:8080
```

### Desktop (Tauri)

```bash
cd desktop
npm install
npm run tauri dev    # requires Rust toolchain
```

### Docker

```bash
docker build -t chat-on-go .
docker run -p 8080:8080 chat-on-go
```

### Frontend development

```bash
cd frontend
deno task dev            # builds to ../public/
deno task build          # same as above (production build)
```

## Project Structure

```
├── backend/
│   ├── main.go              # HTTP server + WebSocket route
│   ├── hub.go               # Core logic: Hub, Room, User management
│   ├── go.mod
│   └── go.sum
├── frontend/                # Deno + TypeScript web frontend (source)
│   ├── src/
│   │   ├── main.ts              # App entry point + view router
│   │   ├── state.ts             # Shared WebSocket store
│   │   ├── style.css
│   │   └── views/
│   │       ├── login.ts
│   │       ├── menu.ts
│   │       ├── chat.ts
│   │       └── waiting.ts
│   ├── index.html
│   ├── build.ts             # Deno build script (bundles to ../public/)
│   ├── deno.json
│   ├── tailwind.config.js
│   └── deno.lock
├── desktop/                 # Tauri desktop app (source)
│   ├── src/                 # Vue 3 frontend (minimal theme)
│   │   ├── components/
│   │   └── composables/
│   ├── src-tauri/           # Rust backend
│   │   ├── src/main.rs
│   │   ├── Cargo.toml
│   │   └── tauri.conf.json
│   ├── index.html
│   └── package.json
├── public/                  # Built frontend (served by backend)
│   ├── index.html
│   ├── app.js
│   ├── style.css
│   └── assets/
├── Dockerfile
└── README.md
```

## WebSocket Protocol

All communication uses newline-delimited JSON over a single WebSocket connection at `/ws`.

### Client → Server

| type          | Fields                      | Description                |
|---------------|-----------------------------|----------------------------|
| set_username  | content (string)            | Set display name           |
| create_room   | is_group (bool)             | Create a chat room         |
| join_room     | room_id (string)            | Join an existing room      |
| leave_room    | room_id (string)            | Leave a room               |
| send_message  | room_id, content            | Send a text message        |
| send_image    | room_id, content, filename  | Send an image              |
| list_rooms    | —                           | Request user's room list   |

### Server → Client

| type          | Fields                                | Description                  |
|---------------|---------------------------------------|------------------------------|
| registered    | content (user ID)                     | Assigned after connect       |
| username_set  | content (username)                    | Username confirmed           |
| room_created  | room_id, is_group                     | Room created                 |
| room_joined   | room_id, is_group                     | Joined a room                |
| room_left     | room_id                               | Left a room                  |
| room_list     | rooms (array)                         | User's room list             |
| user_list     | room_id, users, user_ids, is_group    | Online users in room         |
| new_message   | room_id, sender, content, time        | New text message             |
| new_image     | room_id, sender, content, time        | New image message            |
| user_joined   | room_id, content (username)           | User joined notification     |
| user_left     | room_id, content (username)           | User left notification       |
| room_deleted  | room_id                               | Room was deleted             |
| waiting       | room_id, position (int)              | Placed in join queue         |
| promoted      | room_id, is_group                     | Promoted from queue to room  |
| error         | content                               | Error message                |

## Future Roadmap

- **End-to-end encryption** — Encrypt messages so only intended recipients can read them
- **Read receipts** — Let users see when their messages have been read
- **Private rooms** — Password-protected or invite-only rooms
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
