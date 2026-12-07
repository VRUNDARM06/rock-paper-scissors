document.addEventListener("DOMContentLoaded", async () => {
  const tbody = document.getElementById("leaderboardTableBody");

  try {
    const res = await fetch("/api/leaderboard");
    const data = await res.json();
    const rows = data.leaderboard || [];

    tbody.innerHTML = "";

    if (rows.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 5;
      td.className = "empty-state";
      td.textContent =
        "No ranked matches yet. Finish an online match to claim #1!";
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    rows.forEach((player, index) => {
      const tr = document.createElement("tr");

      const rankTd = document.createElement("td");
      rankTd.textContent = `#${index + 1}`;

      const nameTd = document.createElement("td");
      nameTd.textContent = player.player_name;

      const winsTd = document.createElement("td");
      winsTd.textContent = player.wins;

      const matchesTd = document.createElement("td");
      matchesTd.textContent = player.matches_played;

      const rateTd = document.createElement("td");
      rateTd.textContent = `${Number(player.win_rate).toFixed(1)}%`;

      tr.append(rankTd, nameTd, winsTd, matchesTd, rateTd);
      tbody.appendChild(tr);
    });
  } catch {
    tbody.innerHTML = `<tr><td colspan="5" class="empty-state">Failed to load leaderboard.</td></tr>`;
  }
});
