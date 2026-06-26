"""
Flask application entry point.
Run with: python app.py
"""
import os
from flask import Flask, send_from_directory
from flask_cors import CORS

import config
from routes import api

FRONTEND_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "frontend")


def create_app() -> Flask:
    app = Flask(__name__)

    # Maximum upload size enforced by Flask/Werkzeug
    app.config["MAX_CONTENT_LENGTH"] = config.MAX_FILE_SIZE_BYTES

    # Allow requests from any origin (frontend served separately during dev)
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    # Ensure uploads directory exists
    os.makedirs(config.UPLOAD_FOLDER, exist_ok=True)

    # Register routes blueprint
    app.register_blueprint(api)

    # ── Serve frontend static files ────────────────────────────────────────
    @app.route("/")
    def index():
        return send_from_directory(FRONTEND_DIR, "index.html")

    @app.route("/css/<path:filename>")
    def css_files(filename):
        return send_from_directory(os.path.join(FRONTEND_DIR, "css"), filename)

    @app.route("/js/<path:filename>")
    def js_files(filename):
        return send_from_directory(os.path.join(FRONTEND_DIR, "js"), filename)

    @app.route("/assets/<path:filename>")
    def asset_files(filename):
        return send_from_directory(os.path.join(FRONTEND_DIR, "assets"), filename)

    # ── Error handlers ─────────────────────────────────────────────────────
    @app.errorhandler(413)
    def too_large(e):
        from flask import jsonify
        return jsonify({"error": "File exceeds the 20 MB size limit."}), 413

    @app.errorhandler(500)
    def server_error(e):
        from flask import jsonify
        return jsonify({"error": "An internal server error occurred."}), 500

    return app


if __name__ == "__main__":
    application = create_app()
    print(f"[OK] AI PDF Summarizer API running on http://localhost:{config.FLASK_PORT}")
    application.run(
        host="0.0.0.0",
        port=config.FLASK_PORT,
        debug=config.DEBUG,
    )
