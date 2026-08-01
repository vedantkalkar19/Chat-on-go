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
function scrollToId(id) {
    document.getElementById(id)?.scrollIntoView({
        behavior: "smooth"
    });
}
const FEATURES = [
    {
        icon: "M13 10V3L4 14h7v7l9-11h-7z",
        title: "Lightning fast",
        desc: "WebSocket-powered messaging with zero lag and instant delivery."
    },
    {
        icon: "M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z",
        title: "Anonymous",
        desc: "No accounts, no emails, no tracking. Just pick a username and go."
    },
    {
        icon: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z",
        title: "Direct & group rooms",
        desc: "Private 1-on-1 chats or multi-user rooms — your call, in one click."
    },
    {
        icon: "M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z",
        title: "Share images",
        desc: "Drop photos straight into the conversation as easy-to-view messages."
    },
    {
        icon: "M13 10V3L4 14h7v7l9-11h-7z",
        title: "Auto-reconnect",
        desc: "Connection drops? The client reconnects and picks right back up."
    },
    {
        icon: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
        title: "Room queue",
        desc: "Full room? Join a fair FIFO queue and get promoted the moment a spot frees up."
    }
];
const STEPS = [
    {
        num: "01",
        title: "Pick a username",
        desc: "Choose any display name you like — no email, password, or verification needed."
    },
    {
        num: "02",
        title: "Create or join a room",
        desc: "Start a direct chat, spin up a group, or jump into an existing room by ID."
    },
    {
        num: "03",
        title: "Start chatting",
        desc: "Send messages and images in real time with a live list of who's online."
    }
];
function renderLogin(container) {
    container.innerHTML = `
    <div class="min-h-screen flex flex-col bg-[#0d1117]">
      <!-- NAVBAR -->
      <nav class="fixed top-0 inset-x-0 z-50 border-b border-white/5 bg-[#0d1117]/80 backdrop-blur-xl">
        <div class="max-w-6xl mx-auto flex items-center justify-between px-4 sm:px-6 py-3.5">
          <a class="flex items-center gap-2.5 select-none">
            <span class="w-9 h-9 rounded-xl bg-[#58a6ff] flex items-center justify-center shadow-lg shadow-[#58a6ff]/20">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </span>
            <span class="text-lg font-extrabold tracking-tight text-white">Chat-on-go</span>
          </a>
          <div class="flex items-center gap-3">
            <span
              id="connect-pill"
              class="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border border-[#30363d] text-gray-400"
            >
              <span id="connect-dot" class="w-2 h-2 rounded-full bg-yellow-400 animate-pulse"></span>
              <span id="connect-label">Connecting…</span>
            </span>
            <button
              id="nav-join"
              class="btn-primary px-4 py-2 text-sm cursor-pointer"
            >
              Join now
            </button>
          </div>
        </div>
      </nav>

      <!-- HERO -->
      <header id="hero" class="relative pt-32 pb-16 sm:pt-40 sm:pb-24 px-4 overflow-hidden">
        <div class="pointer-events-none absolute inset-0">
          <div class="absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[500px] rounded-full bg-[#58a6ff]/10 blur-[120px]"></div>
          <div class="absolute top-40 -left-32 w-[400px] h-[400px] rounded-full bg-[#238636]/10 blur-[100px]"></div>
          <div class="absolute top-64 -right-32 w-[400px] h-[400px] rounded-full bg-[#a371f7]/10 blur-[100px]"></div>
        </div>

        <div class="relative max-w-4xl mx-auto text-center">
          <div class="inline-flex items-center gap-2 text-xs font-semibold text-[#58a6ff] bg-[#58a6ff]/10 border border-[#58a6ff]/20 rounded-full px-4 py-1.5 mb-6">
            <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            Real-time &amp; fully anonymous
          </div>

          <h1 class="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.05] text-white">
            Chat with anyone,
            <br class="hidden sm:block" />
            <span class="text-[#58a6ff]">
              instantly.
            </span>
          </h1>

          <p class="mt-6 text-base sm:text-lg text-gray-400 max-w-2xl mx-auto leading-relaxed">
            A lightweight, real-time chat app with no sign-up required. Pick a username,
            drop into a room, and start talking — messages deliver in milliseconds.
          </p>

          <!-- JOIN CARD -->
          <div class="mt-10 max-w-lg mx-auto bg-[#161b22]/80 backdrop-blur border border-[#30363d] rounded-2xl p-3 shadow-2xl shadow-black/40 flex flex-col sm:flex-row gap-2">
            <input
              id="username-input"
              type="text"
              placeholder="Enter your username…"
              maxlength="30"
              autocomplete="off"
              class="flex-1 bg-transparent border-0 focus:ring-0 px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none"
            />
            <button
              id="join-btn"
              class="btn-primary px-6 py-3 text-sm whitespace-nowrap cursor-pointer"
            >
              Start chatting
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 inline-block ml-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14m-7-7l7 7-7 7" />
              </svg>
            </button>
          </div>
          <p id="connecting-msg" class="text-yellow-500 text-sm mt-4 hidden">Connecting to server…</p>

          <div class="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs text-gray-500">
            <span class="flex items-center gap-1.5">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-[#3fb950]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
              No sign-up
            </span>
            <span class="flex items-center gap-1.5">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-[#3fb950]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
              Free forever
            </span>
            <span class="flex items-center gap-1.5">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-[#3fb950]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
              No data stored
            </span>
          </div>
        </div>
      </header>

      <!-- FEATURES -->
      <section id="features" class="relative py-16 sm:py-20 px-4 border-t border-white/5 bg-[#0d1117]">
        <div class="max-w-6xl mx-auto">
          <div class="text-center mb-12">
            <h2 class="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
              Everything you need to talk
            </h2>
            <p class="mt-3 text-gray-400 max-w-xl mx-auto">
              Built lean and fast. Just the essentials — nothing to slow you down.
            </p>
          </div>
          <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            ${FEATURES.map((f)=>`
              <div class="group bg-[#161b22] border border-[#30363d] rounded-2xl p-6 transition-all hover:border-[#58a6ff]/40 hover:bg-[#161b22]/80 hover:-translate-y-1 duration-200">
                <div class="w-11 h-11 rounded-xl bg-[#58a6ff]/10 border border-[#58a6ff]/20 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 text-[#58a6ff]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="${f.icon}" />
                  </svg>
                </div>
                <h3 class="text-base font-bold text-white mb-1.5">${f.title}</h3>
                <p class="text-sm text-gray-400 leading-relaxed">${f.desc}</p>
              </div>
            `).join("")}
          </div>
        </div>
      </section>

      <!-- HOW IT WORKS -->
      <section id="how" class="py-16 sm:py-20 px-4 border-t border-white/5">
        <div class="max-w-5xl mx-auto">
          <div class="text-center mb-12">
            <h2 class="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
              Up and running in seconds
            </h2>
            <p class="mt-3 text-gray-400 max-w-xl mx-auto">
              Three steps between you and your first message.
            </p>
          </div>
          <div class="grid md:grid-cols-3 gap-6">
            ${STEPS.map((s, i)=>`
              <div class="relative">
                <div class="bg-[#161b22] border border-[#30363d] rounded-2xl p-6 h-full">
                  <span class="text-4xl font-extrabold text-white/20">${s.num}</span>
                  <h3 class="mt-3 text-lg font-bold text-white">${s.title}</h3>
                  <p class="mt-2 text-sm text-gray-400 leading-relaxed">${s.desc}</p>
                </div>
                ${i < STEPS.length - 1 ? `<div class="hidden md:block absolute top-1/2 -right-5 w-10 h-px bg-[#30363d]"></div>` : ""}
              </div>
            `).join("")}
          </div>
        </div>
      </section>

      <!-- CTA -->
      <section class="relative py-16 sm:py-24 px-4 overflow-hidden">
        <div class="pointer-events-none absolute inset-0">
          <div class="absolute bottom-0 left-1/2 -translate-x-1/2 w-[700px] h-[300px] rounded-full bg-[#238636]/10 blur-[120px]"></div>
        </div>
        <div class="relative max-w-3xl mx-auto text-center bg-[#161b22]/70 backdrop-blur border border-[#30363d] rounded-3xl p-10 sm:p-14">
          <h2 class="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Ready to start chatting?
          </h2>
          <p class="mt-3 text-gray-400 max-w-lg mx-auto">
            Jump in right now — it takes less time than reading this sentence.
          </p>
          <button
            id="cta-join"
            class="btn-primary mt-8 px-8 py-3.5 text-base cursor-pointer"
          >
            Join Chat-on-go
          </button>
        </div>
      </section>

      <!-- FOOTER -->
      <footer class="border-t border-white/5 py-8 px-4">
        <div class="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500">
          <div class="flex items-center gap-2">
            <span class="w-6 h-6 rounded-lg bg-[#58a6ff] flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2"><path d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
            </span>
            <span class="font-semibold text-gray-400">Chat-on-go</span>
          </div>
          <span>Anonymous chat &middot; Built with Go + WebSockets</span>
        </div>
      </footer>
    </div>
  `;
    const input = container.querySelector("#username-input");
    const btn = container.querySelector("#join-btn");
    const connectingMsg = container.querySelector("#connecting-msg");
    const connectPill = container.querySelector("#connect-pill");
    const connectDot = container.querySelector("#connect-dot");
    const connectLabel = container.querySelector("#connect-label");
    function updateConnectivity() {
        btn.disabled = !state.isConnected;
        connectingMsg.classList.toggle("hidden", state.isConnected);
        if (state.isConnected) {
            connectPill.classList.remove("hidden");
            connectPill.classList.replace("text-gray-400", "text-[#3fb950]");
            connectPill.classList.replace("border-[#30363d]", "border-[#3fb950]/30");
            connectDot.className = "w-2 h-2 rounded-full bg-[#3fb950]";
            connectLabel.textContent = "Connected";
        } else {
            connectPill.classList.remove("hidden");
            connectPill.classList.replace("text-[#3fb950]", "text-gray-400");
            connectPill.classList.replace("border-[#3fb950]/30", "border-[#30363d]");
            connectDot.className = "w-2 h-2 rounded-full bg-yellow-400 animate-pulse";
            connectLabel.textContent = "Connecting…";
        }
    }
    function handleJoin() {
        const name = input.value.trim();
        if (name && state.isConnected) {
            btn.disabled = true;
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
    container.querySelector("#nav-join").addEventListener("click", ()=>scrollToId("hero"));
    container.querySelector("#cta-join").addEventListener("click", ()=>{
        document.querySelector("#hero")?.scrollIntoView({
            behavior: "smooth"
        });
        setTimeout(()=>input.focus(), 400);
    });
    updateConnectivity();
    const unsub = subscribe(updateConnectivity);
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
            ${state.rooms.length > 0 ? `<span class="text-xs text-gray-500">${state.rooms.length} total</span>` : ""}
          </div>

          ${state.rooms.length > 0 ? `
            <div class="flex flex-col gap-2.5">
              ${state.rooms.map((room)=>`
                <button
                  data-room-id="${room.id}"
                  class="room-btn group flex items-center gap-4 bg-[#161b22] border border-[#30363d] hover:border-[#58a6ff]/40 hover:bg-[#161b22]/70 rounded-2xl px-5 py-4 text-left transition-all cursor-pointer"
                >
                  <span class="w-10 h-10 rounded-xl ${room.is_group ? "bg-[#3fb950]/10 border border-[#3fb950]/20" : "bg-[#58a6ff]/10 border border-[#58a6ff]/20"} flex items-center justify-center shrink-0">
                    <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 ${room.is_group ? "text-[#3fb950]" : "text-[#58a6ff]"}" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${room.is_group ? "M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" : "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"}" /></svg>
                  </span>
                  <span class="flex-1 min-w-0">
                    <span class="block font-mono text-sm text-white truncate">${room.id}</span>
                    <span class="block text-xs text-gray-500 mt-0.5">
                      ${room.is_group ? "Group" : "Direct"} &middot; ${room.users} user${room.users !== 1 ? "s" : ""}
                    </span>
                  </span>
                  <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-gray-600 group-hover:text-gray-300 transition-colors shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" /></svg>
                </button>
              `).join("")}
            </div>
          ` : `
            <div class="text-center bg-[#161b22]/50 border border-dashed border-[#30363d] rounded-2xl py-12">
              <div class="w-12 h-12 mx-auto mb-3 rounded-full bg-[#30363d]/30 flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
              </div>
              <p class="text-sm text-gray-400 font-medium">No rooms yet</p>
              <p class="text-xs text-gray-500 mt-1">Create or join a room to get started</p>
            </div>
          `}
        </main>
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
