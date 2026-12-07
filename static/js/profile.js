document.addEventListener("DOMContentLoaded", () => {
  const nameInput = document.getElementById("profileNameInput");
  const saveBtn = document.getElementById("saveProfileBtn");
  const clearBtn = document.getElementById("clearDataBtn");
  const statusEl = document.getElementById("profileStatus");

  function renderProfile() {
    nameInput.value = RPSStorage.getPlayerName();
    const stats = RPSStorage.getStats();

    document.getElementById("statMatches").textContent = stats.matches;
    document.getElementById("statWins").textContent = stats.wins;
    document.getElementById("statLosses").textContent = stats.losses;
    document.getElementById("statDraws").textContent = stats.draws;
    document.getElementById("statCurrentStreak").textContent =
      stats.currentStreak;
    document.getElementById("statBestStreak").textContent = stats.bestStreak;
  }

  saveBtn.addEventListener("click", () => {
    const saved = RPSStorage.setPlayerName(nameInput.value);
    statusEl.textContent = saved
      ? `Saved! Your display name is now "${saved}".`
      : "Display name cleared (defaulting to 'You').";
  });

  clearBtn.addEventListener("click", () => {
    if (
      !confirm(
        "Clear your saved player name, statistics, and local match history?",
      )
    ) {
      return;
    }
    RPSStorage.clearAll();
    renderProfile();
    statusEl.textContent =
      "All local profile data, stats, and match history have been cleared.";
  });

  renderProfile();
});
