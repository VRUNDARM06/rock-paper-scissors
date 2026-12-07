window.RPSStorage = (() => {
  const KEYS = {
    name: "rps_player_name",
    avatar: "rps_player_avatar",
    stats: "rps_stats",
    history: "rps_match_history",
  };

  const DEFAULT_STATS = {
    matches: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    currentStreak: 0,
    bestStreak: 0,
  };

  function getPlayerName() {
    return localStorage.getItem(KEYS.name) || "";
  }

  function setPlayerName(name) {
    const cleaned = (name || "").trim();
    if (cleaned) {
      localStorage.setItem(KEYS.name, cleaned);
    } else {
      localStorage.removeItem(KEYS.name);
    }
    return cleaned;
  }

  function getAvatar() {
    return localStorage.getItem(KEYS.avatar) || "🎮";
  }

  function setAvatar(avatar) {
    const chosen = avatar || "🎮";
    localStorage.setItem(KEYS.avatar, chosen);
    return chosen;
  }

  function getStats() {
    try {
      const raw = localStorage.getItem(KEYS.stats);
      if (!raw) return { ...DEFAULT_STATS };
      return { ...DEFAULT_STATS, ...JSON.parse(raw) };
    } catch {
      return { ...DEFAULT_STATS };
    }
  }

  function getHistory() {
    try {
      const raw = localStorage.getItem(KEYS.history);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function recordMatch({ mode, opponent, playerScore, opponentScore, result }) {
    const stats = getStats();
    stats.matches += 1;

    if (result === "win") {
      stats.wins += 1;
      stats.currentStreak += 1;
      if (stats.currentStreak > stats.bestStreak) {
        stats.bestStreak = stats.currentStreak;
      }
    } else if (result === "loss") {
      stats.losses += 1;
      stats.currentStreak = 0;
    } else {
      stats.draws += 1;
      stats.currentStreak = 0;
    }

    localStorage.setItem(KEYS.stats, JSON.stringify(stats));

    const history = getHistory();
    history.unshift({
      date: new Date().toLocaleString(),
      mode,
      opponent,
      score: `${playerScore} - ${opponentScore}`,
      result,
    });

    localStorage.setItem(KEYS.history, JSON.stringify(history.slice(0, 50)));
    return stats;
  }

  function clearAll() {
    localStorage.removeItem(KEYS.name);
    localStorage.removeItem(KEYS.avatar);
    localStorage.removeItem(KEYS.stats);
    localStorage.removeItem(KEYS.history);
  }

  return {
    getPlayerName,
    setPlayerName,
    getAvatar,
    setAvatar,
    getStats,
    getHistory,
    recordMatch,
    clearAll,
  };
})();
