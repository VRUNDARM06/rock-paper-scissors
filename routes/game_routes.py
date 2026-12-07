from flask import Blueprint, jsonify, request, session
from game.ai import choose_ai_move
from game.match import Match
from game.rules import is_valid_move

game_bp = Blueprint("game", __name__, url_prefix="/api")


def _get_or_create_sp_match() -> Match:
    saved = session.get("sp_match")
    if saved:
        return Match.from_dict(saved)
    match = Match()
    session["sp_match"] = match.to_dict()
    return match


# --- Single Player Endpoints ---

@game_bp.route("/single-player/state", methods=["GET"])
def sp_get_state():
    match = _get_or_create_sp_match()
    return jsonify({"match": match.to_dict()})


@game_bp.route("/single-player/start", methods=["POST"])
def sp_start_match():
    match = Match()
    session["sp_match"] = match.to_dict()
    return jsonify({"match": match.to_dict()})


@game_bp.route("/single-player/play", methods=["POST"])
def sp_play_round():
    data = request.get_json(silent=True) or {}
    player_move = data.get("move", "")
    difficulty = data.get("difficulty", "hard")

    if not is_valid_move(player_move):
        return jsonify({"error": "Invalid move. Choose rock, paper, or scissors."}), 400

    match = _get_or_create_sp_match()
    if match.is_finished:
        return jsonify({"error": "Match already finished. Start a new match."}), 400

    # AI chooses strictly from past history—never sees the current player move
    ai_move = choose_ai_move(match.player_history, difficulty=difficulty)
    result = match.play_round(player_move, ai_move)
    session["sp_match"] = match.to_dict()

    return jsonify(result)


# --- Local 2-Player Endpoints ---

@game_bp.route("/local/start", methods=["POST"])
def local_start_match():
    data = request.get_json(silent=True) or {}
    p1_name = (data.get("p1_name") or "Player 1").strip()[:24] or "Player 1"
    p2_name = (data.get("p2_name") or "Player 2").strip()[:24] or "Player 2"

    match = Match()
    session["local_match"] = match.to_dict()
    session["local_players"] = {"p1": p1_name, "p2": p2_name}
    session["local_p1_move"] = None

    return jsonify({
        "match": match.to_dict(),
        "players": session["local_players"],
    })


@game_bp.route("/local/p1-move", methods=["POST"])
def local_p1_move():
    saved = session.get("local_match")
    if not saved:
        return jsonify({"error": "No active local match. Please start a match."}), 400

    match = Match.from_dict(saved)
    if match.is_finished:
        return jsonify({"error": "Match already finished."}), 400

    data = request.get_json(silent=True) or {}
    move = data.get("move", "")
    if not is_valid_move(move):
        return jsonify({"error": "Invalid move."}), 400

    # Store Player 1's move privately in the session without echoing it back
    session["local_p1_move"] = move.lower()
    return jsonify({"locked": True})


@game_bp.route("/local/p2-move", methods=["POST"])
def local_p2_move():
    saved = session.get("local_match")
    p1_move = session.get("local_p1_move")
    if not saved or not p1_move:
        return jsonify({"error": "Player 1 must lock in a move first."}), 400

    match = Match.from_dict(saved)
    if match.is_finished:
        return jsonify({"error": "Match already finished."}), 400

    data = request.get_json(silent=True) or {}
    p2_move = data.get("move", "")
    if not is_valid_move(p2_move):
        return jsonify({"error": "Invalid move."}), 400

    result = match.play_round(p1_move, p2_move)
    session["local_match"] = match.to_dict()
    session["local_p1_move"] = None

    return jsonify({
        "p1_move": result["player_move"],
        "p2_move": result["opponent_move"],
        "outcome": result["outcome"],
        "match": result["match"],
        "players": session.get("local_players", {"p1": "Player 1", "p2": "Player 2"}),
    })