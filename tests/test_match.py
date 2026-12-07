import pytest
from game.match import Match


def test_draws_do_not_count_toward_six_rounds():
    match = Match()
    match.play_round("rock", "rock")
    match.play_round("paper", "paper")

    assert match.draws == 2
    assert match.completed_rounds == 0
    assert match.is_finished is False


def test_match_finishes_after_exactly_six_scoring_rounds():
    match = Match()
    # 4 player wins + 2 opponent wins = 6 completed rounds
    for _ in range(4):
        match.play_round("rock", "scissors")
    for _ in range(2):
        match.play_round("rock", "paper")

    assert match.completed_rounds == 6
    assert match.player_score == 4
    assert match.opponent_score == 2
    assert match.is_finished is True
    assert match.winner == "player"


def test_match_tie_after_six_rounds():
    match = Match()
    for _ in range(3):
        match.play_round("rock", "scissors")
    for _ in range(3):
        match.play_round("rock", "paper")

    assert match.completed_rounds == 6
    assert match.is_finished is True
    assert match.winner == "draw"


def test_cannot_play_after_match_finished():
    match = Match()
    for _ in range(6):
        match.play_round("paper", "rock")

    with pytest.raises(ValueError):
        match.play_round("rock", "scissors")