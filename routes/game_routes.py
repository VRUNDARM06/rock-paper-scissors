from flask import Blueprint, jsonify, request, session
from game.ai import choose_ai_move
from game.match import Match
from game.rules import is_valid_move

game_bp = Blueprint("game", __name__, url_prefix="/api/single-player")


def _get_or_create_match() -> Match:
    saved = session.get("sp_match")
    if saved:
        return Match.from_dict(saved)
    match = Match()
    session["sp_match"] = match.to_dict()
    return match


@game_bp.route("/state", methods=["GET"])
def get_state():
    match = _get_or_create_match()
    return jsonify({"match": match.to_dict()})


@game_bp.route("/start", methods=["POST"])
def start_match():
    match = Match()
    session["sp_match"] = match.to_dict()
    return jsonify({"match": match.to_dict()})


@game_bp.route("/play", methods=["POST"])
def play_round():
    data = request.get_json(silent=True) or {}
    player_move = data.get("move", "")
    difficulty = data.get("difficulty", "hard")

    if not is_valid_move(player_move):
        return jsonify({"error": "Invalid move. Choose rock, paper, or scissors."}), 400

    match = _get_or_create_match()
    if match.is_finished:
        return jsonify({"error": "Match already finished. Start a new match."}), 400

    # AI chooses strictly from past history—never sees the current player move
    ai_move = choose_ai_move(match.player_history, difficulty=difficulty)
    result = match.play_round(player_move, ai_move)
    session["sp_match"] = match.to_dict()

    return jsonify(result)