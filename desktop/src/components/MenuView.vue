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
  <div class="flex-1 flex items-center justify-center">
    <div class="bg-white border border-gray-200 rounded-2xl shadow-sm p-8 w-full max-w-lg mx-4">
      <div class="text-center mb-6">
        <h1 class="text-xl font-semibold">Chat-on-go</h1>
        <p class="text-gray-500 text-sm mt-1">
          Logged in as <span class="font-medium text-gray-700">{{ username }}</span>
        </p>
        <p class="text-gray-400 text-xs mt-0.5 font-mono">{{ userId }}</p>
      </div>

      <div class="flex flex-col gap-2 mb-6">
        <button
          @click="createRoom(false)"
          class="bg-blue-500 hover:bg-blue-600 text-white font-medium py-2.5 rounded-lg text-sm transition-colors"
        >
          Create Direct Chat
        </button>
        <button
          @click="createRoom(true)"
          class="bg-blue-500 hover:bg-blue-600 text-white font-medium py-2.5 rounded-lg text-sm transition-colors"
        >
          Create Group Chat
        </button>
        <button
          @click="joinRoom"
          class="bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 font-medium py-2.5 rounded-lg text-sm transition-colors"
        >
          Join Room
        </button>
      </div>

      <template v-if="rooms.length > 0">
        <div class="border-t border-gray-100 pt-4">
          <h2 class="text-xs font-medium text-gray-400 uppercase tracking-wider mb-3">Your Rooms</h2>
          <div class="flex flex-col gap-1.5">
            <button
              v-for="room in rooms"
              :key="room.id"
              @click="openRoom(room.id)"
              class="flex items-center gap-3 w-full bg-gray-50 hover:bg-gray-100 rounded-xl px-4 py-3 text-left transition-colors"
            >
              <div class="w-9 h-9 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-semibold flex-shrink-0">
                {{ room.is_group ? 'G' : 'D' }}
              </div>
              <div class="min-w-0 flex-1">
                <div class="font-mono text-sm truncate">{{ room.id }}</div>
                <div class="text-xs text-gray-400 mt-0.5">
                  {{ room.is_group ? 'Group' : 'Direct' }} &middot; {{ room.users }} user{{ room.users !== 1 ? 's' : '' }}
                </div>
              </div>
              <svg class="w-4 h-4 text-gray-300 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      </template>
      <p v-else class="text-center text-gray-400 text-sm">No rooms yet. Create or join one!</p>
    </div>
  </div>
</template>
