/// <reference lib="dom" />

import { state, subscribe, send } from "../state.ts";

function scrollToId(id: string): void {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
}

const FEATURES = [
  {
    icon: "M13 10V3L4 14h7v7l9-11h-7z",
    title: "Lightning fast",
    desc: "WebSocket-powered messaging with zero lag and instant delivery.",
  },
  {
    icon: "M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z",
    title: "Anonymous",
    desc: "No accounts, no emails, no tracking. Just pick a username and go.",
  },
  {
    icon: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z",
    title: "Direct & group rooms",
    desc: "Private 1-on-1 chats or multi-user rooms — your call, in one click.",
  },
  {
    icon: "M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z",
    title: "Share images",
    desc: "Drop photos straight into the conversation as easy-to-view messages.",
  },
  {
    icon: "M13 10V3L4 14h7v7l9-11h-7z",
    title: "Auto-reconnect",
    desc: "Connection drops? The client reconnects and picks right back up.",
  },
  {
    icon: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
    title: "Room queue",
    desc: "Full room? Join a fair FIFO queue and get promoted the moment a spot frees up.",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Pick a username",
    desc: "Choose any display name you like — no email, password, or verification needed.",
  },
  {
    num: "02",
    title: "Create or join a room",
    desc: "Start a direct chat, spin up a group, or jump into an existing room by ID.",
  },
  {
    num: "03",
    title: "Start chatting",
    desc: "Send messages and images in real time with a live list of who's online.",
  },
];

export function renderLogin(container: HTMLElement): void {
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
            ${FEATURES.map(
              (f) => `
              <div class="group bg-[#161b22] border border-[#30363d] rounded-2xl p-6 transition-all hover:border-[#58a6ff]/40 hover:bg-[#161b22]/80 hover:-translate-y-1 duration-200">
                <div class="w-11 h-11 rounded-xl bg-[#58a6ff]/10 border border-[#58a6ff]/20 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 text-[#58a6ff]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="${f.icon}" />
                  </svg>
                </div>
                <h3 class="text-base font-bold text-white mb-1.5">${f.title}</h3>
                <p class="text-sm text-gray-400 leading-relaxed">${f.desc}</p>
              </div>
            `
            ).join("")}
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
            ${STEPS.map(
              (s, i) => `
              <div class="relative">
                <div class="bg-[#161b22] border border-[#30363d] rounded-2xl p-6 h-full">
                  <span class="text-4xl font-extrabold text-white/20">${s.num}</span>
                  <h3 class="mt-3 text-lg font-bold text-white">${s.title}</h3>
                  <p class="mt-2 text-sm text-gray-400 leading-relaxed">${s.desc}</p>
                </div>
                ${
                  i < STEPS.length - 1
                    ? `<div class="hidden md:block absolute top-1/2 -right-5 w-10 h-px bg-[#30363d]"></div>`
                    : ""
                }
              </div>
            `
            ).join("")}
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

  const input = container.querySelector<HTMLInputElement>("#username-input")!;
  const btn = container.querySelector<HTMLButtonElement>("#join-btn")!;
  const connectingMsg = container.querySelector<HTMLParagraphElement>("#connecting-msg")!;
  const connectPill = container.querySelector<HTMLSpanElement>("#connect-pill")!;
  const connectDot = container.querySelector<HTMLSpanElement>("#connect-dot")!;
  const connectLabel = container.querySelector<HTMLSpanElement>("#connect-label")!;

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
      send({ type: "set_username", content: name });
    }
  }

  btn.addEventListener("click", handleJoin);
  input.addEventListener("keydown", (e: KeyboardEvent) => {
    if (e.key === "Enter") handleJoin();
  });

  container.querySelector("#nav-join")!.addEventListener("click", () => scrollToId("hero"));
  container.querySelector("#cta-join")!.addEventListener("click", () => {
    document.querySelector("#hero")?.scrollIntoView({ behavior: "smooth" });
    setTimeout(() => input.focus(), 400);
  });

  updateConnectivity();
  const unsub = subscribe(updateConnectivity);

  const observer = new MutationObserver(() => {
    if (!container.contains(input)) {
      unsub();
      observer.disconnect();
    }
  });
  observer.observe(container, { childList: true });
}
