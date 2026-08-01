/// <reference lib="dom" />

import { state, subscribe, send, escapeHtml } from "../state.ts";

export function renderMenu(container: HTMLElement): void {
  send({ type: "list_rooms" });

  function render() {
    container.innerHTML = `
      <div class="min-h-screen flex flex-col bg-[#0d1117]">
        <!-- NAVBAR -->
        <nav class="sticky top-0 z-50 border-b border-white/5 bg-[#0d1117]/80 backdrop-blur-xl">
          <div class="max-w-3xl mx-auto flex items-center justify-between px-4 sm:px-6 py-3.5">
            <a class="flex items-center gap-2.5 select-none">
              <span class="w-8 h-8 rounded-lg bg-[#58a6ff] flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </span>
              <span class="text-lg font-extrabold tracking-tight text-white">Chat-on-go</span>
            </a>
            <div class="flex items-center gap-3">
              <span class="hidden sm:flex items-center gap-2 text-sm text-gray-400">
                <span class="w-7 h-7 rounded-full bg-[#a371f7] flex items-center justify-center text-xs font-bold text-white">
                  ${escapeHtml(state.username.charAt(0).toUpperCase())}
                </span>
                <span class="text-gray-200 font-medium">${escapeHtml(state.username)}</span>
              </span>
            </div>
          </div>
        </nav>

        <main class="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-8">
          <!-- WELCOME -->
          <div class="mb-8">
            <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Welcome back, <span class="text-[#58a6ff]">${escapeHtml(state.username)}</span>
            </h1>
            <p class="mt-2 text-sm text-gray-400">
              Create a new room or jump back into one of yours.
            </p>
          </div>

          <!-- ACTIONS -->
          <div class="grid sm:grid-cols-3 gap-3 mb-10">
            <button
              id="create-direct"
              class="group flex flex-col items-start gap-2 bg-[#161b22] border border-[#30363d] hover:border-[#58a6ff]/40 rounded-2xl p-5 text-left transition-all hover:-translate-y-0.5 cursor-pointer"
            >
              <span class="w-10 h-10 rounded-xl bg-[#58a6ff]/10 border border-[#58a6ff]/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 text-[#58a6ff]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              </span>
              <span class="text-sm font-bold text-white">Direct chat</span>
              <span class="text-xs text-gray-500">Private 1-on-1 conversation</span>
            </button>

            <button
              id="create-group"
              class="group flex flex-col items-start gap-2 bg-[#161b22] border border-[#30363d] hover:border-[#3fb950]/40 rounded-2xl p-5 text-left transition-all hover:-translate-y-0.5 cursor-pointer"
            >
              <span class="w-10 h-10 rounded-xl bg-[#3fb950]/10 border border-[#3fb950]/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 text-[#3fb950]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
              </span>
              <span class="text-sm font-bold text-white">Group chat</span>
              <span class="text-xs text-gray-500">Multi-user room</span>
            </button>

            <button
              id="join-room"
              class="group flex flex-col items-start gap-2 bg-[#161b22] border border-[#30363d] hover:border-[#a371f7]/40 rounded-2xl p-5 text-left transition-all hover:-translate-y-0.5 cursor-pointer"
            >
              <span class="w-10 h-10 rounded-xl bg-[#a371f7]/10 border border-[#a371f7]/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 text-[#a371f7]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>
              </span>
              <span class="text-sm font-bold text-white">Join a room</span>
              <span class="text-xs text-gray-500">Enter a room ID</span>
            </button>
          </div>

          <!-- ROOMS -->
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-sm font-semibold text-gray-400 uppercase tracking-wider">Your rooms</h2>
            ${
              state.rooms.length > 0
                ? `<span class="text-xs text-gray-500">${state.rooms.length} total</span>`
                : ""
            }
          </div>

          ${
            state.rooms.length > 0
              ? `
            <div class="flex flex-col gap-2.5">
              ${state.rooms
                .map(
                  (room) => `
                <button
                  data-room-id="${room.id}"
                  class="room-btn group flex items-center gap-4 bg-[#161b22] border border-[#30363d] hover:border-[#58a6ff]/40 hover:bg-[#161b22]/70 rounded-2xl px-5 py-4 text-left transition-all cursor-pointer"
                >
                  <span class="w-10 h-10 rounded-xl ${
                    room.is_group
                      ? "bg-[#3fb950]/10 border border-[#3fb950]/20"
                      : "bg-[#58a6ff]/10 border border-[#58a6ff]/20"
                  } flex items-center justify-center shrink-0">
                    <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 ${
                      room.is_group ? "text-[#3fb950]" : "text-[#58a6ff]"
                    }" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${
                      room.is_group
                        ? "M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                        : "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                    }" /></svg>
                  </span>
                  <span class="flex-1 min-w-0">
                    <span class="block font-mono text-sm text-white truncate">${room.id}</span>
                    <span class="block text-xs text-gray-500 mt-0.5">
                      ${room.is_group ? "Group" : "Direct"} &middot; ${room.users} user${room.users !== 1 ? "s" : ""}
                    </span>
                  </span>
                  <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-gray-600 group-hover:text-gray-300 transition-colors shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" /></svg>
                </button>
              `
                )
                .join("")}
            </div>
          `
              : `
            <div class="text-center bg-[#161b22]/50 border border-dashed border-[#30363d] rounded-2xl py-12">
              <div class="w-12 h-12 mx-auto mb-3 rounded-full bg-[#30363d]/30 flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
              </div>
              <p class="text-sm text-gray-400 font-medium">No rooms yet</p>
              <p class="text-xs text-gray-500 mt-1">Create or join a room to get started</p>
            </div>
          `
          }
        </main>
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
