<script setup>
import { ref } from 'vue'
import { useWebSocket } from '../composables/useWebSocket'

const { send, isConnected } = useWebSocket()
const usernameInput = ref('')

function handleJoin() {
  const name = usernameInput.value.trim()
  if (name) {
    send({ type: 'set_username', content: name })
  }
}

function handleKeydown(e) {
  if (e.key === 'Enter') {
    handleJoin()
  }
}
</script>

<template>
  <div class="flex-1 flex items-center justify-center">
    <div class="bg-white border border-gray-200 rounded-2xl shadow-sm p-8 w-full max-w-sm mx-4">
      <div class="text-center mb-6">
        <div class="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center mx-auto mb-4">
          <svg class="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        </div>
        <h1 class="text-xl font-semibold">Chat-on-go</h1>
        <p class="text-gray-500 text-sm mt-1">Enter your username to get started</p>
      </div>
      <div class="flex gap-2">
        <input
          v-model="usernameInput"
          type="text"
          placeholder="Username"
          maxlength="30"
          class="flex-1 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
          @keydown="handleKeydown"
        />
        <button
          @click="handleJoin"
          :disabled="!isConnected"
          class="bg-blue-500 hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium px-5 py-2 rounded-lg text-sm transition-colors"
        >
          Join
        </button>
      </div>
      <p v-if="!isConnected" class="text-amber-600 text-xs text-center mt-3">
        Connecting to server...
      </p>
    </div>
  </div>
</template>
