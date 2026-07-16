<script setup>
import { ref, computed, watch, nextTick, onMounted } from 'vue'
import { useWebSocket } from '../composables/useWebSocket'

const {
  send, currentRoom, currentRoomIsGroup,
  messages, userList, userCount,
  username, userId, escapeHtml,
} = useWebSocket()

const messageInput = ref('')
const messagesContainer = ref(null)
const fileInput = ref(null)

const currentMessages = computed(() => messages.value[currentRoom.value] || [])

onMounted(() => {
  scrollToBottom()
})

watch(currentMessages, () => {
  nextTick(scrollToBottom)
}, { deep: true })

watch(currentRoom, () => {
  nextTick(scrollToBottom)
})

function scrollToBottom() {
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
  }
}

function sendMessage() {
  const text = messageInput.value.trim()
  if (text && currentRoom.value) {
    send({ type: 'send_message', room_id: currentRoom.value, content: text })
    messageInput.value = ''
  }
}

function handleKeydown(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    sendMessage()
  }
}

function handleImageUpload(e) {
  const file = e.target.files?.[0]
  if (!file) return

  if (file.size > 5 * 1024 * 1024) {
    alert('Image must be under 5 MB')
    return
  }

  const reader = new FileReader()
  reader.onload = (evt) => {
    send({
      type: 'send_image',
      room_id: currentRoom.value,
      content: evt.target.result,
      filename: file.name,
    })
  }
  reader.readAsDataURL(file)
  e.target.value = ''
}

function goBack() {
  send({ type: 'list_rooms' })
}

function leaveRoom() {
  if (currentRoom.value) {
    send({ type: 'leave_room', room_id: currentRoom.value })
  }
}
</script>

<template>
  <div class="h-screen flex">
    <!-- Sidebar -->
    <div class="w-64 bg-[#161b22] border-r border-[#30363d] flex flex-col flex-shrink-0 max-sm:hidden">
      <div class="p-4 border-b border-[#30363d]">
        <h2 class="font-bold text-sm">Room Info</h2>
        <p class="font-mono text-xs text-gray-400 mt-1 truncate">{{ currentRoom }}</p>
        <p class="text-xs text-gray-500 mt-0.5">{{ currentRoomIsGroup ? 'Group' : 'Direct' }} Chat</p>
      </div>
      <div class="flex-1 overflow-y-auto p-4">
        <h3 class="text-xs text-gray-400 mb-2">Online &mdash; {{ userCount }}</h3>
        <ul class="space-y-1">
          <li v-for="user in userList" :key="user.id" class="text-sm py-1">
            <span class="text-green-400 mr-1">&bull;</span>
            {{ user.name }}
            <span v-if="user.id === userId" class="text-blue-400 text-xs">(you)</span>
          </li>
        </ul>
      </div>
      <div class="p-4 border-t border-[#30363d] space-y-2">
        <button
          @click="goBack"
          class="w-full bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] text-white py-2 rounded-lg text-xs transition-colors"
        >
          Back to Menu
        </button>
        <button
          @click="leaveRoom"
          class="w-full bg-[#da3633] hover:bg-[#f85149] text-white py-2 rounded-lg text-xs transition-colors"
        >
          Leave Room
        </button>
      </div>
    </div>

    <!-- Main -->
    <div class="flex-1 flex flex-col min-w-0">
      <!-- Mobile header -->
      <div class="hidden max-sm:flex items-center gap-2 p-3 bg-[#161b22] border-b border-[#30363d]">
        <button @click="goBack" class="text-gray-400 hover:text-white text-sm">&larr; Menu</button>
        <span class="text-sm font-medium truncate flex-1">{{ currentRoom }}</span>
        <button @click="leaveRoom" class="text-red-400 hover:text-red-300 text-xs">Leave</button>
      </div>

      <!-- Messages -->
      <div ref="messagesContainer" class="flex-1 overflow-y-auto p-4 space-y-2">
        <div v-for="(msg, i) in currentMessages" :key="i">
          <!-- System message -->
          <div v-if="msg.type === 'system'" class="text-center text-gray-500 text-xs py-1">
            {{ msg.text }}
          </div>

          <!-- Text message -->
          <div v-else-if="msg.type === 'text'"
            class="flex"
            :class="msg.senderId === userId ? 'justify-end' : 'justify-start'"
          >
            <div
              class="max-w-[75%] rounded-xl px-4 py-2 text-sm"
              :class="msg.senderId === userId
                ? 'bg-[#238636] text-white rounded-br-sm'
                : 'bg-[#21262d] text-gray-200 rounded-bl-sm'"
            >
              <div v-if="msg.senderId !== userId" class="text-[#58a6ff] text-xs mb-1">
                {{ escapeHtml(msg.sender) }}
              </div>
              <div>{{ escapeHtml(msg.content) }}</div>
              <div class="text-right mt-1" :class="msg.senderId === userId ? 'text-green-200' : 'text-gray-500'">
                <span class="text-[10px]">{{ msg.time }}</span>
              </div>
            </div>
          </div>

          <!-- Image message -->
          <div v-else-if="msg.type === 'image'"
            class="flex"
            :class="msg.senderId === userId ? 'justify-end' : 'justify-start'"
          >
            <div class="max-w-[280px]">
              <div v-if="msg.senderId !== userId" class="text-[#58a6ff] text-xs mb-1 ml-1">
                {{ escapeHtml(msg.sender) }}
              </div>
              <a :href="msg.content" target="_blank" rel="noopener noreferrer">
                <img
                  :src="msg.content"
                  :alt="msg.filename"
                  class="rounded-xl max-h-[300px] w-auto cursor-pointer hover:opacity-90 transition-opacity"
                />
              </a>
              <div class="text-right mt-1">
                <span class="text-gray-500 text-[10px]">{{ msg.time }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Input -->
      <div class="p-4 border-t border-[#30363d] bg-[#161b22]">
        <div class="flex gap-2">
          <input
            ref="fileInput"
            type="file"
            accept="image/*"
            class="hidden"
            @change="handleImageUpload"
          />
          <button
            @click="fileInput?.click()"
            class="bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] text-gray-300 px-3 py-2 rounded-lg text-sm transition-colors"
            title="Upload Image"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </button>
          <input
            v-model="messageInput"
            type="text"
            placeholder="Type a message..."
            class="flex-1 bg-[#0d1117] border border-[#30363d] rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-blue-500"
            @keydown="handleKeydown"
          />
          <button
            @click="sendMessage"
            :disabled="!messageInput.trim()"
            class="bg-[#238636] hover:bg-[#2ea043] disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium px-4 py-2 rounded-lg text-sm transition-colors"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
