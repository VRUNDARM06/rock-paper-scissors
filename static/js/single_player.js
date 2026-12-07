document.addEventListener("DOMContentLoaded", () => {
  const moveButtons = document.querySelectorAll(".move-btn");
  const playerNameLabel = document.getElementById("playerNameLabel");
  const playerScoreEl = document.getElementById("playerScore");
  const aiScoreEl = document.getElementById("aiScore");
  const roundDisplayEl = document.getElementById("roundDisplay");
  const statusEl = document.getElementById("roundStatus");
  const resetBtn = document.getElementById("resetMatchBtn");
  const difficultySelect = document.getElementById("aiDifficulty");

  const MOVE_LABELS = {
    rock: "🪨 Rock",
    paper: "📄 Paper",
    scissors: "✂️ Scissors",
  };

  const savedName = window.RPSStorage ? RPSStorage.getPlayerName() : "";
  if (playerNameLabel) {
    playerNameLabel.textContent = savedName || "You";
  }

  function setButtonsDisabled(disabled) {
    moveButtons.forEach((btn) => {
      btn.disabled = disabled;
    });
  }

  function capitalize(word) {
    return word ? word.charAt(0).toUpperCase() + word.slice(1) : "";
  }

  function renderMatch(match, lastRound = null) {
    playerScoreEl.textContent = match.player_score;
    aiScoreEl.textContent = match.opponent_score;

    if (match.is_finished) {
      roundDisplayEl.textContent = `Match Complete (${match.total_rounds} / ${match.total_rounds})`;
      setButtonsDisabled(true);

      let finalMessage = "";
      if (match.winner === "player") {
        finalMessage = `🏆 ${playerNameLabel.textContent} won the match ${match.player_score}–${match.opponent_score}!`;
      } else if (match.winner === "opponent") {
        finalMessage = `🤖 AI won the match ${match.opponent_score}–${match.player_score}!`;
      } else {
        finalMessage = `🤝 Match ended in a ${match.player_score}–${match.opponent_score} draw!`;
      }

      if (lastRound) {
        const pMove = MOVE_LABELS[lastRound.player_move];
        const aiMove = MOVE_LABELS[lastRound.opponent_move];
        statusEl.textContent = `Last round: You chose ${pMove}, AI chose ${aiMove}. ${finalMessage}`;
      } else {
        statusEl.textContent = finalMessage;
      }
      return;
    }

    const currentRound = match.completed_rounds + 1;
    roundDisplayEl.textContent = `Round ${currentRound} / ${match.total_rounds}`;
    setButtonsDisabled(false);

    if (lastRound) {
      const pMove = MOVE_LABELS[lastRound.player_move];
      const aiMove = MOVE_LABELS[lastRound.opponent_move];

      if (lastRound.outcome === "player") {
        statusEl.textContent = `✅ You win the round! ${pMove} beats ${aiMove}.`;
      } else if (lastRound.outcome === "opponent") {
        statusEl.textContent = `❌ AI wins the round! ${aiMove} beats ${pMove}.`;
      } else {
        statusEl.textContent = `⚖️ Draw! Both chose ${pMove}. Draws don't count — play Round ${currentRound} again.`;
      }
    }
  }

  async function loadState() {
    const res = await fetch("/api/single-player/state");
    const data = await res.json();
    renderMatch(data.match);
  }

  async function startNewMatch() {
    const res = await fetch("/api/single-player/start", { method: "POST" });
    const data = await res.json();
    renderMatch(data.match);
    statusEl.textContent =
      "New match started! Choose Rock, Paper, or Scissors.";
  }

  async function playMove(move) {
    setButtonsDisabled(true);
    try {
      const res = await fetch("/api/single-player/play", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          move,
          difficulty: difficultySelect.value,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        statusEl.textContent = data.error || "Something went wrong.";
        return;
      }

      if (data.match.is_finished && window.RPSStorage) {
        const result =
          data.match.winner === "player"
            ? "win"
            : data.match.winner === "opponent"
              ? "loss"
              : "draw";

        RPSStorage.recordMatch({
          mode: "Single Player",
          opponent: `AI (${capitalize(difficultySelect.value)})`,
          playerScore: data.match.player_score,
          opponentScore: data.match.opponent_score,
          result,
        });
      }

      renderMatch(data.match, data);
    } catch (err) {
      statusEl.textContent = "Network error. Make sure Flask is running.";
      setButtonsDisabled(false);
    }
  }

  moveButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      playMove(btn.dataset.move);
    });
  });

  resetBtn.addEventListener("click", startNewMatch);

  loadState();
});
