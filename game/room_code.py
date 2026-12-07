import secrets

# Excludes ambiguous characters: 0, O, 1, I, L
ROOM_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
ROOM_CODE_LENGTH = 6


def generate_room_code(length: int = ROOM_CODE_LENGTH) -> str:
    """Generate an unambiguous 6-character room code."""
    return "".join(secrets.choice(ROOM_CODE_ALPHABET) for _ in range(length))


def normalize_room_code(code: str) -> str:
    """Clean and uppercase user-entered room codes."""
    return (code or "").strip().upper()


def is_valid_room_code(code: str) -> bool:
    cleaned = normalize_room_code(code)
    return len(cleaned) == ROOM_CODE_LENGTH and all(
        ch in ROOM_CODE_ALPHABET for ch in cleaned
    )