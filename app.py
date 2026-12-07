from flask import Flask
from config import Config
from routes.main_routes import main_bp
from routes.game_routes import game_bp
from routes.room_routes import room_bp
from services.db_service import init_db


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    init_db()

    app.register_blueprint(main_bp)
    app.register_blueprint(game_bp)
    app.register_blueprint(room_bp)

    return app


app = create_app()

if __name__ == "__main__":
    app.run(debug=True)