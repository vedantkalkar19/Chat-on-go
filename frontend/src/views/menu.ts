/// <reference lib="dom" />

import { state, subscribe, send } from "../state.ts";

export function renderMenu(container: HTMLElement): void {
  send({ type: "list_rooms" });

  function render() {
    container.innerHTML = `
      <div class="min-h-screen flex items-center justify-center p-4">
        <div class="bg-[#161b22] border border-[#30363d] rounded-xl p-8 w-full max-w-md">
          <div class="text-center mb-6">
            <h1 class="text-xl font-bold">Chat-on-go</h1>
            <p class="text-gray-400 text-sm mt-1">
              Logged in as <span class="text-blue-400">${escapeHtml(state.username)}</span>
            </p>
            <p class="text-gray-500 text-xs">ID: ${state.userId}</p>
          </div>

          <div class="flex flex-col gap-2 mb-6">
            <button
              id="create-direct"
              class="bg-[#238636] hover:bg-[#2ea043] text-white font-medium py-2 rounded-lg text-sm transition-colors"
            >
              Create Direct Chat
            </button>
            <button
              id="create-group"
              class="bg-[#238636] hover:bg-[#2ea043] text-white font-medium py-2 rounded-lg text-sm transition-colors"
            >
              Create Group Chat
            </button>
            <button
              id="join-room"
              class="bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] text-white font-medium py-2 rounded-lg text-sm transition-colors"
            >
              Join Room
            </button>
          </div>

          ${
            state.rooms.length > 0
              ? `
            <h2 class="text-sm text-gray-400 mb-2">Your Rooms</h2>
            <div class="flex flex-col gap-2">
              ${state.rooms
                .map(
                  (room) => `
                <button
                  data-room-id="${room.id}"
                  class="room-btn bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] rounded-lg px-4 py-3 text-left transition-colors"
                >
                  <div class="font-mono text-sm">${room.id}</div>
                  <div class="text-xs text-gray-500 mt-1">
                    ${room.is_group ? "Group" : "Direct"} &middot; ${room.users} user${room.users !== 1 ? "s" : ""}
                  </div>
                </button>
              `
                )
                .join("")}
            </div>
          `
              : '<p class="text-center text-gray-500 text-sm">No rooms yet. Create or join one!</p>'
          }
        </div>
      </div>
    `;

    container.querySelector("#create-direct")!.addEventListener("click", () => {
      send({ type: "create_room", is_group: false });
    });

    container.querySelector("#create-group")!.addEventListener("click", () => {
      send({ type: "create_room", is_group: true });
    });

    container.querySelector("#join-room")!.addEventListener("click", () => {
      const roomId = prompt("Enter Room ID:");
      if (roomId && roomId.trim()) {
        send({ type: "join_room", room_id: roomId.trim() });
      }
    });

    container.querySelectorAll(".room-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const roomId = (btn as HTMLElement).dataset.roomId;
        if (roomId) {
          send({ type: "join_room", room_id: roomId });
        }
      });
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

function escapeHtml(text: string): string {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}
