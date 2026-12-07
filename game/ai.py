import random
from game.rules import VALID_MOVES


def choose_ai_move(player_history: list[str], difficulty: str = "hard") -> str:
    """Starter AI for Phase 3. Upgraded to adaptive AI in Phase 4."""
    return random.choice(VALID_MOVES)