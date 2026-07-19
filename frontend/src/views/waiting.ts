/// <reference lib="dom" />

import { state, subscribe, send } from "../state.ts";

export function renderWaiting(container: HTMLElement): void {
  function render() {
    container.innerHTML = `
      <div class="min-h-screen flex items-center justify-center p-4">
        <div class="bg-[#161b22] border border-[#30363d] rounded-xl p-8 w-full max-w-sm text-center">
          <div class="animate-spin w-8 h-8 border-2 border-[#30363d] border-t-blue-500 rounded-full mx-auto mb-4"></div>
          <h2 class="text-lg font-bold mb-2">Room is full</h2>
          <p class="text-gray-400 text-sm mb-1">You are in the queue</p>
          <p class="text-2xl font-bold text-blue-400 mb-4">#${state.queuePosition}</p>
          <p class="text-xs text-gray-500 mb-4">
            You'll be moved into the room automatically when a spot opens up.
          </p>
          <button
            id="leave-queue"
            class="bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] text-white font-medium py-2 px-6 rounded-lg text-sm transition-colors"
          >
            Leave Queue
          </button>
        </div>
      </div>
    `;

    container.querySelector("#leave-queue")!.addEventListener("click", () => {
      if (state.currentRoom) {
        send({ type: "leave_room", room_id: state.currentRoom });
      }
    });
  }

  render();
  const unsub = subscribe(render);

  const observer = new MutationObserver(() => {
    if (!container.contains(container.firstChild)) {
      unsub();
      observer.disconnect();
    }
  });
  observer.observe(container, { childList: true });
}
