<script setup>
import { ref, computed, watch, nextTick, onMounted } from 'vue'
import { useWebSocket } from '../composables/useWebSocket'

const {
  send, currentRoom, currentRoomIsGroup,
  messages, userList, userCount,
  userId, escapeHtml,
} = useWebSocket()

const messageInput = ref('')
const messagesContainer = ref(null)
const fileInput = ref(null)
const showSidebar = ref(true)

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
  <div class="flex-1 flex h-full">
    <!-- Sidebar -->
    <Transition name="sidebar">
      <div v-if="showSidebar" class="w-60 bg-white border-r border-gray-200 flex flex-col flex-shrink-0">
        <div class="p-4 border-b border-gray-100">
          <div class="flex items-center gap-2 mb-1">
            <div class="w-2 h-2 rounded-full" :class="currentRoomIsGroup ? 'bg-amber-400' : 'bg-green-400'"></div>
            <h2 class="font-semibold text-sm truncate">{{ currentRoom }}</h2>
          </div>
          <p class="text-xs text-gray-400">{{ currentRoomIsGroup ? 'Group' : 'Direct' }} Chat</p>
        </div>
        <div class="flex-1 overflow-y-auto p-3">
          <h3 class="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2 px-1">
            Online &mdash; {{ userCount }}
          </h3>
          <div class="space-y-0.5">
            <div v-for="user in userList" :key="user.id"
              class="flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm hover:bg-gray-50"
            >
              <span class="w-2 h-2 rounded-full bg-green-400 flex-shrink-0"></span>
              <span class="truncate">{{ user.name }}</span>
              <span v-if="user.id === userId" class="text-blue-500 text-xs ml-auto flex-shrink-0">you</span>
            </div>
          </div>
        </div>
        <div class="p-3 border-t border-gray-100 space-y-1.5">
          <button @click="goBack"
            class="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
          >
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
            </svg>
            Rooms
          </button>
          <button @click="leaveRoom"
            class="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-500 hover:bg-red-50 rounded-lg transition-colors"
          >
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Leave
          </button>
        </div>
      </div>
    </Transition>

    <!-- Main -->
    <div class="flex-1 flex flex-col min-w-0">
      <!-- Top bar -->
      <div class="flex items-center gap-2 px-4 py-3 bg-white border-b border-gray-100">
        <button @click="showSidebar = !showSidebar"
          class="lg:hidden p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <div class="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-semibold flex-shrink-0">
          {{ currentRoomIsGroup ? 'G' : 'D' }}
        </div>
        <div class="min-w-0">
          <div class="font-medium text-sm truncate">{{ currentRoom }}</div>
          <div class="text-xs text-gray-400">{{ userCount }} online</div>
        </div>
        <div class="ml-auto flex gap-1">
          <button @click="goBack"
            class="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
            </svg>
            Rooms
          </button>
          <button @click="leaveRoom"
            class="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs text-red-500 hover:bg-red-50 rounded-lg transition-colors"
          >
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Leave
          </button>
        </div>
      </div>

      <!-- Messages -->
      <div ref="messagesContainer" class="flex-1 overflow-y-auto px-4 py-4 space-y-1">
        <div v-for="(msg, i) in currentMessages" :key="i">
          <!-- System -->
          <div v-if="msg.type === 'system'" class="text-center py-2">
            <span class="text-xs text-gray-400 bg-gray-100 px-3 py-1 rounded-full">{{ msg.text }}</span>
          </div>

          <!-- Text -->
          <div v-else-if="msg.type === 'text'" class="flex py-0.5" :class="msg.senderId === userId ? 'justify-end' : 'justify-start'">
            <div class="max-w-[70%] min-w-[80px]" :class="msg.senderId !== userId ? 'flex items-end gap-2' : ''">
              <div
                class="px-3.5 py-2 text-sm leading-relaxed"
                :class="msg.senderId === userId
                  ? 'bg-blue-500 text-white rounded-2xl rounded-br-md'
                  : 'bg-white border border-gray-100 text-gray-900 rounded-2xl rounded-bl-md'"
              >
                <div v-if="msg.senderId !== userId" class="text-xs font-medium text-blue-500 mb-0.5">
                  {{ escapeHtml(msg.sender) }}
                </div>
                <div class="whitespace-pre-wrap break-words">{{ escapeHtml(msg.content) }}</div>
              </div>
              <div v-if="msg.senderId !== userId" class="w-6 h-6 rounded-full bg-gray-200 text-gray-500 flex items-center justify-center text-xs font-medium flex-shrink-0 self-end mb-1">
                {{ msg.sender?.charAt(0)?.toUpperCase() }}
              </div>
            </div>
          </div>

          <!-- Image -->
          <div v-else-if="msg.type === 'image'" class="flex py-0.5" :class="msg.senderId === userId ? 'justify-end' : 'justify-start'">
            <div class="max-w-[280px]">
              <div v-if="msg.senderId !== userId" class="text-xs font-medium text-blue-500 ml-1 mb-0.5">
                {{ escapeHtml(msg.sender) }}
              </div>
              <a :href="msg.content" target="_blank" rel="noopener noreferrer">
                <img
                  :src="msg.content"
                  :alt="msg.filename"
                  class="rounded-2xl max-h-[260px] w-auto cursor-pointer hover:opacity-95 transition-opacity border border-gray-100"
                />
              </a>
            </div>
          </div>
        </div>
      </div>

      <!-- Input -->
      <div class="px-4 py-3 bg-white border-t border-gray-100">
        <div class="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-1.5">
          <input
            ref="fileInput"
            type="file"
            accept="image/*"
            class="hidden"
            @change="handleImageUpload"
          />
          <button @click="fileInput?.click()"
            class="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded-lg transition-colors flex-shrink-0"
            title="Upload Image"
          >
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </button>
          <input
            v-model="messageInput"
            type="text"
            placeholder="Type a message..."
            class="flex-1 bg-transparent px-2 py-1.5 text-sm focus:outline-none"
            @keydown="handleKeydown"
          />
          <button
            @click="sendMessage"
            :disabled="!messageInput.trim()"
            class="p-1.5 text-blue-500 hover:text-blue-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors flex-shrink-0"
          >
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sidebar-enter-active,
.sidebar-leave-active {
  transition: width 0.2s ease, opacity 0.2s ease;
  overflow: hidden;
}
.sidebar-enter-from,
.sidebar-leave-to {
  width: 0 !important;
  opacity: 0;
  padding: 0;
}
</style>
