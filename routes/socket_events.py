from flask import request
from flask_socketio import emit, join_room, leave_room
from game.rules import determine_round_winner, is_valid_move
from game.room_code import normalize_room_code
from services.db_service import get_db_connection
from services.leaderboard_service import record_leaderboard_result

# In-memory live room tracking:
# room_code -> {
#     "sids": {"host": sid_or_None, "guest": sid_or_None},
#     "moves": {"host": move_or_None, "guest": move_or_None},
#     "rematch_votes": set(),
# }
LIVE_ROOMS: dict[str, dict] = {}
SID_TO_PLAYER: dict[str, tuple[str, str]] = {}  # sid -> (room_code, role)


def _get_live_state(code: str) -> dict:
    if code not in LIVE_ROOMS:
        LIVE_ROOMS[code] = {
            "sids": {"host": None, "guest": None},
            "moves": {"host": None, "guest": None},
            "rematch_votes": set(),
        }
    return LIVE_ROOMS[code]


def _fetch_room(code: str) -> dict | None:
    with get_db_connection() as conn:
        row = conn.execute(
            "SELECT * FROM rooms WHERE room_code = ?", (code,)
        ).fetchone()
        return dict(row) if row else None


def _presence_payload(live: dict) -> dict:
    return {
        "host_online": live["sids"]["host"] is not None,
        "guest_online": live["sids"]["guest"] is not None,
        "host_locked": live["moves"]["host"] is not None,
        "guest_locked": live["moves"]["guest"] is not None,
    }


def register_socket_events(socketio) -> None:
    @socketio.on("join_room_channel")
    def handle_join_channel(data):
        code = normalize_room_code((data or {}).get("room_code", ""))
        role = (data or {}).get("role", "")

        if role not in ("host", "guest"):
            emit("room_error", {"error": "Invalid player role."})
            return

        room = _fetch_room(code)
        if not room:
            emit("room_error", {"error": f"Room '{code}' not found."})
            return

        live = _get_live_state(code)
        join_room(code)
        live["sids"][role] = request.sid
        SID_TO_PLAYER[request.sid] = (code, role)

        payload = {
            "room": room,
            "presence": _presence_payload(live),
            "joined_role": role,
        }
        emit("player_joined", payload, to=code)

    @socketio.on("submit_move")
    def handle_submit_move(data):
        code = normalize_room_code((data or {}).get("room_code", ""))
        role = (data or {}).get("role", "")
        move = ((data or {}).get("move") or "").lower()

        if role not in ("host", "guest") or not is_valid_move(move):
            emit("room_error", {"error": "Invalid move or player role."})
            return

        room = _fetch_room(code)
        if not room or room["status"] != "playing":
            emit("room_error", {"error": "Match is not currently active."})
            return

        live = _get_live_state(code)
        if live["moves"][role] is not None:
            return  # Already locked for this round

        # Anti-cheat: store move privately on server and broadcast ONLY that it is locked
        live["moves"][role] = move
        emit(
            "move_locked",
            {
                "role": role,
                "presence": _presence_payload(live),
            },
            to=code,
        )

        # Wait until both players have locked in
        host_move = live["moves"]["host"]
        guest_move = live["moves"]["guest"]
        if not host_move or not guest_move:
            return

        # Both locked -> evaluate round
        raw_outcome = determine_round_winner(host_move, guest_move)
        outcome = (
            "host"
            if raw_outcome == "player"
            else "guest"
            if raw_outcome == "opponent"
            else "draw"
        )

        host_score = room["host_score"]
        guest_score = room["guest_score"]
        completed_rounds = room["completed_rounds"]
        draws = room["draws"]

        if outcome == "host":
            host_score += 1
            completed_rounds += 1
        elif outcome == "guest":
            guest_score += 1
            completed_rounds += 1
        else:
            draws += 1

        turn_number = completed_rounds + draws
        is_finished = completed_rounds >= room["total_rounds"]
        status = "finished" if is_finished else "playing"
        winner = None
        if is_finished:
            if host_score > guest_score:
                winner = "host"
            elif guest_score > host_score:
                winner = "guest"
            else:
                winner = "draw"

        with get_db_connection() as conn:
            conn.execute(
                """
                UPDATE rooms
                SET host_score = ?, guest_score = ?, completed_rounds = ?, draws = ?,
                    status = ?, winner = ?, updated_at = CURRENT_TIMESTAMP
                WHERE room_code = ?
                """,
                (host_score, guest_score, completed_rounds, draws, status, winner, code),
            )
            conn.execute(
                """
                INSERT INTO room_rounds (room_id, round_number, host_move, guest_move, outcome)
                VALUES (?, ?, ?, ?, ?)
                """,
                (room["id"], turn_number, host_move, guest_move, outcome),
            )

            if is_finished:
                winner_name = (
                    room["host_name"]
                    if winner == "host"
                    else room["guest_name"]
                    if winner == "guest"
                    else "Draw"
                )
                conn.execute(
                    """
                    INSERT INTO match_history
                    (room_code, mode, player1_name, player2_name, player1_score, player2_score, winner_name)
                    VALUES (?, 'online', ?, ?, ?, ?, ?)
                    """,
                    (
                        code,
                        room["host_name"],
                        room["guest_name"] or "Guest",
                        host_score,
                        guest_score,
                        winner_name,
                    ),
                )

        if is_finished:
            host_res = "win" if winner == "host" else "loss" if winner == "guest" else "draw"
            guest_res = "win" if winner == "guest" else "loss" if winner == "host" else "draw"
            record_leaderboard_result(room["host_name"], host_res)
            record_leaderboard_result(room["guest_name"] or "", guest_res)

        # Clear locked moves for the next round
        live["moves"] = {"host": None, "guest": None}
        updated_room = _fetch_room(code)

        emit(
            "round_result",
            {
                "host_move": host_move,
                "guest_move": guest_move,
                "outcome": outcome,
                "room": updated_room,
                "presence": _presence_payload(live),
            },
            to=code,
        )

        if is_finished:
            emit(
                "match_finished",
                {
                    "room": updated_room,
                    "winner": winner,
                },
                to=code,
            )

    @socketio.on("rematch_request")
    def handle_rematch_request(data):
        code = normalize_room_code((data or {}).get("room_code", ""))
        role = (data or {}).get("role", "")
        if role not in ("host", "guest"):
            return

        room = _fetch_room(code)
        if not room or room["status"] != "finished":
            return

        live = _get_live_state(code)
        live["rematch_votes"].add(role)

        if len(live["rematch_votes"]) < 2:
            requester = room["host_name"] if role == "host" else room["guest_name"]
            emit(
                "rematch_request",
                {"by_role": role, "by_name": requester},
                to=code,
            )
            return

        # Both players accepted -> reset match in SQLite
        with get_db_connection() as conn:
            conn.execute("DELETE FROM room_rounds WHERE room_id = ?", (room["id"],))
            conn.execute(
                """
                UPDATE rooms
                SET host_score = 0, guest_score = 0, completed_rounds = 0, draws = 0,
                    status = 'playing', winner = NULL, updated_at = CURRENT_TIMESTAMP
                WHERE room_code = ?
                """,
                (code,),
            )

        live["moves"] = {"host": None, "guest": None}
        live["rematch_votes"].clear()
        fresh_room = _fetch_room(code)

        emit(
            "rematch_accepted",
            {
                "room": fresh_room,
                "presence": _presence_payload(live),
            },
            to=code,
        )

    @socketio.on("leave_room_channel")
    def handle_leave_channel(data):
        _handle_player_exit(request.sid)

    @socketio.on("disconnect")
    def handle_disconnect():
        _handle_player_exit(request.sid)

    def _handle_player_exit(sid: str) -> None:
        info = SID_TO_PLAYER.pop(sid, None)
        if not info:
            return
        code, role = info
        live = LIVE_ROOMS.get(code)
        if not live:
            return

        if live["sids"].get(role) == sid:
            live["sids"][role] = None
            live["rematch_votes"].discard(role)

        leave_room(code)
        emit(
            "player_left",
            {
                "role": role,
                "presence": _presence_payload(live),
            },
            to=code,
        )