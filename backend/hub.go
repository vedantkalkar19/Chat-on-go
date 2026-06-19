package main

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

const (
	MaxRoomsPerUser = 2000
	MaxUsersPerRoom = 1000
	WriteWait       = 10 * time.Second
	PongWait        = 60 * time.Second
	PingPeriod      = (PongWait * 9) / 10
	MaxMessageSize  = 10 << 20
)

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool { return true },
}

func generateID() string {
	b := make([]byte, 8)
	rand.Read(b)
	return hex.EncodeToString(b)
}

type WSMessage struct {
	Type     string     `json:"type"`
	Content  string     `json:"content,omitempty"`
	Sender   string     `json:"sender,omitempty"`
	SenderID string     `json:"sender_id,omitempty"`
	RoomID   string     `json:"room_id,omitempty"`
	IsGroup  bool       `json:"is_group,omitempty"`
	Users    []string   `json:"users,omitempty"`
	UserIDs  []string   `json:"user_ids,omitempty"`
	Position int        `json:"position,omitempty"`
	Time     int64      `json:"time,omitempty"`
	Filename string     `json:"filename,omitempty"`
	Rooms    []RoomInfo `json:"rooms,omitempty"`
}

type RoomInfo struct {
	ID      string `json:"id"`
	IsGroup bool   `json:"is_group"`
	Users   int    `json:"users"`
}

type User struct {
	ID       string
	Username string
	Rooms    map[string]*Room
	Conn     *websocket.Conn
	Send     chan []byte
	Hub      *Hub
	Mu       sync.Mutex
}

type Room struct {
	ID      string
	IsGroup bool
	Users   map[string]*User
	Queue   []*User
	Hub     *Hub
	Mu      sync.Mutex
}

type Hub struct {
	Users      map[string]*User
	Rooms      map[string]*Room
	Register   chan *User
	Unregister chan *User
	Mu         sync.RWMutex
}

func NewHub() *Hub {
	return &Hub{
		Users:      make(map[string]*User),
		Rooms:      make(map[string]*Room),
		Register:   make(chan *User),
		Unregister: make(chan *User),
	}
}

func (h *Hub) Run() {
	for {
		select {
		case user := <-h.Register:
			h.Mu.Lock()
			h.Users[user.ID] = user
			h.Mu.Unlock()
			sendJSON(user, WSMessage{Type: "registered", Content: user.ID})

		case user := <-h.Unregister:
			h.RemoveUser(user)
		}
	}
}

func (h *Hub) RemoveUser(user *User) {
	h.Mu.Lock()
	delete(h.Users, user.ID)
	h.Mu.Unlock()

	for _, room := range user.Rooms {
		h.LeaveRoom(user, room.ID)
	}
	close(user.Send)
}

func (h *Hub) CreateRoom(user *User, isGroup bool) (*Room, error) {
	user.Mu.Lock()
	if len(user.Rooms) >= MaxRoomsPerUser {
		user.Mu.Unlock()
		return nil, fmt.Errorf("max rooms limit reached (2000)")
	}
	user.Mu.Unlock()

	id := generateID()
	room := &Room{
		ID:      id,
		IsGroup: isGroup,
		Users:   make(map[string]*User),
		Hub:     h,
	}
	room.Users[user.ID] = user

	h.Mu.Lock()
	h.Rooms[id] = room
	h.Mu.Unlock()

	user.Mu.Lock()
	user.Rooms[id] = room
	user.Mu.Unlock()

	return room, nil
}

func (h *Hub) JoinRoom(user *User, roomID string) error {
	h.Mu.RLock()
	room, exists := h.Rooms[roomID]
	h.Mu.RUnlock()

	if !exists {
		return fmt.Errorf("room not found")
	}

	room.Mu.Lock()
	defer room.Mu.Unlock()

	// Already in room — re-send room_joined so client can open the view
	if _, ok := room.Users[user.ID]; ok {
		sendJSON(user, WSMessage{
			Type:    "room_joined",
			RoomID:  roomID,
			IsGroup: room.IsGroup,
		})
		h.broadcastRoomUsers(room)
		return nil
	}

	user.Mu.Lock()
	if len(user.Rooms) >= MaxRoomsPerUser {
		user.Mu.Unlock()
		return fmt.Errorf("max rooms limit reached (2000)")
	}
	user.Mu.Unlock()

	if len(room.Users) >= MaxUsersPerRoom {
		room.Queue = append(room.Queue, user)
		pos := len(room.Queue)
		sendJSON(user, WSMessage{
			Type:     "waiting",
			RoomID:   roomID,
			Position: pos,
		})
		return nil
	}

	room.Users[user.ID] = user
	user.Mu.Lock()
	user.Rooms[roomID] = room
	user.Mu.Unlock()

	// Send room_joined first so client sets currentRoom before user_list arrives
	sendJSON(user, WSMessage{
		Type:    "room_joined",
		RoomID:  roomID,
		IsGroup: room.IsGroup,
	})

	// Broadcast "user_joined" system message to everyone else in the room
	for _, u := range room.Users {
		if u.ID != user.ID {
			sendJSON(u, WSMessage{
				Type:    "user_joined",
				RoomID:  roomID,
				Content: user.Username,
			})
		}
	}

	h.broadcastRoomUsers(room)

	return nil
}

func (h *Hub) LeaveRoom(user *User, roomID string) {
	h.Mu.RLock()
	room, exists := h.Rooms[roomID]
	h.Mu.RUnlock()

	if !exists {
		return
	}

	room.Mu.Lock()
	defer room.Mu.Unlock()

	for i, q := range room.Queue {
		if q.ID == user.ID {
			room.Queue = append(room.Queue[:i], room.Queue[i+1:]...)
			return
		}
	}

	if _, ok := room.Users[user.ID]; !ok {
		return
	}

	delete(room.Users, user.ID)
	user.Mu.Lock()
	delete(user.Rooms, roomID)
	user.Mu.Unlock()

	isEmpty := len(room.Users) == 0

	// For 1-on-1 rooms, delete when the other person leaves/disconnects
	if !room.IsGroup && isEmpty {
		h.Mu.Lock()
		delete(h.Rooms, roomID)
		h.Mu.Unlock()
		return
	}

	// For group rooms that are now empty, just delete
	if isEmpty {
		h.Mu.Lock()
		delete(h.Rooms, roomID)
		h.Mu.Unlock()
		return
	}

	// Notify remaining users
	for _, u := range room.Users {
		sendJSON(u, WSMessage{
			Type:    "user_left",
			RoomID:  roomID,
			Content: user.Username,
		})
	}

	h.broadcastRoomUsers(room)

	// Promote from queue
	for len(room.Queue) > 0 && len(room.Users) < MaxUsersPerRoom {
		nextUser := room.Queue[0]
		room.Queue = room.Queue[1:]
		room.Users[nextUser.ID] = nextUser
		nextUser.Mu.Lock()
		nextUser.Rooms[roomID] = room
		nextUser.Mu.Unlock()

		sendJSON(nextUser, WSMessage{
			Type:   "promoted",
			RoomID: roomID,
		})
		sendJSON(nextUser, WSMessage{
			Type:    "room_joined",
			RoomID:  roomID,
			IsGroup: room.IsGroup,
		})

		for _, u := range room.Users {
			if u.ID != nextUser.ID {
				sendJSON(u, WSMessage{
					Type:    "user_joined",
					RoomID:  roomID,
					Content: nextUser.Username,
				})
			}
		}

		h.broadcastRoomUsers(room)
	}
}

func (h *Hub) HandleMessage(user *User, msg WSMessage) {
	switch msg.Type {
	case "create_room":
		room, err := h.CreateRoom(user, msg.IsGroup)
		if err != nil {
			sendJSON(user, WSMessage{Type: "error", Content: err.Error()})
			return
		}
		sendJSON(user, WSMessage{
			Type:    "room_created",
			RoomID:  room.ID,
			IsGroup: room.IsGroup,
		})
		room.Mu.Lock()
		h.broadcastRoomUsers(room)
		room.Mu.Unlock()

	case "join_room":
		err := h.JoinRoom(user, msg.RoomID)
		if err != nil {
			sendJSON(user, WSMessage{Type: "error", Content: err.Error()})
		}

	case "leave_room":
		// Explicit leave — always allowed, even for 1-on-1
		h.LeaveRoom(user, msg.RoomID)
		sendJSON(user, WSMessage{Type: "room_left", RoomID: msg.RoomID})

	case "send_message", "send_image":
		h.broadcastToRoom(msg.RoomID, WSMessage{
			Type:     msg.Type,
			RoomID:   msg.RoomID,
			Content:  msg.Content,
			Sender:   user.Username,
			SenderID: user.ID,
			Time:     time.Now().UnixMilli(),
			Filename: msg.Filename,
		})

	case "list_rooms":
		rooms := make([]RoomInfo, 0, len(user.Rooms))
		for _, r := range user.Rooms {
			r.Mu.Lock()
			rooms = append(rooms, RoomInfo{
				ID:      r.ID,
				IsGroup: r.IsGroup,
				Users:   len(r.Users),
			})
			r.Mu.Unlock()
		}
		sendJSON(user, WSMessage{Type: "room_list", Rooms: rooms})

	case "set_username":
		user.Mu.Lock()
		user.Username = msg.Content
		user.Mu.Unlock()
		sendJSON(user, WSMessage{Type: "username_set", Content: msg.Content})
	}
}

func (h *Hub) broadcastToRoom(roomID string, msg WSMessage) {
	h.Mu.RLock()
	room, exists := h.Rooms[roomID]
	h.Mu.RUnlock()

	if !exists {
		return
	}

	room.Mu.Lock()
	defer room.Mu.Unlock()

	for _, u := range room.Users {
		sendJSON(u, msg)
	}
}

func (h *Hub) broadcastRoomUsers(room *Room) {
	usernames := make([]string, 0, len(room.Users))
	userIDs := make([]string, 0, len(room.Users))
	for _, u := range room.Users {
		usernames = append(usernames, u.Username)
		userIDs = append(userIDs, u.ID)
	}

	msg := WSMessage{
		Type:    "user_list",
		RoomID:  room.ID,
		IsGroup: room.IsGroup,
		Users:   usernames,
		UserIDs: userIDs,
	}

	for _, u := range room.Users {
		sendJSON(u, msg)
	}
}

func sendJSON(user *User, msg WSMessage) {
	data, err := json.Marshal(msg)
	if err != nil {
		return
	}
	select {
	case user.Send <- data:
	default:
	}
}

func handleWebSocket(hub *Hub, w http.ResponseWriter, r *http.Request) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Println("Upgrade error:", err)
		return
	}

	user := &User{
		ID:       generateID(),
		Username: fmt.Sprintf("User_%s", generateID()[:4]),
		Rooms:    make(map[string]*Room),
		Conn:     conn,
		Send:     make(chan []byte, 256),
		Hub:      hub,
	}

	hub.Register <- user

	go user.writePump()
	go user.readPump()
}

func (u *User) readPump() {
	defer func() {
		u.Hub.Unregister <- u
		u.Conn.Close()
	}()

	u.Conn.SetReadLimit(MaxMessageSize)
	u.Conn.SetReadDeadline(time.Now().Add(PongWait))
	u.Conn.SetPongHandler(func(string) error {
		u.Conn.SetReadDeadline(time.Now().Add(PongWait))
		return nil
	})

	for {
		_, message, err := u.Conn.ReadMessage()
		if err != nil {
			break
		}

		var msg WSMessage
		if err := json.Unmarshal(message, &msg); err != nil {
			continue
		}

		u.Hub.HandleMessage(u, msg)
	}
}

func (u *User) writePump() {
	ticker := time.NewTicker(PingPeriod)
	defer func() {
		ticker.Stop()
		u.Conn.Close()
	}()

	for {
		select {
		case message, ok := <-u.Send:
			u.Conn.SetWriteDeadline(time.Now().Add(WriteWait))
			if !ok {
				u.Conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}

			w, err := u.Conn.NextWriter(websocket.TextMessage)
			if err != nil {
				return
			}
			w.Write(message)

			n := len(u.Send)
			for i := 0; i < n; i++ {
				w.Write([]byte("\n"))
				w.Write(<-u.Send)
			}

			if err := w.Close(); err != nil {
				return
			}

		case <-ticker.C:
			u.Conn.SetWriteDeadline(time.Now().Add(WriteWait))
			if err := u.Conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}
