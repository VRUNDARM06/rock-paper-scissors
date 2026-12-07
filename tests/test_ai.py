from game.ai import choose_ai_move
from game.rules import VALID_MOVES


def test_ai_returns_valid_move_for_all_difficulties():
    history = ["rock", "paper", "scissors", "rock"]
    for difficulty in ("easy", "medium", "hard", "expert"):
        move = choose_ai_move(history, difficulty=difficulty)
        assert move in VALID_MOVES


def test_ai_handles_empty_history():
    for difficulty in ("easy", "medium", "hard", "expert"):
        assert choose_ai_move([], difficulty=difficulty) in VALID_MOVES


def test_hard_ai_counters_repeated_move_most_of_the_time():
    history = ["rock", "rock", "rock", "rock"]
    choices = [choose_ai_move(history, difficulty="hard") for _ in range(30)]
    # Paper beats Rock; with 15% randomness, Paper should appear well over half the time
    assert choices.count("paper") >= 18


def test_expert_ai_counters_alternating_sequence():
    history = ["rock", "paper", "rock", "paper", "rock", "paper"]
    # Next predicted move after 'paper' is 'rock', so Expert should counter with 'paper'
    choices = [choose_ai_move(history, difficulty="expert") for _ in range(30)]
    assert choices.count("paper") >= 18