document.addEventListener("DOMContentLoaded", () => {
  const setupPanel = document.getElementById("localSetupPanel");
  const matchPanel = document.getElementById("localMatchPanel");

  const p1Input = document.getElementById("p1Name");
  const p2Input = document.getElementById("p2Name");
  const startBtn = document.getElementById("startLocalBtn");

  const p1ScoreLabel = document.getElementById("p1ScoreLabel");
  const p2ScoreLabel = document.getElementById("p2ScoreLabel");
  const p1ScoreEl = document.getElementById("p1Score");
  const p2ScoreEl = document.getElementById("p2Score");
  const roundDisplayEl = document.getElementById("localRoundDisplay");

  const turnView = document.getElementById("turnView");
  const passView = document.getElementById("passView");
  const revealView = document.getElementById("revealView");

  const turnPrompt = document.getElementById("turnPrompt");
  const moveButtons = document.querySelectorAll(".local-move-btn");

  const passHeading = document.getElementById("passHeading");
  const passSubtext = document.getElementById("passSubtext");
  const readyP2Btn = document.getElementById("readyP2Btn");

  const revealP1Name = document.getElementById("revealP1Name");
  const revealP2Name = document.getElementById("revealP2Name");
  const revealP1Icon = document.getElementById("revealP1Icon");
  const revealP2Icon = document.getElementById("revealP2Icon");
  const revealP1Text = document.getElementById("revealP1Text");
  const revealP2Text = document.getElementById("revealP2Text");
  const resultStatusEl = document.getElementById("localResultStatus");

  const nextRoundRow = document.getElementById("nextRoundRow");
  const nextRoundBtn = document.getElementById("nextRoundBtn");
  const matchEndRow = document.getElementById("matchEndRow");
  const rematchBtn = document.getElementById("rematchLocalBtn");
  const changePlayersBtn = document.getElementById("changePlayersBtn");

  const MOVES = {
    rock: { icon: "🪨", label: "Rock" },
    paper: { icon: "📄", label: "Paper" },
    scissors: { icon: "✂️", label: "Scissors" },
  };

  let players = { p1: "Player 1", p2: "Player 2" };
  let currentTurn = 1; // 1 = Player 1, 2 = Player 2

  // Pre-fill Player 1 name from LocalStorage if saved
  if (window.RPSStorage) {
    const savedName = RPSStorage.getPlayerName();
    if (savedName) {
      p1Input.value = savedName;
    }
  }

  function showSubView(viewName) {
    turnView.classList.toggle("hidden", viewName !== "turn");
    passView.classList.toggle("hidden", viewName !== "pass");
    revealView.classList.toggle("hidden", viewName !== "reveal");
  }

  function setMoveButtonsDisabled(disabled) {
    moveButtons.forEach((btn) => {
      btn.disabled = disabled;
    });
  }

  function updateScoreboard(match) {
    p1ScoreLabel.textContent = players.p1;
    p2ScoreLabel.textContent = players.p2;
    p1ScoreEl.textContent = match.player_score;
    p2ScoreEl.textContent = match.opponent_score;

    if (match.is_finished) {
      roundDisplayEl.textContent = `Match Complete (${match.total_rounds} / ${match.total_rounds})`;
    } else {
      roundDisplayEl.textContent = `Round ${match.completed_rounds + 1} / ${match.total_rounds}`;
    }
  }

  function startPlayer1Turn() {
    currentTurn = 1;
    turnPrompt.textContent = `${players.p1}'s Turn — Choose secretly!`;
    setMoveButtonsDisabled(false);
    showSubView("turn");
  }

  function startPlayer2Turn() {
    currentTurn = 2;
    turnPrompt.textContent = `${players.p2}'s Turn — Choose your move!`;
    setMoveButtonsDisabled(false);
    showSubView("turn");
  }

  async function startMatch() {
    const p1_name = p1Input.value.trim() || "Player 1";
    const p2_name = p2Input.value.trim() || "Player 2";

    const res = await fetch("/api/local/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ p1_name, p2_name }),
    });
    const data = await res.json();
    players = data.players;

    setupPanel.classList.add("hidden");
    matchPanel.classList.remove("hidden");

    updateScoreboard(data.match);
    startPlayer1Turn();
  }

  async function handleMoveSelection(move) {
    setMoveButtonsDisabled(true);

    if (currentTurn === 1) {
      const res = await fetch("/api/local/p1-move", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ move }),
      });
      if (!res.ok) {
        setMoveButtonsDisabled(false);
        return;
      }
      passHeading.textContent = `${players.p1} locked in their move!`;
      passSubtext.textContent = `Pass the device to ${players.p2}. Click below when ready.`;
      readyP2Btn.textContent = `I'm Ready (${players.p2})`;
      showSubView("pass");
    } else {
      const res = await fetch("/api/local/p2-move", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ move }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMoveButtonsDisabled(false);
        return;
      }
      renderReveal(data);
    }
  }

  function renderReveal(data) {
    const { p1_move, p2_move, outcome, match } = data;
    updateScoreboard(match);

    revealP1Name.textContent = players.p1;
    revealP2Name.textContent = players.p2;
    revealP1Icon.textContent = MOVES[p1_move].icon;
    revealP1Text.textContent = MOVES[p1_move].label;
    revealP2Icon.textContent = MOVES[p2_move].icon;
    revealP2Text.textContent = MOVES[p2_move].label;

    let roundText = "";
    if (outcome === "player") {
      roundText = `✅ ${players.p1} wins the round!`;
    } else if (outcome === "opponent") {
      roundText = `✅ ${players.p2} wins the round!`;
    } else {
      roundText = "⚖️ Draw! Draws don't count — replay this round.";
    }

    if (match.is_finished) {
      let finalText = "";
      if (match.winner === "player") {
        finalText = `🏆 ${players.p1} wins the match ${match.player_score}–${match.opponent_score}!`;
      } else if (match.winner === "opponent") {
        finalText = `🏆 ${players.p2} wins the match ${match.opponent_score}–${match.player_score}!`;
      } else {
        finalText = `🤝 Match ended in a ${match.player_score}–${match.opponent_score} draw!`;
      }

      resultStatusEl.textContent = `${roundText} ${finalText}`;
      nextRoundRow.classList.add("hidden");
      matchEndRow.classList.remove("hidden");

      if (window.RPSStorage) {
        const localResult =
          match.winner === "player"
            ? "win"
            : match.winner === "opponent"
              ? "loss"
              : "draw";

        RPSStorage.recordMatch({
          mode: "2-Player Local",
          opponent: players.p2,
          playerScore: match.player_score,
          opponentScore: match.opponent_score,
          result: localResult,
        });
      }
    } else {
      resultStatusEl.textContent = roundText;
      nextRoundBtn.textContent =
        outcome === "draw" ? "Replay Round" : "Next Round";
      nextRoundRow.classList.remove("hidden");
      matchEndRow.classList.add("hidden");
    }

    showSubView("reveal");
  }

  startBtn.addEventListener("click", startMatch);
  readyP2Btn.addEventListener("click", startPlayer2Turn);
  nextRoundBtn.addEventListener("click", startPlayer1Turn);
  rematchBtn.addEventListener("click", startMatch);

  changePlayersBtn.addEventListener("click", () => {
    matchPanel.classList.add("hidden");
    setupPanel.classList.remove("hidden");
  });

  moveButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      handleMoveSelection(btn.dataset.move);
    });
  });
});
