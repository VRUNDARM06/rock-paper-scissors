from flask import Blueprint, render_template

main_bp = Blueprint("main", __name__)


@main_bp.route("/")
def index():
    return render_template("index.html")


@main_bp.route("/single-player")
def single_player():
    return render_template("single_player.html")


@main_bp.route("/local-multiplayer")
def local_multiplayer():
    return render_template("local_multiplayer.html")


@main_bp.route("/online-room")
def online_room():
    return render_template("online_room.html")


@main_bp.route("/profile")
def profile():
    return render_template("profile.html")


@main_bp.route("/match-history")
def match_history():
    return render_template("match_history.html")


@main_bp.route("/leaderboard")
def leaderboard():
    return render_template("leaderboard.html")


@main_bp.route("/result")
def result():
    return render_template("result.html")