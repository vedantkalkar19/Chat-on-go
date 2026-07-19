/// <reference lib="dom" />
/// <reference lib="dom.iterable" />

export interface User {
  name: string;
  id: string;
}

export interface Message {
  type: "text" | "image" | "system";
  sender?: string;
  content?: string;
  time?: string;
  senderId?: string;
  filename?: string;
  text?: string;
}

export interface Room {
  id: string;
  is_group: boolean;
  users: number;
}

export interface AppState {
  ws: WebSocket | null;
  userId: string | null;
  username: string;
  currentRoom: string | null;
  currentRoomIsGroup: boolean;
  currentView: "login" | "menu" | "chat" | "waiting";
  messages: Record<string, Message[]>;
  userList: User[];
  userCount: number;
  rooms: Room[];
  queuePosition: number | null;
  isConnected: boolean;
  toastMessage: string;
  toastVisible: boolean;
  toastTimer: number | null;
}

type Listener = () => void;

const listeners: Listener[] = [];

export const state: AppState = {
  ws: null,
  userId: null,
  username: "",
  currentRoom: null,
  currentRoomIsGroup: false,
  currentView: "login",
  messages: {},
  userList: [],
  userCount: 0,
  rooms: [],
  queuePosition: null,
  isConnected: false,
  toastMessage: "",
  toastVisible: false,
  toastTimer: null,
};

export function subscribe(listener: Listener): () => void {
  listeners.push(listener);
  return () => {
    const idx = listeners.indexOf(listener);
    if (idx !== -1) listeners.splice(idx, 1);
  };
}

function notify(): void {
  for (const fn of listeners) fn();
}

function set<K extends keyof AppState>(key: K, value: AppState[K]): void {
  (state as any)[key] = value;
  notify();
}

let reconnectTimer: number | null = null;

export function showToast(message: string, duration = 3000): void {
  set("toastMessage", message);
  set("toastVisible", true);
  if (state.toastTimer) clearTimeout(state.toastTimer);
  set(
    "toastTimer",
    setTimeout(() => set("toastVisible", false), duration) as unknown as number
  );
}

export function escapeHtml(text: string): string {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

export function send(data: Record<string, unknown>): void {
  if (state.ws && state.ws.readyState === WebSocket.OPEN) {
    state.ws.send(JSON.stringify(data));
  }
}

function handleMessage(msg: Record<string, any>): void {
  switch (msg.type) {
    case "registered":
      set("userId", msg.content);
      break;

    case "username_set":
      set("username", msg.content);
      set("currentView", "menu");
      break;

    case "room_created":
    case "room_joined":
      set("currentRoom", msg.room_id);
      set("currentRoomIsGroup", msg.is_group);
      if (!state.messages[msg.room_id]) {
        state.messages[msg.room_id] = [];
      }
      set("currentView", "chat");
      break;

    case "room_left":
      if (state.currentRoom === msg.room_id) {
        set("currentRoom", null);
        set("currentRoomIsGroup", false);
      }
      set("currentView", "menu");
      break;

    case "room_list":
      set("rooms", msg.rooms || []);
      break;

    case "user_list":
      set(
        "userList",
        (msg.users || []).map((name: string, i: number) => ({
          name,
          id: msg.user_ids?.[i],
        }))
      );
      set("userCount", msg.users?.length || 0);
      break;

    case "new_message":
    case "send_message":
      if (msg.room_id && state.messages[msg.room_id]) {
        state.messages[msg.room_id].push({
          type: "text",
          sender: msg.sender,
          content: msg.content,
          time: msg.time,
          senderId: msg.sender_id,
        });
        notify();
      }
      break;

    case "new_image":
    case "send_image":
      if (msg.room_id && state.messages[msg.room_id]) {
        state.messages[msg.room_id].push({
          type: "image",
          sender: msg.sender,
          content: msg.content,
          time: msg.time,
          senderId: msg.sender_id,
          filename: msg.filename,
        });
        notify();
      }
      break;

    case "user_joined":
      if (msg.room_id && state.messages[msg.room_id]) {
        state.messages[msg.room_id].push({
          type: "system",
          text: `${escapeHtml(msg.content)} joined the room`,
        });
        notify();
      }
      break;

    case "user_left":
      if (msg.room_id && state.messages[msg.room_id]) {
        state.messages[msg.room_id].push({
          type: "system",
          text: `${escapeHtml(msg.content)} left the room`,
        });
        notify();
      }
      break;

    case "room_deleted":
      set("currentRoom", null);
      set("currentRoomIsGroup", false);
      set("currentView", "menu");
      showToast("Room has been deleted", 3000);
      send({ type: "list_rooms" });
      break;

    case "waiting":
      set("currentRoom", msg.room_id);
      set("queuePosition", msg.position);
      set("currentView", "waiting");
      break;

    case "promoted":
      set("currentRoom", msg.room_id);
      set("currentRoomIsGroup", msg.is_group);
      set("queuePosition", null);
      if (!state.messages[msg.room_id]) {
        state.messages[msg.room_id] = [];
      }
      set("currentView", "chat");
      break;

    case "error":
      showToast(msg.content, 4000);
      break;
  }
}

export function connect(): void {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  const host = window.location.host;
  set("ws", new WebSocket(`${protocol}//${host}/ws`));

  state.ws!.onopen = () => {
    set("isConnected", true);
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (state.username) {
      send({ type: "set_username", content: state.username });
    }
  };

  state.ws!.onmessage = (event: MessageEvent) => {
    const lines = event.data.split("\n");
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const msg = JSON.parse(line);
        handleMessage(msg);
      } catch (e) {
        console.error("Failed to parse message:", e);
      }
    }
  };

  state.ws!.onclose = () => {
    set("isConnected", false);
    reconnectTimer = setTimeout(connect, 2000) as unknown as number;
  };

  state.ws!.onerror = () => {
    console.error("WebSocket error");
  };
}
