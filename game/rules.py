VALID_MOVES = ("rock", "paper", "scissors")

WINNING_PAIRS = {
    "rock": "scissors",
    "scissors": "paper",
    "paper": "rock",
}


def is_valid_move(move: str) -> bool:
    return isinstance(move, str) and move.lower() in VALID_MOVES


def determine_round_winner(player_move: str, opponent_move: str) -> str:
    """Return 'player', 'opponent', or 'draw'."""
    p = player_move.lower()
    o = opponent_move.lower()

    if p not in VALID_MOVES or o not in VALID_MOVES:
        raise ValueError("Move must be 'rock', 'paper', or 'scissors'.")

    if p == o:
        return "draw"
    if WINNING_PAIRS[p] == o:
        return "player"
    return "opponent"