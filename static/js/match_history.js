document.addEventListener("DOMContentLoaded", () => {
  const tableBody = document.getElementById("historyTableBody");
  const history = RPSStorage.getHistory();

  tableBody.innerHTML = "";

  if (history.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 5;
    cell.className = "empty-state";
    cell.textContent =
      "No matches recorded yet. Complete a 6-round match to see it here!";
    row.appendChild(cell);
    tableBody.appendChild(row);
    return;
  }

  history.forEach((entry) => {
    const row = document.createElement("tr");

    const dateCell = document.createElement("td");
    dateCell.textContent = entry.date;

    const modeCell = document.createElement("td");
    modeCell.textContent = entry.mode;

    const oppCell = document.createElement("td");
    oppCell.textContent = entry.opponent;

    const scoreCell = document.createElement("td");
    scoreCell.textContent = entry.score;

    const resultCell = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = `badge badge-${entry.result}`;
    badge.textContent = entry.result;
    resultCell.appendChild(badge);

    row.append(dateCell, modeCell, oppCell, scoreCell, resultCell);
    tableBody.appendChild(row);
  });
});
