<script setup>
import { useWebSocket } from '../composables/useWebSocket'

const { send, currentRoom, queuePosition } = useWebSocket()

function leaveQueue() {
  if (currentRoom.value) {
    send({ type: 'leave_room', room_id: currentRoom.value })
  }
}
</script>

<template>
  <div class="flex-1 flex items-center justify-center">
    <div class="bg-white border border-gray-200 rounded-2xl shadow-sm p-8 w-full max-w-sm mx-4 text-center">
      <div class="w-14 h-14 rounded-full bg-amber-50 flex items-center justify-center mx-auto mb-4">
        <svg class="w-7 h-7 text-amber-500 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
      </div>
      <h2 class="text-lg font-semibold mb-1">Room is full</h2>
      <p class="text-gray-500 text-sm mb-1">You are in the queue</p>
      <p class="text-3xl font-bold text-blue-500 mb-2">#{{ queuePosition }}</p>
      <p class="text-xs text-gray-400 mb-6">
        You'll be moved into the room automatically when a spot opens up.
      </p>
      <button
        @click="leaveQueue"
        class="bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 font-medium py-2.5 px-6 rounded-lg text-sm transition-colors"
      >
        Leave Queue
      </button>
    </div>
  </div>
</template>
