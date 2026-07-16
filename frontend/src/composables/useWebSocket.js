import { reactive, toRefs } from 'vue'

const state = reactive({
  ws: null,
  userId: null,
  username: '',
  currentRoom: null,
  currentRoomIsGroup: false,
  currentView: 'login',
  messages: {},
  userList: [],
  userCount: 0,
  rooms: [],
  queuePosition: null,
  isConnected: false,
  toastMessage: '',
  toastVisible: false,
  toastTimer: null,
})

function showToast(message, duration = 3000) {
  state.toastMessage = message
  state.toastVisible = true
  if (state.toastTimer) clearTimeout(state.toastTimer)
  state.toastTimer = setTimeout(() => {
    state.toastVisible = false
  }, duration)
}

function escapeHtml(text) {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

let reconnectTimer = null

function connect() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  const host = window.location.host
  state.ws = new WebSocket(`${protocol}//${host}/ws`)

  state.ws.onopen = () => {
    state.isConnected = true
    if (reconnectTimer) {
      clearTimeout(reconnectTimer)
      reconnectTimer = null
    }
    if (state.username) {
      send({ type: 'set_username', content: state.username })
    }
  }

  state.ws.onmessage = (event) => {
    const lines = event.data.split('\n')
    for (const line of lines) {
      if (!line.trim()) continue
      try {
        const msg = JSON.parse(line)
        handleMessage(msg)
      } catch (e) {
        console.error('Failed to parse message:', e)
      }
    }
  }

  state.ws.onclose = () => {
    state.isConnected = false
    reconnectTimer = setTimeout(connect, 2000)
  }

  state.ws.onerror = () => {
    console.error('WebSocket error')
  }
}

function send(data) {
  if (state.ws && state.ws.readyState === WebSocket.OPEN) {
    state.ws.send(JSON.stringify(data))
  }
}

function handleMessage(msg) {
  switch (msg.type) {
    case 'registered':
      state.userId = msg.content
      break

    case 'username_set':
      state.username = msg.content
      state.currentView = 'menu'
      break

    case 'room_created':
    case 'room_joined':
      state.currentRoom = msg.room_id
      state.currentRoomIsGroup = msg.is_group
      if (!state.messages[msg.room_id]) {
        state.messages[msg.room_id] = []
      }
      state.currentView = 'chat'
      break

    case 'room_left':
      if (state.currentRoom === msg.room_id) {
        state.currentRoom = null
        state.currentRoomIsGroup = false
      }
      state.currentView = 'menu'
      break

    case 'room_list':
      state.rooms = msg.rooms || []
      break

    case 'user_list':
      state.userList = (msg.users || []).map((name, i) => ({
        name,
        id: msg.user_ids?.[i],
      }))
      state.userCount = msg.users?.length || 0
      break

    case 'new_message':
    case 'send_message':
      if (msg.room_id && state.messages[msg.room_id]) {
        state.messages[msg.room_id].push({
          type: 'text',
          sender: msg.sender,
          content: msg.content,
          time: msg.time,
          senderId: msg.sender_id,
        })
      }
      break

    case 'new_image':
    case 'send_image':
      if (msg.room_id && state.messages[msg.room_id]) {
        state.messages[msg.room_id].push({
          type: 'image',
          sender: msg.sender,
          content: msg.content,
          time: msg.time,
          senderId: msg.sender_id,
          filename: msg.filename,
        })
      }
      break

    case 'user_joined':
      if (msg.room_id && state.messages[msg.room_id]) {
        state.messages[msg.room_id].push({
          type: 'system',
          text: `${escapeHtml(msg.content)} joined the room`,
        })
      }
      break

    case 'user_left':
      if (msg.room_id && state.messages[msg.room_id]) {
        state.messages[msg.room_id].push({
          type: 'system',
          text: `${escapeHtml(msg.content)} left the room`,
        })
      }
      break

    case 'room_deleted':
      state.currentRoom = null
      state.currentRoomIsGroup = false
      state.currentView = 'menu'
      showToast('Room has been deleted', 3000)
      send({ type: 'list_rooms' })
      break

    case 'waiting':
      state.currentRoom = msg.room_id
      state.queuePosition = msg.position
      state.currentView = 'waiting'
      break

    case 'promoted':
      state.currentRoom = msg.room_id
      state.currentRoomIsGroup = msg.is_group
      state.queuePosition = null
      if (!state.messages[msg.room_id]) {
        state.messages[msg.room_id] = []
      }
      state.currentView = 'chat'
      break

    case 'error':
      showToast(msg.content, 4000)
      break
  }
}

export function useWebSocket() {
  return {
    ...toRefs(state),
    connect,
    send,
    showToast,
    escapeHtml,
  }
}
