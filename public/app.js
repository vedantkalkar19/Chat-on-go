const listeners = [];
const state = {
    ws: null,
    userId: null,
    username: "",
    currentRoom: null,
    currentRoomIsGroup: false,
    currentView: "login",
    messages: {},
    userList: [],
    userCount: 0,
    rooms: [],
    queuePosition: null,
    isConnected: false,
    toastMessage: "",
    toastVisible: false,
    toastTimer: null
};
function subscribe(listener) {
    listeners.push(listener);
    return ()=>{
        const idx = listeners.indexOf(listener);
        if (idx !== -1) listeners.splice(idx, 1);
    };
}
function notify() {
    for (const fn of listeners)fn();
}
function set(key, value) {
    state[key] = value;
    notify();
}
let reconnectTimer = null;
function showToast(message, duration = 3000) {
    set("toastMessage", message);
    set("toastVisible", true);
    if (state.toastTimer) clearTimeout(state.toastTimer);
    set("toastTimer", setTimeout(()=>set("toastVisible", false), duration));
}
function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}
function send(data) {
    if (state.ws && state.ws.readyState === WebSocket.OPEN) {
        state.ws.send(JSON.stringify(data));
    }
}
function handleMessage(msg) {
    switch(msg.type){
        case "registered":
            set("userId", msg.content);
            break;
        case "username_set":
            set("username", msg.content);
            set("currentView", "menu");
            break;
        case "room_created":
        case "room_joined":
            set("currentRoom", msg.room_id);
            set("currentRoomIsGroup", msg.is_group);
            if (!state.messages[msg.room_id]) {
                state.messages[msg.room_id] = [];
            }
            set("currentView", "chat");
            break;
        case "room_left":
            if (state.currentRoom === msg.room_id) {
                set("currentRoom", null);
                set("currentRoomIsGroup", false);
            }
            set("currentView", "menu");
            break;
        case "room_list":
            set("rooms", msg.rooms || []);
            break;
        case "user_list":
            set("userList", (msg.users || []).map((name, i)=>({
                    name,
                    id: msg.user_ids?.[i]
                })));
            set("userCount", msg.users?.length || 0);
            break;
        case "new_message":
        case "send_message":
            if (msg.room_id && state.messages[msg.room_id]) {
                state.messages[msg.room_id].push({
                    type: "text",
                    sender: msg.sender,
                    content: msg.content,
                    time: msg.time,
                    senderId: msg.sender_id
                });
                notify();
            }
            break;
        case "new_image":
        case "send_image":
            if (msg.room_id && state.messages[msg.room_id]) {
                state.messages[msg.room_id].push({
                    type: "image",
                    sender: msg.sender,
                    content: msg.content,
                    time: msg.time,
                    senderId: msg.sender_id,
                    filename: msg.filename
                });
                notify();
            }
            break;
        case "user_joined":
            if (msg.room_id && state.messages[msg.room_id]) {
                state.messages[msg.room_id].push({
                    type: "system",
                    text: `${escapeHtml(msg.content)} joined the room`
                });
                notify();
            }
            break;
        case "user_left":
            if (msg.room_id && state.messages[msg.room_id]) {
                state.messages[msg.room_id].push({
                    type: "system",
                    text: `${escapeHtml(msg.content)} left the room`
                });
                notify();
            }
            break;
        case "room_deleted":
            set("currentRoom", null);
            set("currentRoomIsGroup", false);
            set("currentView", "menu");
            showToast("Room has been deleted", 3000);
            send({
                type: "list_rooms"
            });
            break;
        case "waiting":
            set("currentRoom", msg.room_id);
            set("queuePosition", msg.position);
            set("currentView", "waiting");
            break;
        case "promoted":
            set("currentRoom", msg.room_id);
            set("currentRoomIsGroup", msg.is_group);
            set("queuePosition", null);
            if (!state.messages[msg.room_id]) {
                state.messages[msg.room_id] = [];
            }
            set("currentView", "chat");
            break;
        case "error":
            showToast(msg.content, 4000);
            break;
    }
}
function connect() {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.host;
    set("ws", new WebSocket(`${protocol}//${host}/ws`));
    state.ws.onopen = ()=>{
        set("isConnected", true);
        if (reconnectTimer) {
            clearTimeout(reconnectTimer);
            reconnectTimer = null;
        }
        if (state.username) {
            send({
                type: "set_username",
                content: state.username
            });
        }
    };
    state.ws.onmessage = (event)=>{
        const lines = event.data.split("\n");
        for (const line of lines){
            if (!line.trim()) continue;
            try {
                const msg = JSON.parse(line);
                handleMessage(msg);
            } catch (e) {
                console.error("Failed to parse message:", e);
            }
        }
    };
    state.ws.onclose = ()=>{
        set("isConnected", false);
        reconnectTimer = setTimeout(connect, 2000);
    };
    state.ws.onerror = ()=>{
        console.error("WebSocket error");
    };
}
function renderLogin(container) {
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
    const input = container.querySelector("#username-input");
    const btn = container.querySelector("#join-btn");
    const connectingMsg = container.querySelector("#connecting-msg");
    function updateButton() {
        btn.disabled = !state.isConnected;
        connectingMsg.classList.toggle("hidden", state.isConnected);
    }
    function handleJoin() {
        const name = input.value.trim();
        if (name) {
            send({
                type: "set_username",
                content: name
            });
        }
    }
    btn.addEventListener("click", handleJoin);
    input.addEventListener("keydown", (e)=>{
        if (e.key === "Enter") handleJoin();
    });
    updateButton();
    const unsub = subscribe(updateButton);
    const observer = new MutationObserver(()=>{
        if (!container.contains(input)) {
            unsub();
            observer.disconnect();
        }
    });
    observer.observe(container, {
        childList: true
    });
}
function renderMenu(container) {
    send({
        type: "list_rooms"
    });
    function render() {
        container.innerHTML = `
      <div class="min-h-screen flex items-center justify-center p-4">
        <div class="bg-[#161b22] border border-[#30363d] rounded-xl p-8 w-full max-w-md">
          <div class="text-center mb-6">
            <h1 class="text-xl font-bold">Chat-on-go</h1>
            <p class="text-gray-400 text-sm mt-1">
              Logged in as <span class="text-blue-400">${escapeHtml1(state.username)}</span>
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

          ${state.rooms.length > 0 ? `
            <h2 class="text-sm text-gray-400 mb-2">Your Rooms</h2>
            <div class="flex flex-col gap-2">
              ${state.rooms.map((room)=>`
                <button
                  data-room-id="${room.id}"
                  class="room-btn bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] rounded-lg px-4 py-3 text-left transition-colors"
                >
                  <div class="font-mono text-sm">${room.id}</div>
                  <div class="text-xs text-gray-500 mt-1">
                    ${room.is_group ? "Group" : "Direct"} &middot; ${room.users} user${room.users !== 1 ? "s" : ""}
                  </div>
                </button>
              `).join("")}
            </div>
          ` : '<p class="text-center text-gray-500 text-sm">No rooms yet. Create or join one!</p>'}
        </div>
      </div>
    `;
        container.querySelector("#create-direct").addEventListener("click", ()=>{
            send({
                type: "create_room",
                is_group: false
            });
        });
        container.querySelector("#create-group").addEventListener("click", ()=>{
            send({
                type: "create_room",
                is_group: true
            });
        });
        container.querySelector("#join-room").addEventListener("click", ()=>{
            const roomId = prompt("Enter Room ID:");
            if (roomId && roomId.trim()) {
                send({
                    type: "join_room",
                    room_id: roomId.trim()
                });
            }
        });
        container.querySelectorAll(".room-btn").forEach((btn)=>{
            btn.addEventListener("click", ()=>{
                const roomId = btn.dataset.roomId;
                if (roomId) {
                    send({
                        type: "join_room",
                        room_id: roomId
                    });
                }
            });
        });
    }
    render();
    const unsub = subscribe(render);
    const observer = new MutationObserver(()=>{
        if (!container.contains(container.firstChild)) {
            unsub();
            observer.disconnect();
        }
    });
    observer.observe(container, {
        childList: true
    });
}
function escapeHtml1(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}
function scrollToBottom(container) {
    const messagesDiv = container.querySelector("#messages");
    if (messagesDiv) {
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
    }
}
function renderChat(container) {
    function render() {
        const currentMessages = state.messages[state.currentRoom] || [];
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
              ${state.userList.map((user)=>`
                <li class="text-sm py-1">
                  <span class="text-green-400 mr-1">&bull;</span>
                  ${escapeHtml(user.name)}
                  ${user.id === state.userId ? '<span class="text-blue-400 text-xs">(you)</span>' : ""}
                </li>
              `).join("")}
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
            ${currentMessages.map((msg)=>{
            if (msg.type === "system") {
                return `<div class="text-center text-gray-500 text-xs py-1">${msg.text}</div>`;
            }
            if (msg.type === "text") {
                const isMe = msg.senderId === state.userId;
                return `
                    <div class="flex ${isMe ? "justify-end" : "justify-start"}">
                      <div class="max-w-[75%] rounded-xl px-4 py-2 text-sm ${isMe ? "bg-[#238636] text-white rounded-br-sm" : "bg-[#21262d] text-gray-200 rounded-bl-sm"}">
                        ${!isMe ? `<div class="text-[#58a6ff] text-xs mb-1">${escapeHtml(msg.sender)}</div>` : ""}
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
                        ${!isMe ? `<div class="text-[#58a6ff] text-xs mb-1 ml-1">${escapeHtml(msg.sender)}</div>` : ""}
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
        }).join("")}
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
        const msgInput = container.querySelector("#msg-input");
        const sendBtn = container.querySelector("#send-btn");
        const fileInput = container.querySelector("#file-input");
        const uploadBtn = container.querySelector("#upload-btn");
        container.querySelector("#messages");
        function sendMessage() {
            const text = msgInput.value.trim();
            if (text && state.currentRoom) {
                send({
                    type: "send_message",
                    room_id: state.currentRoom,
                    content: text
                });
                msgInput.value = "";
            }
        }
        sendBtn.addEventListener("click", sendMessage);
        msgInput.addEventListener("keydown", (e)=>{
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
        uploadBtn.addEventListener("click", ()=>fileInput.click());
        fileInput.addEventListener("change", (e)=>{
            const file = e.target.files?.[0];
            if (!file) return;
            if (file.size > 5 * 1024 * 1024) {
                alert("Image must be under 5 MB");
                return;
            }
            const reader = new FileReader();
            reader.onload = (evt)=>{
                send({
                    type: "send_image",
                    room_id: state.currentRoom,
                    content: evt.target.result,
                    filename: file.name
                });
            };
            reader.readAsDataURL(file);
            fileInput.value = "";
        });
        container.querySelector("#back-btn")?.addEventListener("click", ()=>send({
                type: "list_rooms"
            }));
        container.querySelector("#mobile-back")?.addEventListener("click", ()=>send({
                type: "list_rooms"
            }));
        const leaveHandler = ()=>{
            if (state.currentRoom) send({
                type: "leave_room",
                room_id: state.currentRoom
            });
        };
        container.querySelector("#leave-btn")?.addEventListener("click", leaveHandler);
        container.querySelector("#mobile-leave")?.addEventListener("click", leaveHandler);
        scrollToBottom(container);
    }
    render();
    const unsub = subscribe(render);
    const observer = new MutationObserver(()=>{
        if (!container.contains(container.firstChild)) {
            unsub();
            observer.disconnect();
        }
    });
    observer.observe(container, {
        childList: true
    });
}
function renderWaiting(container) {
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
        container.querySelector("#leave-queue").addEventListener("click", ()=>{
            if (state.currentRoom) {
                send({
                    type: "leave_room",
                    room_id: state.currentRoom
                });
            }
        });
    }
    render();
    const unsub = subscribe(render);
    const observer = new MutationObserver(()=>{
        if (!container.contains(container.firstChild)) {
            unsub();
            observer.disconnect();
        }
    });
    observer.observe(container, {
        childList: true
    });
}
const app = document.getElementById("app");
const toast = document.getElementById("toast");
const toastMsg = document.getElementById("toast-msg");
function renderView() {
    app.innerHTML = "";
    switch(state.currentView){
        case "login":
            renderLogin(app);
            break;
        case "menu":
            renderMenu(app);
            break;
        case "chat":
            renderChat(app);
            break;
        case "waiting":
            renderWaiting(app);
            break;
    }
}
function renderToast() {
    toast.classList.toggle("hidden", !state.toastVisible);
    toastMsg.textContent = state.toastMessage;
}
subscribe(()=>{
    renderView();
    renderToast();
});
connect();
renderView();
