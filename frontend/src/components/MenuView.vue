<script setup>
import { onMounted } from 'vue'
import { useWebSocket } from '../composables/useWebSocket'

const { send, username, userId, rooms } = useWebSocket()

onMounted(() => {
  send({ type: 'list_rooms' })
})

function createRoom(isGroup) {
  send({ type: 'create_room', is_group: isGroup })
}

function joinRoom() {
  const roomId = prompt('Enter Room ID:')
  if (roomId && roomId.trim()) {
    send({ type: 'join_room', room_id: roomId.trim() })
  }
}

function openRoom(roomId) {
  send({ type: 'join_room', room_id: roomId })
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center p-4">
    <div class="bg-[#161b22] border border-[#30363d] rounded-xl p-8 w-full max-w-md">
      <div class="text-center mb-6">
        <h1 class="text-xl font-bold">Chat-on-go</h1>
        <p class="text-gray-400 text-sm mt-1">
          Logged in as <span class="text-blue-400">{{ username }}</span>
        </p>
        <p class="text-gray-500 text-xs">ID: {{ userId }}</p>
      </div>

      <div class="flex flex-col gap-2 mb-6">
        <button
          @click="createRoom(false)"
          class="bg-[#238636] hover:bg-[#2ea043] text-white font-medium py-2 rounded-lg text-sm transition-colors"
        >
          Create Direct Chat
        </button>
        <button
          @click="createRoom(true)"
          class="bg-[#238636] hover:bg-[#2ea043] text-white font-medium py-2 rounded-lg text-sm transition-colors"
        >
          Create Group Chat
        </button>
        <button
          @click="joinRoom"
          class="bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] text-white font-medium py-2 rounded-lg text-sm transition-colors"
        >
          Join Room
        </button>
      </div>

      <template v-if="rooms.length > 0">
        <h2 class="text-sm text-gray-400 mb-2">Your Rooms</h2>
        <div class="flex flex-col gap-2">
          <button
            v-for="room in rooms"
            :key="room.id"
            @click="openRoom(room.id)"
            class="bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] rounded-lg px-4 py-3 text-left transition-colors"
          >
            <div class="font-mono text-sm">{{ room.id }}</div>
            <div class="text-xs text-gray-500 mt-1">
              {{ room.is_group ? 'Group' : 'Direct' }} &middot; {{ room.users }} user{{ room.users !== 1 ? 's' : '' }}
            </div>
          </button>
        </div>
      </template>
      <p v-else class="text-center text-gray-500 text-sm">No rooms yet. Create or join one!</p>
    </div>
  </div>
</template>
