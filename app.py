from flask import Flask
from flask_socketio import SocketIO
from config import Config
from routes.main_routes import main_bp
from routes.game_routes import game_bp
from routes.room_routes import room_bp
from routes.socket_events import register_socket_events
from services.db_service import init_db

socketio = SocketIO(cors_allowed_origins="*", async_mode="threading")


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    init_db()

    app.register_blueprint(main_bp)
    app.register_blueprint(game_bp)
    app.register_blueprint(room_bp)

    socketio.init_app(app)
    register_socket_events(socketio)

    return app


app = create_app()

if __name__ == "__main__":
    socketio.run(app, debug=True, allow_unsafe_werkzeug=True)