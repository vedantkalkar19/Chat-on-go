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
  <div class="min-h-screen flex items-center justify-center p-4">
    <div class="bg-[#161b22] border border-[#30363d] rounded-xl p-8 w-full max-w-sm">
      <h1 class="text-2xl font-bold text-center mb-2">Chat-on-go</h1>
      <p class="text-gray-400 text-sm text-center mb-6">Enter your username to join</p>
      <div class="flex gap-2">
        <input
          v-model="usernameInput"
          type="text"
          placeholder="Username"
          maxlength="30"
          class="flex-1 bg-[#0d1117] border border-[#30363d] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
          @keydown="handleKeydown"
        />
        <button
          @click="handleJoin"
          :disabled="!isConnected"
          class="bg-[#238636] hover:bg-[#2ea043] disabled:opacity-50 text-white font-medium px-4 py-2 rounded-lg text-sm transition-colors"
        >
          Join
        </button>
      </div>
      <p v-if="!isConnected" class="text-yellow-500 text-xs text-center mt-3">Connecting to server...</p>
    </div>
  </div>
</template>
