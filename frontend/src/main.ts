/// <reference lib="dom" />

import { state, subscribe, connect } from "./state.ts";
import { renderLogin } from "./views/login.ts";
import { renderMenu } from "./views/menu.ts";
import { renderChat } from "./views/chat.ts";
import { renderWaiting } from "./views/waiting.ts";

const app = document.getElementById("app")!;
const toast = document.getElementById("toast")!;
const toastMsg = document.getElementById("toast-msg")!;

function renderView() {
  app.innerHTML = "";

  switch (state.currentView) {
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

subscribe(() => {
  renderView();
  renderToast();
});

connect();
renderView();
