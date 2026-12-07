document.addEventListener("DOMContentLoaded", () => {
  const nameInput = document.getElementById("profileNameInput");
  const avatarDisplay = document.getElementById("currentAvatarDisplay");
  const avatarButtons = document.querySelectorAll(".avatar-option");
  const saveBtn = document.getElementById("saveProfileBtn");
  const clearBtn = document.getElementById("clearDataBtn");
  const statusEl = document.getElementById("profileStatus");

  let selectedAvatar = RPSStorage.getAvatar();

  function highlightAvatar(avatar) {
    selectedAvatar = avatar;
    avatarDisplay.textContent = avatar;
    avatarButtons.forEach((btn) => {
      btn.classList.toggle("selected", btn.dataset.avatar === avatar);
    });
  }

  function renderProfile() {
    nameInput.value = RPSStorage.getPlayerName();
    highlightAvatar(RPSStorage.getAvatar());
    const stats = RPSStorage.getStats();

    document.getElementById("statMatches").textContent = stats.matches;
    document.getElementById("statWins").textContent = stats.wins;
    document.getElementById("statLosses").textContent = stats.losses;
    document.getElementById("statDraws").textContent = stats.draws;
    document.getElementById("statCurrentStreak").textContent =
      stats.currentStreak;
    document.getElementById("statBestStreak").textContent = stats.bestStreak;
  }

  avatarButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      highlightAvatar(btn.dataset.avatar);
      if (window.RPSSound) RPSSound.playClick();
    });
  });

  saveBtn.addEventListener("click", () => {
    const savedName = RPSStorage.setPlayerName(nameInput.value);
    const savedAvatar = RPSStorage.setAvatar(selectedAvatar);
    if (window.RPSSound) RPSSound.playClick();

    statusEl.textContent = savedName
      ? `Saved! ${savedAvatar} ${savedName}`
      : `Saved avatar ${savedAvatar} (display name cleared).`;
  });

  clearBtn.addEventListener("click", () => {
    if (
      !confirm(
        "Clear your saved avatar, name, statistics, and local match history?",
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
