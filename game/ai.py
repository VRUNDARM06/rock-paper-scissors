import random
from collections import Counter, defaultdict
from game.rules import VALID_MOVES

COUNTER_MOVES = {
    "rock": "paper",
    "paper": "scissors",
    "scissors": "rock",
}

FORWARD_CYCLE = {
    "rock": "paper",
    "paper": "scissors",
    "scissors": "rock",
}

REVERSE_CYCLE = {
    "rock": "scissors",
    "scissors": "paper",
    "paper": "rock",
}


def counter_move(move: str) -> str:
    """Return the move that beats the given move."""
    return COUNTER_MOVES[move]


def _pick_best(scores: dict[str, float]) -> str | None:
    """Return the highest-scoring move, breaking ties randomly."""
    if not scores:
        return None
    max_score = max(scores.values())
    if max_score <= 0:
        return None
    top_moves = [move for move, score in scores.items() if score == max_score]
    return random.choice(top_moves)


def _predict_most_frequent(history: list[str]) -> str | None:
    if not history:
        return None
    counts = Counter(history)
    return _pick_best(dict(counts))


def _predict_repetition(history: list[str]) -> str | None:
    """If the player repeated their last move, predict they may repeat again."""
    if len(history) >= 2 and history[-1] == history[-2]:
        return history[-1]
    return None


def _predict_markov(history: list[str], order: int = 1) -> str | None:
    """Predict the next move using an N-th order Markov transition table."""
    if len(history) <= order:
        return None

    transitions: dict[tuple[str, ...], Counter] = defaultdict(Counter)
    for i in range(len(history) - order):
        state = tuple(history[i : i + order])
        next_move = history[i + order]
        transitions[state][next_move] += 1

    current_state = tuple(history[-order:])
    next_counts = transitions.get(current_state)
    if not next_counts:
        return None
    return _pick_best(dict(next_counts))


def _predict_cycle(history: list[str]) -> str | None:
    """Detect simple Rock -> Paper -> Scissors (or reverse) cycling."""
    if len(history) < 2:
        return None
    prev_move, last_move = history[-2], history[-1]
    if FORWARD_CYCLE[prev_move] == last_move:
        return FORWARD_CYCLE[last_move]
    if REVERSE_CYCLE[prev_move] == last_move:
        return REVERSE_CYCLE[last_move]
    return None


def _predict_recency_weighted(history: list[str]) -> str | None:
    """Weight recent player choices more heavily than older ones."""
    if not history:
        return None
    scores = {move: 0.0 for move in VALID_MOVES}
    for idx, move in enumerate(history, start=1):
        scores[move] += idx
    return _pick_best(scores)


def _choose_easy(history: list[str]) -> str:
    if history and random.random() < 0.15:
        predicted = _predict_most_frequent(history)
        if predicted:
            return counter_move(predicted)
    return random.choice(VALID_MOVES)


def _choose_medium(history: list[str]) -> str:
    if len(history) >= 2 and random.random() < 0.70:
        predicted = _predict_most_frequent(history)
        if predicted:
            return counter_move(predicted)
    return random.choice(VALID_MOVES)


def _choose_hard(history: list[str]) -> str:
    # Limited randomness keeps the AI tough without being 100% predictable
    if not history or random.random() < 0.15:
        return random.choice(VALID_MOVES)

    # 1. Sequence detection (2-move pattern)
    predicted = _predict_markov(history, order=2)

    # 2. Repetition detection (e.g., Rock -> Rock)
    if not predicted:
        predicted = _predict_repetition(history)

    # 3. 1-step transition or recent frequency fallback
    if not predicted:
        predicted = _predict_markov(history, order=1) or _predict_recency_weighted(history[-6:])

    if predicted:
        return counter_move(predicted)
    return random.choice(VALID_MOVES)


def _choose_expert(history: list[str]) -> str:
    # Small anti-exploit randomness
    if not history or random.random() < 0.10:
        return random.choice(VALID_MOVES)

    votes = {move: 0.0 for move in VALID_MOVES}

    markov_2 = _predict_markov(history, order=2)
    if markov_2:
        votes[markov_2] += 3.0

    markov_1 = _predict_markov(history, order=1)
    if markov_1:
        votes[markov_1] += 2.0

    repeated = _predict_repetition(history)
    if repeated:
        votes[repeated] += 1.8

    cycled = _predict_cycle(history)
    if cycled:
        votes[cycled] += 1.2

    weighted = _predict_recency_weighted(history[-8:])
    if weighted:
        votes[weighted] += 1.0

    predicted = _pick_best(votes)
    if predicted:
        return counter_move(predicted)
    return random.choice(VALID_MOVES)


def choose_ai_move(player_history: list[str], difficulty: str = "hard") -> str:
    """
    Choose an AI move using only the player's previous moves.
    Supported difficulties: 'easy', 'medium', 'hard' (default), 'expert'.
    """
    clean_history = [m.lower() for m in player_history if isinstance(m, str) and m.lower() in VALID_MOVES]
    level = (difficulty or "hard").lower()

    if level == "easy":
        return _choose_easy(clean_history)
    if level == "medium":
        return _choose_medium(clean_history)
    if level == "expert":
        return _choose_expert(clean_history)
    return _choose_hard(clean_history)