from services.db_service import get_db_connection


def record_leaderboard_result(player_name: str, result: str) -> None:
    """Update a player's leaderboard stats. result must be 'win', 'loss', or 'draw'."""
    name = (player_name or "").strip()[:24]
    if not name or name.lower() in ("ai", "you", "player 1", "player 2"):
        return

    with get_db_connection() as conn:
        row = conn.execute(
            "SELECT * FROM leaderboard WHERE player_name = ?", (name,)
        ).fetchone()

        if row is None:
            matches = 1
            wins = 1 if result == "win" else 0
            losses = 1 if result == "loss" else 0
            draws = 1 if result == "draw" else 0
            win_rate = round((wins / matches) * 100, 2)
            conn.execute(
                """
                INSERT INTO leaderboard (player_name, matches_played, wins, losses, draws, win_rate)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (name, matches, wins, losses, draws, win_rate),
            )
        else:
            matches = row["matches_played"] + 1
            wins = row["wins"] + (1 if result == "win" else 0)
            losses = row["losses"] + (1 if result == "loss" else 0)
            draws = row["draws"] + (1 if result == "draw" else 0)
            win_rate = round((wins / matches) * 100, 2)
            conn.execute(
                """
                UPDATE leaderboard
                SET matches_played = ?, wins = ?, losses = ?, draws = ?, win_rate = ?,
                    updated_at = CURRENT_TIMESTAMP
                WHERE player_name = ?
                """,
                (matches, wins, losses, draws, win_rate, name),
            )


def get_top_leaderboard(limit: int = 20) -> list[dict]:
    with get_db_connection() as conn:
        rows = conn.execute(
            """
            SELECT player_name, matches_played, wins, losses, draws, win_rate
            FROM leaderboard
            ORDER BY wins DESC, win_rate DESC, matches_played DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()
        return [dict(row) for row in rows]