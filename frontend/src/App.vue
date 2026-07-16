<script setup>
import { onMounted } from 'vue'
import { useWebSocket } from './composables/useWebSocket'
import LoginView from './components/LoginView.vue'
import MenuView from './components/MenuView.vue'
import ChatView from './components/ChatView.vue'
import WaitingView from './components/WaitingView.vue'

const { currentView, toastMessage, toastVisible, connect } = useWebSocket()

onMounted(() => {
  connect()
})
</script>

<template>
  <div class="min-h-screen bg-[#0d1117] text-gray-200">
    <LoginView v-if="currentView === 'login'" />
    <MenuView v-else-if="currentView === 'menu'" />
    <ChatView v-else-if="currentView === 'chat'" />
    <WaitingView v-else-if="currentView === 'waiting'" />

    <Transition
      enter-from-class="opacity-0 translate-y-2"
      enter-active-class="transition-all duration-300"
      leave-active-class="transition-all duration-300"
      leave-to-class="opacity-0 translate-y-2"
    >
      <div
        v-if="toastVisible"
        class="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#21262d] border border-[#30363d] text-gray-200 px-6 py-3 rounded-lg shadow-lg text-sm z-50"
      >
        {{ toastMessage }}
      </div>
    </Transition>
  </div>
</template>
