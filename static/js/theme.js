document.addEventListener("DOMContentLoaded", () => {
  const htmlEl = document.documentElement;
  const themeToggle = document.getElementById("themeToggle");
  const soundToggle = document.getElementById("soundToggle");
  const menuToggle = document.getElementById("menuToggle");
  const navLinks = document.getElementById("navLinks");

  // Load saved theme or default to dark
  const savedTheme = localStorage.getItem("rps_theme") || "dark";
  applyTheme(savedTheme);

  function applyTheme(theme) {
    htmlEl.setAttribute("data-theme", theme);
    localStorage.setItem("rps_theme", theme);
    if (themeToggle) {
      themeToggle.textContent = theme === "dark" ? "☀️" : "🌙";
    }
  }

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const current = htmlEl.getAttribute("data-theme");
      applyTheme(current === "dark" ? "light" : "dark");
      if (window.RPSSound) RPSSound.playClick();
    });
  }

  // Sound mute/unmute toggle
  function syncSoundButton() {
    if (!soundToggle || !window.RPSSound) return;
    soundToggle.textContent = RPSSound.isMuted() ? "🔇" : "🔊";
  }

  syncSoundButton();

  if (soundToggle) {
    soundToggle.addEventListener("click", () => {
      if (!window.RPSSound) return;
      const nextMuted = !RPSSound.isMuted();
      RPSSound.setMuted(nextMuted);
      syncSoundButton();
      if (!nextMuted) RPSSound.playClick();
    });
  }

  if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => {
      navLinks.classList.toggle("open");
    });
  }
});
