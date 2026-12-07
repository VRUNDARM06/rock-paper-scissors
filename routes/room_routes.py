from flask import Blueprint, jsonify, request
from game.room_code import generate_room_code, is_valid_room_code, normalize_room_code
from services.db_service import get_db_connection
from services.leaderboard_service import get_top_leaderboard

room_bp = Blueprint("rooms", __name__, url_prefix="/api")


def _generate_unique_code(conn) -> str:
    for _ in range(10):
        code = generate_room_code()
        exists = conn.execute(
            "SELECT 1 FROM rooms WHERE room_code = ?", (code,)
        ).fetchone()
        if not exists:
            return code
    raise RuntimeError("Failed to generate a unique room code.")


@room_bp.route("/rooms/create", methods=["POST"])
def create_room():
    data = request.get_json(silent=True) or {}
    host_name = (data.get("host_name") or "Host").strip()[:24] or "Host"

    with get_db_connection() as conn:
        code = _generate_unique_code(conn)
        conn.execute(
            "INSERT INTO rooms (room_code, host_name, status) VALUES (?, ?, 'waiting')",
            (code, host_name),
        )
        room = conn.execute(
            "SELECT * FROM rooms WHERE room_code = ?", (code,)
        ).fetchone()

    return jsonify({"room": dict(room)}), 201


@room_bp.route("/rooms/join", methods=["POST"])
def join_room():
    data = request.get_json(silent=True) or {}
    code = normalize_room_code(data.get("room_code", ""))
    guest_name = (data.get("guest_name") or "Guest").strip()[:24] or "Guest"

    if not is_valid_room_code(code):
        return jsonify({"error": "Enter a valid 6-character room code."}), 400

    with get_db_connection() as conn:
        room = conn.execute(
            "SELECT * FROM rooms WHERE room_code = ?", (code,)
        ).fetchone()

        if not room:
            return jsonify({"error": f"Room '{code}' was not found."}), 404

        if room["status"] != "waiting" or room["guest_name"]:
            return jsonify({"error": f"Room '{code}' is already full or finished."}), 409

        conn.execute(
            """
            UPDATE rooms
            SET guest_name = ?, status = 'playing', updated_at = CURRENT_TIMESTAMP
            WHERE room_code = ?
            """,
            (guest_name, code),
        )
        updated = conn.execute(
            "SELECT * FROM rooms WHERE room_code = ?", (code,)
        ).fetchone()

    return jsonify({"room": dict(updated)}), 200


@room_bp.route("/rooms/<room_code>", methods=["GET"])
def get_room(room_code: str):
    code = normalize_room_code(room_code)
    with get_db_connection() as conn:
        room = conn.execute(
            "SELECT * FROM rooms WHERE room_code = ?", (code,)
        ).fetchone()

    if not room:
        return jsonify({"error": "Room not found."}), 404

    return jsonify({"room": dict(room)}), 200


@room_bp.route("/leaderboard", methods=["GET"])
def api_leaderboard():
    return jsonify({"leaderboard": get_top_leaderboard()}), 200