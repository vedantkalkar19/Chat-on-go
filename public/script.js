const views = {
  login: document.getElementById('login-view'),
  menu: document.getElementById('menu-view'),
  chat: document.getElementById('chat-view'),
  waiting: document.getElementById('waiting-view'),
};

let ws = null;
let userId = null;
let username = '';
let currentRoom = null;
let currentRoomIsGroup = false;
let reconnectTimer = null;

function showView(name) {
  Object.values(views).forEach(v => v.classList.remove('active'));
  views[name].classList.add('active');
}

function showToast(msg, duration = 3000) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  setTimeout(() => t.classList.add('hidden'), duration);
}

function connect() {
  const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  ws = new WebSocket(`${protocol}//${location.host}/ws`);

  ws.onopen = () => {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (username) {
      send({ type: 'set_username', content: username });
    }
  };

  ws.onmessage = (event) => {
    const lines = event.data.split('\n');
    for (const line of lines) {
      if (!line) continue;
      try {
        const msg = JSON.parse(line);
        handleMessage(msg);
      } catch (e) {
        console.error('Parse error:', e);
      }
    }
  };

  ws.onclose = () => {
    if (currentRoom) {
      showToast('Disconnected. Reconnecting...');
    }
    if (!reconnectTimer) {
      reconnectTimer = setTimeout(() => connect(), 2000);
    }
  };

  ws.onerror = () => {};
}

function send(msg) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function handleMessage(msg) {
  switch (msg.type) {
    case 'registered':
      userId = msg.content;
      document.getElementById('user-id').textContent = userId;
      break;

    case 'username_set':
      username = msg.content;
      document.getElementById('display-name').textContent = username;
      showView('menu');
      send({ type: 'list_rooms' });
      break;

    case 'room_created':
      currentRoom = msg.room_id;
      currentRoomIsGroup = msg.is_group;
      openChatView(msg.room_id, msg.is_group);
      break;

    case 'room_joined':
      currentRoom = msg.room_id;
      currentRoomIsGroup = msg.is_group;
      openChatView(msg.room_id, msg.is_group);
      break;

    case 'room_left':
      // Confirmation that server processed our leave
      break;

    case 'room_list':
      renderRoomList(msg.rooms);
      break;

    case 'user_list':
      updateUserList(msg.room_id, msg.users, msg.user_ids, msg.is_group);
      break;

    case 'send_message':
    case 'new_message':
      appendMessage(msg.room_id, msg.sender, msg.content, false, msg.time, msg.sender_id);
      break;

    case 'send_image':
    case 'new_image':
      appendMessage(msg.room_id, msg.sender, msg.content, true, msg.time, msg.sender_id, msg.filename);
      break;

    case 'user_joined':
      if (msg.room_id === currentRoom) {
        removeWaitingIndicator();
        appendSystemMessage(msg.content + ' joined');
      }
      break;

    case 'user_left':
      if (msg.room_id === currentRoom) {
        appendSystemMessage(msg.content + ' left');
      }
      break;

    case 'room_deleted':
      if (msg.room_id === currentRoom) {
        showToast('Chat ended');
        currentRoom = null;
        currentRoomIsGroup = false;
        removeWaitingIndicator();
        showView('menu');
        send({ type: 'list_rooms' });
      }
      break;

    case 'waiting':
      removeWaitingIndicator();
      showView('waiting');
      document.getElementById('queue-position').textContent = msg.position;
      currentRoom = msg.room_id;
      break;

    case 'promoted':
      showToast('You are now in the room!');
      break;

    case 'error':
      showToast(msg.content);
      break;
  }
}

function openChatView(roomId, isGroup) {
  showView('chat');
  document.getElementById('chat-room-id').textContent = roomId;
  document.getElementById('chat-room-type').textContent = isGroup ? 'Group Chat' : 'Direct Chat';
  document.getElementById('messages-container').innerHTML = '';
  document.getElementById('users-container').innerHTML = '';
  document.getElementById('user-count').textContent = '0';
  document.getElementById('message-input').focus();

  if (!isGroup) {
    showWaitingIndicator();
  }
}

function showWaitingIndicator() {
  removeWaitingIndicator();
  const container = document.getElementById('messages-container');
  const div = document.createElement('div');
  div.id = 'waiting-indicator';
  div.className = 'message system waiting';
  div.textContent = '⌛ Waiting for someone to join...';
  container.appendChild(div);
}

function removeWaitingIndicator() {
  const el = document.getElementById('waiting-indicator');
  if (el) el.remove();
}

function appendMessage(roomId, sender, content, isImage, time, senderId, filename) {
  if (roomId !== currentRoom) return;

  const container = document.getElementById('messages-container');
  const div = document.createElement('div');
  const isOwn = senderId === userId;
  div.className = `message ${isOwn ? 'own' : 'other'}`;

  let html = '';
  if (!isOwn) {
    html += `<div class="msg-sender">${escapeHtml(sender)}</div>`;
  }
  if (isImage) {
    html += `<img src="${content}" alt="${escapeHtml(filename || 'Image')}" loading="lazy">`;
  } else {
    html += escapeHtml(content);
  }
  if (time) {
    const d = new Date(time);
    html += `<div class="msg-time">${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}</div>`;
  }
  div.innerHTML = html;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function appendSystemMessage(text) {
  const container = document.getElementById('messages-container');
  const div = document.createElement('div');
  div.className = 'message system';
  div.textContent = text;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function updateUserList(roomId, users, userIds, isGroup) {
  if (roomId !== currentRoom) return;
  const container = document.getElementById('users-container');
  const count = document.getElementById('user-count');
  container.innerHTML = '';
  count.textContent = users.length;
  users.forEach((u, i) => {
    const div = document.createElement('div');
    div.className = 'user-item';
    div.textContent = u;
    if (userIds && userIds[i] === userId) {
      div.textContent += ' (you)';
      div.style.color = '#58a6ff';
    }
    container.appendChild(div);
  });

  if (users.length > 1) {
    removeWaitingIndicator();
  }
}

function renderRoomList(rooms) {
  const container = document.getElementById('rooms-container');
  container.innerHTML = '';
  if (!rooms.length) {
    container.innerHTML = '<p style="color:#8b949e;font-size:13px;">No active rooms. Create or join one!</p>';
    return;
  }
  rooms.forEach(r => {
    const div = document.createElement('div');
    div.className = 'room-item';
    div.innerHTML = `
      <div>
        <div class="room-id">${r.id}</div>
        <div class="room-meta">${r.is_group ? 'Group' : 'Direct'} · ${r.users} users</div>
      </div>
      <span style="color:#58a6ff;font-size:12px;">Open →</span>
    `;
    div.onclick = () => {
      currentRoom = r.id;
      currentRoomIsGroup = r.is_group;
      openChatView(r.id, r.is_group);
      send({ type: 'join_room', room_id: r.id });
    };
    container.appendChild(div);
  });
}

function escapeHtml(text) {
  const d = document.createElement('div');
  d.textContent = text;
  return d.innerHTML;
}

// --- Event Listeners ---

document.getElementById('join-btn').onclick = () => {
  const name = document.getElementById('username-input').value.trim();
  if (!name) {
    showToast('Please enter a username');
    return;
  }
  username = name;
  if (ws && ws.readyState === WebSocket.OPEN) {
    send({ type: 'set_username', content: username });
  }
};

document.getElementById('username-input').onkeydown = (e) => {
  if (e.key === 'Enter') document.getElementById('join-btn').click();
};

document.getElementById('create-chat-btn').onclick = () => {
  send({ type: 'create_room', is_group: false });
};

document.getElementById('create-group-btn').onclick = () => {
  send({ type: 'create_room', is_group: true });
};

document.getElementById('join-room-btn').onclick = () => {
  const id = document.getElementById('join-room-input').value.trim();
  if (!id) {
    showToast('Enter a Room ID');
    return;
  }
  send({ type: 'join_room', room_id: id });
};

document.getElementById('join-room-input').onkeydown = (e) => {
  if (e.key === 'Enter') document.getElementById('join-room-btn').click();
};

document.getElementById('back-btn').onclick = () => {
  currentRoom = null;
  currentRoomIsGroup = false;
  removeWaitingIndicator();
  showView('menu');
  send({ type: 'list_rooms' });
};

document.getElementById('leave-btn').onclick = () => {
  if (currentRoom) {
    send({ type: 'leave_room', room_id: currentRoom });
    currentRoom = null;
    currentRoomIsGroup = false;
    removeWaitingIndicator();
  }
  showView('menu');
  send({ type: 'list_rooms' });
};

document.getElementById('send-btn').onclick = () => {
  const input = document.getElementById('message-input');
  const text = input.value.trim();
  if (!text || !currentRoom) return;
  send({ type: 'send_message', room_id: currentRoom, content: text });
  input.value = '';
};

document.getElementById('message-input').onkeydown = (e) => {
  if (e.key === 'Enter') document.getElementById('send-btn').click();
};

document.getElementById('image-input').onchange = (e) => {
  const file = e.target.files[0];
  if (!file || !currentRoom) return;
  if (file.size > 5 * 1024 * 1024) {
    showToast('Image too large (max 5MB)');
    return;
  }
  const reader = new FileReader();
  reader.onload = (ev) => {
    send({ type: 'send_image', room_id: currentRoom, content: ev.target.result, filename: file.name });
  };
  reader.readAsDataURL(file);
  e.target.value = '';
};

document.getElementById('leave-queue-btn').onclick = () => {
  if (currentRoom) {
    send({ type: 'leave_room', room_id: currentRoom });
    currentRoom = null;
  }
  showView('menu');
  send({ type: 'list_rooms' });
};

// --- Init ---
showView('login');
connect();
