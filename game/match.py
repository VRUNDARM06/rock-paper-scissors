from game.rules import determine_round_winner

TOTAL_SCORING_ROUNDS = 6


class Match:
    def __init__(
        self,
        total_rounds: int = TOTAL_SCORING_ROUNDS,
        player_score: int = 0,
        opponent_score: int = 0,
        completed_rounds: int = 0,
        draws: int = 0,
        player_history: list | None = None,
        is_finished: bool = False,
        winner: str | None = None,
    ):
        self.total_rounds = total_rounds
        self.player_score = player_score
        self.opponent_score = opponent_score
        self.completed_rounds = completed_rounds
        self.draws = draws
        self.player_history = list(player_history) if player_history else []
        self.is_finished = is_finished
        self.winner = winner

    def play_round(self, player_move: str, opponent_move: str) -> dict:
        if self.is_finished:
            raise ValueError("Match is already finished.")

        outcome = determine_round_winner(player_move, opponent_move)
        self.player_history.append(player_move.lower())

        if outcome == "player":
            self.player_score += 1
            self.completed_rounds += 1
        elif outcome == "opponent":
            self.opponent_score += 1
            self.completed_rounds += 1
        else:
            # Draws do not count toward the 6 completed scoring rounds
            self.draws += 1

        if self.completed_rounds >= self.total_rounds:
            self.is_finished = True
            if self.player_score > self.opponent_score:
                self.winner = "player"
            elif self.opponent_score > self.player_score:
                self.winner = "opponent"
            else:
                self.winner = "draw"

        return {
            "player_move": player_move.lower(),
            "opponent_move": opponent_move.lower(),
            "outcome": outcome,
            "match": self.to_dict(),
        }

    def to_dict(self) -> dict:
        return {
            "total_rounds": self.total_rounds,
            "player_score": self.player_score,
            "opponent_score": self.opponent_score,
            "completed_rounds": self.completed_rounds,
            "draws": self.draws,
            "player_history": self.player_history,
            "is_finished": self.is_finished,
            "winner": self.winner,
        }

    @classmethod
    def from_dict(cls, data: dict) -> "Match":
        return cls(
            total_rounds=data.get("total_rounds", TOTAL_SCORING_ROUNDS),
            player_score=data.get("player_score", 0),
            opponent_score=data.get("opponent_score", 0),
            completed_rounds=data.get("completed_rounds", 0),
            draws=data.get("draws", 0),
            player_history=data.get("player_history", []),
            is_finished=data.get("is_finished", False),
            winner=data.get("winner"),
        )