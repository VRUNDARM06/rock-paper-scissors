window.RPSEffects = (() => {
  function runCountdown(statusEl) {
    return new Promise((resolve) => {
      const steps = [
        { label: "3...", soundStep: 3 },
        { label: "2...", soundStep: 2 },
        { label: "1...", soundStep: 1 },
      ];
      let idx = 0;

      function nextStep() {
        if (idx >= steps.length) {
          if (window.RPSSound) RPSSound.playCountdown(0);
          resolve();
          return;
        }

        const current = steps[idx];
        statusEl.classList.remove("countdown-pop");
        // Trigger reflow so the CSS animation restarts cleanly
        void statusEl.offsetWidth;
        statusEl.textContent = current.label;
        statusEl.classList.add("countdown-pop");

        if (window.RPSSound) RPSSound.playCountdown(current.soundStep);
        idx += 1;
        setTimeout(nextStep, 260);
      }

      nextStep();
    });
  }

  function animateOutcome(
    targetEl,
    outcome,
    isMatchFinished = false,
    didPlayerWinMatch = false,
  ) {
    if (!targetEl) return;

    targetEl.classList.remove(
      "anim-win",
      "anim-loss",
      "anim-draw",
      "countdown-pop",
    );
    void targetEl.offsetWidth;

    if (outcome === "win") {
      targetEl.classList.add("anim-win");
    } else if (outcome === "loss") {
      targetEl.classList.add("anim-loss");
    } else if (outcome === "draw") {
      targetEl.classList.add("anim-draw");
    }

    if (!window.RPSSound) return;

    if (isMatchFinished) {
      RPSSound.playMatchEnd(didPlayerWinMatch);
    } else if (outcome === "win") {
      RPSSound.playWin();
    } else if (outcome === "loss") {
      RPSSound.playLoss();
    } else if (outcome === "draw") {
      RPSSound.playDraw();
    }
  }

  return {
    runCountdown,
    animateOutcome,
  };
})();
