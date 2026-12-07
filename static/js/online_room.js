document.addEventListener("DOMContentLoaded", () => {
  const lobbyPanel = document.getElementById("onlineLobbyPanel");
  const gamePanel = document.getElementById("onlineGamePanel");

  const nameInput = document.getElementById("onlinePlayerName");
  const createRoomBtn = document.getElementById("createRoomBtn");
  const roomCodeInput = document.getElementById("roomCodeInput");
  const joinRoomBtn = document.getElementById("joinRoomBtn");
  const lobbyStatus = document.getElementById("lobbyStatus");

  const activeRoomCodeEl = document.getElementById("activeRoomCode");
  const copyCodeBtn = document.getElementById("copyCodeBtn");
  const hostDot = document.getElementById("hostOnlineDot");
  const guestDot = document.getElementById("guestOnlineDot");
  const hostPresenceName = document.getElementById("hostPresenceName");
  const guestPresenceName = document.getElementById("guestPresenceName");

  const hostLabel = document.getElementById("onlineHostLabel");
  const guestLabel = document.getElementById("onlineGuestLabel");
  const hostScoreEl = document.getElementById("onlineHostScore");
  const guestScoreEl = document.getElementById("onlineGuestScore");
  const roundDisplayEl = document.getElementById("onlineRoundDisplay");

  const lockStatusText = document.getElementById("lockStatusText");
  const moveButtons = document.querySelectorAll(".online-move-btn");

  const revealBox = document.getElementById("onlineRevealBox");
  const revealHostName = document.getElementById("onlineRevealHostName");
  const revealGuestName = document.getElementById("onlineRevealGuestName");
  const revealHostIcon = document.getElementById("onlineRevealHostIcon");
  const revealGuestIcon = document.getElementById("onlineRevealGuestIcon");
  const revealHostText = document.getElementById("onlineRevealHostText");
  const revealGuestText = document.getElementById("onlineRevealGuestText");

  const onlineStatus = document.getElementById("onlineStatus");
  const rematchBtn = document.getElementById("rematchOnlineBtn");
  const leaveRoomBtn = document.getElementById("leaveRoomBtn");

  const MOVES = {
    rock: { icon: "🪨", label: "Rock" },
    paper: { icon: "📄", label: "Paper" },
    scissors: { icon: "✂️", label: "Scissors" },
  };

  const socket = io();
  let currentRoom = null;
  let myRole = null; // "host" or "guest"
  let myMoveLocked = false;
  let rematchRequestedByMe = false;

  // Pre-fill player name from LocalStorage
  if (window.RPSStorage) {
    const saved = RPSStorage.getPlayerName();
    if (saved) nameInput.value = saved;
  }

  function setMoveButtonsEnabled(enabled) {
    moveButtons.forEach((btn) => {
      btn.disabled = !enabled;
    });
  }

  function updatePresence(presence, room) {
    if (!presence || !room) return;
    hostDot.classList.toggle("online", !!presence.host_online);
    guestDot.classList.toggle("online", !!presence.guest_online);

    hostPresenceName.textContent = `${room.host_name} (Host)`;
    guestPresenceName.textContent = room.guest_name
      ? `${room.guest_name} (Guest)`
      : "Waiting for guest...";

    if (room.status === "playing") {
      const myLocked =
        myRole === "host" ? presence.host_locked : presence.guest_locked;
      const oppLocked =
        myRole === "host" ? presence.guest_locked : presence.host_locked;

      if (myLocked && !oppLocked) {
        lockStatusText.textContent =
          "🔒 Your move is locked! Waiting for opponent...";
      } else if (!myLocked && oppLocked) {
        lockStatusText.textContent =
          "⚡ Opponent has locked in their move! Pick yours.";
      } else {
        lockStatusText.textContent =
          "Both players pick secretly — moves reveal together.";
      }
    } else {
      lockStatusText.textContent = "";
    }
  }

  function renderRoom(room, presence = null) {
    currentRoom = room;
    activeRoomCodeEl.textContent = room.room_code;

    hostLabel.textContent =
      room.host_name + (myRole === "host" ? " (You)" : "");
    guestLabel.textContent =
      (room.guest_name || "Waiting...") + (myRole === "guest" ? " (You)" : "");
    hostScoreEl.textContent = room.host_score;
    guestScoreEl.textContent = room.guest_score;

    if (room.status === "waiting") {
      roundDisplayEl.textContent = "Waiting for Guest";
      setMoveButtonsEnabled(false);
      rematchBtn.classList.add("hidden");
      onlineStatus.textContent = `Share room code ${room.room_code} with your friend to start!`;
    } else if (room.status === "playing") {
      roundDisplayEl.textContent = `Round ${room.completed_rounds + 1} / ${room.total_rounds}`;
      setMoveButtonsEnabled(!myMoveLocked);
      rematchBtn.classList.add("hidden");
    } else if (room.status === "finished") {
      roundDisplayEl.textContent = `Match Complete (${room.total_rounds} / ${room.total_rounds})`;
      setMoveButtonsEnabled(false);
      rematchBtn.classList.remove("hidden");
    }

    if (presence) {
      updatePresence(presence, room);
    }
  }

  function enterRoomUI(room, role) {
    myRole = role;
    myMoveLocked = false;
    rematchRequestedByMe = false;

    sessionStorage.setItem(
      "rps_online_room",
      JSON.stringify({ code: room.room_code, role }),
    );

    lobbyPanel.classList.add("hidden");
    gamePanel.classList.remove("hidden");
    revealBox.classList.add("hidden");

    renderRoom(room);
    socket.emit("join_room_channel", { room_code: room.room_code, role });
  }

  createRoomBtn.addEventListener("click", async () => {
    const host_name = nameInput.value.trim() || "Host";
    if (window.RPSStorage && nameInput.value.trim()) {
      RPSStorage.setPlayerName(host_name);
    }

    const res = await fetch("/api/rooms/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ host_name }),
    });
    const data = await res.json();
    if (!res.ok) {
      lobbyStatus.textContent = data.error || "Could not create room.";
      return;
    }
    enterRoomUI(data.room, "host");
  });

  joinRoomBtn.addEventListener("click", async () => {
    const code = roomCodeInput.value.trim().toUpperCase();
    const guest_name = nameInput.value.trim() || "Guest";
    if (window.RPSStorage && nameInput.value.trim()) {
      RPSStorage.setPlayerName(guest_name);
    }

    const res = await fetch("/api/rooms/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ room_code: code, guest_name }),
    });
    const data = await res.json();
    if (!res.ok) {
      lobbyStatus.textContent = data.error || "Could not join room.";
      return;
    }
    enterRoomUI(data.room, "guest");
  });

  copyCodeBtn.addEventListener("click", async () => {
    if (!currentRoom) return;
    try {
      await navigator.clipboard.writeText(currentRoom.room_code);
      onlineStatus.textContent = `Copied room code ${currentRoom.room_code}!`;
    } catch {
      onlineStatus.textContent = `Room code: ${currentRoom.room_code}`;
    }
  });

  moveButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!currentRoom || currentRoom.status !== "playing" || myMoveLocked)
        return;
      myMoveLocked = true;
      setMoveButtonsEnabled(false);
      socket.emit("submit_move", {
        room_code: currentRoom.room_code,
        role: myRole,
        move: btn.dataset.move,
      });
    });
  });

  rematchBtn.addEventListener("click", () => {
    if (!currentRoom || rematchRequestedByMe) return;
    rematchRequestedByMe = true;
    rematchBtn.disabled = true;
    rematchBtn.textContent = "Waiting for Opponent...";
    socket.emit("rematch_request", {
      room_code: currentRoom.room_code,
      role: myRole,
    });
  });

  leaveRoomBtn.addEventListener("click", () => {
    socket.emit("leave_room_channel", {});
    sessionStorage.removeItem("rps_online_room");
    currentRoom = null;
    myRole = null;
    gamePanel.classList.add("hidden");
    lobbyPanel.classList.remove("hidden");
    lobbyStatus.textContent = "You left the room.";
  });

  // --- Socket.IO Real-Time Listeners ---

  socket.on("player_joined", ({ room, presence }) => {
    myMoveLocked =
      myRole === "host" ? presence.host_locked : presence.guest_locked;
    renderRoom(room, presence);
    if (room.status === "playing") {
      onlineStatus.textContent =
        "Both players connected! Choose Rock, Paper, or Scissors.";
    }
  });

  socket.on("move_locked", ({ role, presence }) => {
    if (!currentRoom) return;
    updatePresence(presence, currentRoom);
    if (role === myRole) {
      onlineStatus.textContent =
        "Move locked privately! Waiting for opponent...";
    } else {
      onlineStatus.textContent = "Opponent locked in! Make your move.";
    }
  });

  socket.on(
    "round_result",
    ({ host_move, guest_move, outcome, room, presence }) => {
      myMoveLocked = false;
      renderRoom(room, presence);

      revealHostName.textContent = room.host_name;
      revealGuestName.textContent = room.guest_name || "Guest";
      revealHostIcon.textContent = MOVES[host_move].icon;
      revealHostText.textContent = MOVES[host_move].label;
      revealGuestIcon.textContent = MOVES[guest_move].icon;
      revealGuestText.textContent = MOVES[guest_move].label;
      revealBox.classList.remove("hidden");

      if (outcome === "draw") {
        onlineStatus.textContent =
          "⚖️ Draw! Draws don't count — play this round again.";
      } else if (outcome === myRole) {
        onlineStatus.textContent = "✅ You won this round!";
      } else {
        onlineStatus.textContent = "❌ Opponent won this round!";
      }
    },
  );

  socket.on("match_finished", ({ room, winner }) => {
    rematchRequestedByMe = false;
    rematchBtn.disabled = false;
    rematchBtn.textContent = "Request Rematch";
    renderRoom(room);

    let finalMsg = "";
    let localResult = "draw";
    if (winner === "draw") {
      finalMsg = `🤝 Match ended in a ${room.host_score}–${room.guest_score} draw!`;
      localResult = "draw";
    } else if (winner === myRole) {
      finalMsg = `🏆 You won the match ${room.host_score}–${room.guest_score}!`;
      localResult = "win";
    } else {
      finalMsg = `😔 You lost the match ${room.host_score}–${room.guest_score}.`;
      localResult = "loss";
    }
    onlineStatus.textContent = finalMsg;

    if (window.RPSStorage) {
      const myScore = myRole === "host" ? room.host_score : room.guest_score;
      const oppScore = myRole === "host" ? room.guest_score : room.host_score;
      const opponentName = myRole === "host" ? room.guest_name : room.host_name;

      RPSStorage.recordMatch({
        mode: `Online (${room.room_code})`,
        opponent: opponentName || "Opponent",
        playerScore: myScore,
        opponentScore: oppScore,
        result: localResult,
      });
    }
  });

  socket.on("rematch_request", ({ by_role, by_name }) => {
    if (by_role !== myRole) {
      onlineStatus.textContent = `🔄 ${by_name} wants a rematch! Click Accept Rematch to play again.`;
      rematchBtn.textContent = "Accept Rematch";
      rematchBtn.disabled = false;
    }
  });

  socket.on("rematch_accepted", ({ room, presence }) => {
    myMoveLocked = false;
    rematchRequestedByMe = false;
    rematchBtn.disabled = false;
    rematchBtn.textContent = "Request Rematch";
    revealBox.classList.add("hidden");
    renderRoom(room, presence);
    onlineStatus.textContent = "🔥 Rematch started! Round 1 — pick your move.";
  });

  socket.on("player_left", ({ role, presence }) => {
    if (!currentRoom) return;
    updatePresence(presence, currentRoom);
    onlineStatus.textContent = `⚠️ ${role === "host" ? "Host" : "Guest"} disconnected. Waiting for them to return...`;
  });

  socket.on("room_error", ({ error }) => {
    onlineStatus.textContent = error;
  });

  // Auto-reconnect if player refreshed the tab mid-match
  const savedSession = sessionStorage.getItem("rps_online_room");
  if (savedSession) {
    try {
      const { code, role } = JSON.parse(savedSession);
      fetch(`/api/rooms/${code}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && data.room) {
            enterRoomUI(data.room, role);
          } else {
            sessionStorage.removeItem("rps_online_room");
          }
        });
    } catch {
      sessionStorage.removeItem("rps_online_room");
    }
  }
});
