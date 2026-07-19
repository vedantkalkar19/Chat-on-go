/// <reference lib="dom" />

import { state, subscribe, send, escapeHtml } from "../state.ts";

function scrollToBottom(container: HTMLElement): void {
  const messagesDiv = container.querySelector("#messages");
  if (messagesDiv) {
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
  }
}

export function renderChat(container: HTMLElement): void {
  function render() {
    const currentMessages = state.messages[state.currentRoom!] || [];

    container.innerHTML = `
      <div class="h-screen flex">
        <div class="w-64 bg-[#161b22] border-r border-[#30363d] flex flex-col flex-shrink-0 max-sm:hidden">
          <div class="p-4 border-b border-[#30363d]">
            <h2 class="font-bold text-sm">Room Info</h2>
            <p class="font-mono text-xs text-gray-400 mt-1 truncate">${state.currentRoom}</p>
            <p class="text-xs text-gray-500 mt-0.5">${state.currentRoomIsGroup ? "Group" : "Direct"} Chat</p>
          </div>
          <div class="flex-1 overflow-y-auto p-4">
            <h3 class="text-xs text-gray-400 mb-2">Online &mdash; ${state.userCount}</h3>
            <ul class="space-y-1">
              ${state.userList
                .map(
                  (user) => `
                <li class="text-sm py-1">
                  <span class="text-green-400 mr-1">&bull;</span>
                  ${escapeHtml(user.name)}
                  ${user.id === state.userId ? '<span class="text-blue-400 text-xs">(you)</span>' : ""}
                </li>
              `
                )
                .join("")}
            </ul>
          </div>
          <div class="p-4 border-t border-[#30363d] space-y-2">
            <button
              id="back-btn"
              class="w-full bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] text-white py-2 rounded-lg text-xs transition-colors"
            >
              Back to Menu
            </button>
            <button
              id="leave-btn"
              class="w-full bg-[#da3633] hover:bg-[#f85149] text-white py-2 rounded-lg text-xs transition-colors"
            >
              Leave Room
            </button>
          </div>
        </div>

        <div class="flex-1 flex flex-col min-w-0">
          <div class="hidden max-sm:flex items-center gap-2 p-3 bg-[#161b22] border-b border-[#30363d]">
            <button id="mobile-back" class="text-gray-400 hover:text-white text-sm">&larr; Menu</button>
            <span class="text-sm font-medium truncate flex-1">${state.currentRoom}</span>
            <button id="mobile-leave" class="text-red-400 hover:text-red-300 text-xs">Leave</button>
          </div>

          <div id="messages" class="flex-1 overflow-y-auto p-4 space-y-2">
            ${currentMessages
              .map((msg) => {
                if (msg.type === "system") {
                  return `<div class="text-center text-gray-500 text-xs py-1">${msg.text}</div>`;
                }

                if (msg.type === "text") {
                  const isMe = msg.senderId === state.userId;
                  return `
                    <div class="flex ${isMe ? "justify-end" : "justify-start"}">
                      <div class="max-w-[75%] rounded-xl px-4 py-2 text-sm ${
                        isMe ? "bg-[#238636] text-white rounded-br-sm" : "bg-[#21262d] text-gray-200 rounded-bl-sm"
                      }">
                        ${!isMe ? `<div class="text-[#58a6ff] text-xs mb-1">${escapeHtml(msg.sender!)}</div>` : ""}
                        <div>${escapeHtml(msg.content ?? "")}</div>
                        <div class="text-right mt-1 ${isMe ? "text-green-200" : "text-gray-500"}">
                          <span class="text-[10px]">${msg.time}</span>
                        </div>
                      </div>
                    </div>
                  `;
                }

                if (msg.type === "image") {
                  const isMe = msg.senderId === state.userId;
                  return `
                    <div class="flex ${isMe ? "justify-end" : "justify-start"}">
                      <div class="max-w-[280px]">
                        ${!isMe ? `<div class="text-[#58a6ff] text-xs mb-1 ml-1">${escapeHtml(msg.sender!)}</div>` : ""}
                        <a href="${msg.content}" target="_blank" rel="noopener noreferrer">
                          <img
                            src="${msg.content}"
                            alt="${msg.filename}"
                            class="rounded-xl max-h-[300px] w-auto cursor-pointer hover:opacity-90 transition-opacity"
                          />
                        </a>
                        <div class="text-right mt-1">
                          <span class="text-gray-500 text-[10px]">${msg.time}</span>
                        </div>
                      </div>
                    </div>
                  `;
                }

                return "";
              })
              .join("")}
          </div>

          <div class="p-4 border-t border-[#30363d] bg-[#161b22]">
            <div class="flex gap-2">
              <input
                id="file-input"
                type="file"
                accept="image/*"
                class="hidden"
              />
              <button
                id="upload-btn"
                class="bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] text-gray-300 px-3 py-2 rounded-lg text-sm transition-colors"
                title="Upload Image"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </button>
              <input
                id="msg-input"
                type="text"
                placeholder="Type a message..."
                class="flex-1 bg-[#0d1117] border border-[#30363d] rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-blue-500"
              />
              <button
                id="send-btn"
                class="bg-[#238636] hover:bg-[#2ea043] disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium px-4 py-2 rounded-lg text-sm transition-colors"
              >
                Send
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    const msgInput = container.querySelector<HTMLInputElement>("#msg-input")!;
    const sendBtn = container.querySelector<HTMLButtonElement>("#send-btn")!;
    const fileInput = container.querySelector<HTMLInputElement>("#file-input")!;
    const uploadBtn = container.querySelector<HTMLButtonElement>("#upload-btn")!;
    const messagesDiv = container.querySelector<HTMLDivElement>("#messages")!;

    function sendMessage() {
      const text = msgInput.value.trim();
      if (text && state.currentRoom) {
        send({ type: "send_message", room_id: state.currentRoom, content: text });
        msgInput.value = "";
      }
    }

    sendBtn.addEventListener("click", sendMessage);
    msgInput.addEventListener("keydown", (e: KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });

    updateSendBtn();
    function updateSendBtn() {
      sendBtn.disabled = !msgInput.value.trim();
    }
    msgInput.addEventListener("input", updateSendBtn);

    uploadBtn.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", (e: Event) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      if (file.size > 5 * 1024 * 1024) {
        alert("Image must be under 5 MB");
        return;
      }

      const reader = new FileReader();
      reader.onload = (evt) => {
        send({
          type: "send_image",
          room_id: state.currentRoom,
          content: (evt.target as FileReader).result,
          filename: file.name,
        });
      };
      reader.readAsDataURL(file);
      fileInput.value = "";
    });

    container.querySelector("#back-btn")?.addEventListener("click", () => send({ type: "list_rooms" }));
    container.querySelector("#mobile-back")?.addEventListener("click", () => send({ type: "list_rooms" }));

    const leaveHandler = () => {
      if (state.currentRoom) send({ type: "leave_room", room_id: state.currentRoom });
    };
    container.querySelector("#leave-btn")?.addEventListener("click", leaveHandler);
    container.querySelector("#mobile-leave")?.addEventListener("click", leaveHandler);

    scrollToBottom(container);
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
