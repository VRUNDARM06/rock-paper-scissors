import pytest
from app import create_app, socketio
from game.room_code import ROOM_CODE_ALPHABET, generate_room_code, is_valid_room_code


@pytest.fixture
def test_app(tmp_path, monkeypatch):
    db_file = tmp_path / "test_rps.db"
    monkeypatch.setenv("DATABASE_PATH", str(db_file))
    app = create_app()
    app.config["TESTING"] = True
    return app


def test_room_code_generation():
    for _ in range(25):
        code = generate_room_code()
        assert len(code) == 6
        assert is_valid_room_code(code) is True
        assert all(ch in ROOM_CODE_ALPHABET for ch in code)
        # Ensure ambiguous characters are excluded
        for forbidden in ("0", "O", "1", "I", "L"):
            assert forbidden not in code


def test_create_and_join_room_api(test_app):
    client = test_app.test_client()

    create_res = client.post("/api/rooms/create", json={"host_name": "Alice"})
    assert create_res.status_code == 201
    room = create_res.get_json()["room"]
    code = room["room_code"]
    assert room["status"] == "waiting"

    join_res = client.post(
        "/api/rooms/join", json={"room_code": code.lower(), "guest_name": "Bob"}
    )
    assert join_res.status_code == 200
    joined = join_res.get_json()["room"]
    assert joined["guest_name"] == "Bob"
    assert joined["status"] == "playing"

    # Second guest should be blocked from joining a full room
    full_res = client.post(
        "/api/rooms/join", json={"room_code": code, "guest_name": "Charlie"}
    )
    assert full_res.status_code == 409


def test_realtime_multiplayer_round_and_anti_cheat(test_app):
    http_client = test_app.test_client()
    code = http_client.post("/api/rooms/create", json={"host_name": "Alice"}).get_json()[
        "room"
    ]["room_code"]
    http_client.post("/api/rooms/join", json={"room_code": code, "guest_name": "Bob"})

    host_ws = socketio.test_client(test_app)
    guest_ws = socketio.test_client(test_app)

    host_ws.emit("join_room_channel", {"room_code": code, "role": "host"})
    guest_ws.emit("join_room_channel", {"room_code": code, "role": "guest"})

    # Clear initial join messages
    host_ws.get_received()
    guest_ws.get_received()

    # Host submits move -> Guest should see move_locked WITHOUT seeing 'rock'
    host_ws.emit("submit_move", {"room_code": code, "role": "host", "move": "rock"})
    guest_events = guest_ws.get_received()
    locked_event = next(e for e in guest_events if e["name"] == "move_locked")
    assert "move" not in locked_event["args"][0]
    assert locked_event["args"][0]["role"] == "host"

    # Guest submits move -> Both receive round_result with revealed moves and updated score
    guest_ws.emit(
        "submit_move", {"room_code": code, "role": "guest", "move": "scissors"}
    )
    host_events = host_ws.get_received()
    result_event = next(e for e in host_events if e["name"] == "round_result")
    payload = result_event["args"][0]
    assert payload["outcome"] == "host"
    assert payload["room"]["host_score"] == 1
    assert payload["room"]["completed_rounds"] == 1

    host_ws.disconnect()
    guest_ws.disconnect()