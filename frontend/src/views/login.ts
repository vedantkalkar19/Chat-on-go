/// <reference lib="dom" />

import { state, subscribe, send } from "../state.ts";

export function renderLogin(container: HTMLElement): void {
  container.innerHTML = `
    <div class="min-h-screen flex items-center justify-center p-4">
      <div class="bg-[#161b22] border border-[#30363d] rounded-xl p-8 w-full max-w-sm">
        <h1 class="text-2xl font-bold text-center mb-2">Chat-on-go</h1>
        <p class="text-gray-400 text-sm text-center mb-6">Enter your username to join</p>
        <div class="flex gap-2">
          <input
            id="username-input"
            type="text"
            placeholder="Username"
            maxlength="30"
            class="flex-1 bg-[#0d1117] border border-[#30363d] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
          />
          <button
            id="join-btn"
            class="bg-[#238636] hover:bg-[#2ea043] disabled:opacity-50 text-white font-medium px-4 py-2 rounded-lg text-sm transition-colors"
          >
            Join
          </button>
        </div>
        <p id="connecting-msg" class="text-yellow-500 text-xs text-center mt-3 hidden">Connecting to server...</p>
      </div>
    </div>
  `;

  const input = container.querySelector<HTMLInputElement>("#username-input")!;
  const btn = container.querySelector<HTMLButtonElement>("#join-btn")!;
  const connectingMsg = container.querySelector<HTMLParagraphElement>("#connecting-msg")!;

  function updateButton() {
    btn.disabled = !state.isConnected;
    connectingMsg.classList.toggle("hidden", state.isConnected);
  }

  function handleJoin() {
    const name = input.value.trim();
    if (name) {
      send({ type: "set_username", content: name });
    }
  }

  btn.addEventListener("click", handleJoin);
  input.addEventListener("keydown", (e: KeyboardEvent) => {
    if (e.key === "Enter") handleJoin();
  });

  updateButton();
  const unsub = subscribe(updateButton);

  const observer = new MutationObserver(() => {
    if (!container.contains(input)) {
      unsub();
      observer.disconnect();
    }
  });
  observer.observe(container, { childList: true });
}
