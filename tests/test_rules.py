import pytest
from game.rules import determine_round_winner, is_valid_move


def test_valid_moves():
    assert is_valid_move("rock") is True
    assert is_valid_move("PAPER") is True
    assert is_valid_move("Scissors") is True
    assert is_valid_move("lizard") is False
    assert is_valid_move("") is False
    assert is_valid_move(None) is False


def test_winning_combinations():
    assert determine_round_winner("rock", "scissors") == "player"
    assert determine_round_winner("scissors", "paper") == "player"
    assert determine_round_winner("paper", "rock") == "player"


def test_losing_combinations():
    assert determine_round_winner("scissors", "rock") == "opponent"
    assert determine_round_winner("paper", "scissors") == "opponent"
    assert determine_round_winner("rock", "paper") == "opponent"


def test_draws():
    assert determine_round_winner("rock", "rock") == "draw"
    assert determine_round_winner("paper", "paper") == "draw"
    assert determine_round_winner("scissors", "scissors") == "draw"


def test_invalid_move_raises():
    with pytest.raises(ValueError):
        determine_round_winner("rock", "invalid")