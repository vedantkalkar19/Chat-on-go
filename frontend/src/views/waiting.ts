/// <reference lib="dom" />

import { state, subscribe, send } from "../state.ts";

export function renderWaiting(container: HTMLElement): void {
  function render() {
    container.innerHTML = `
      <div class="min-h-screen flex items-center justify-center p-4 bg-[#0d1117]">
        <div class="bg-[#161b22] border border-[#30363d] rounded-2xl p-10 w-full max-w-sm text-center shadow-2xl shadow-black/40">
          <div class="relative w-14 h-14 mx-auto mb-5">
            <div class="absolute inset-0 rounded-full border-2 border-[#30363d]"></div>
            <div class="absolute inset-0 rounded-full border-2 border-transparent border-t-[#58a6ff] animate-spin"></div>
            <div class="absolute inset-0 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6 text-[#58a6ff]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
          </div>
          <h2 class="text-lg font-bold text-white mb-1.5">Room is full</h2>
          <p class="text-sm text-gray-400 mb-5">You're in the queue</p>
          <p class="text-5xl font-extrabold text-[#58a6ff] mb-2">#${state.queuePosition}</p>
          <p class="text-xs text-gray-500 mb-6 leading-relaxed">
            You'll be moved into the room automatically when a spot opens up.
          </p>
          <button
            id="leave-queue"
            class="btn-secondary w-full py-2.5 text-sm cursor-pointer"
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
