
import os
from flask import Flask, jsonify, send_from_directory
from dotenv import load_dotenv

from routes.test_route import test_bp
from routes.resume_routes import resume_bp
from routes.auth_routes import auth_bp
from routes.ai_routes import ai_bp

# Load environment variables
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))

load_dotenv(os.path.join(BACKEND_DIR, ".env"))


# Frontend folder path
FRONTEND_FOLDER = os.path.join(BASE_DIR, "Frontend")


# Initialize Flask
app = Flask(
    __name__,
    static_folder=FRONTEND_FOLDER,
    static_url_path=""
)


# Configure Flask session
app.secret_key = os.getenv("SECRET_KEY")

if not app.secret_key:
    raise ValueError("SECRET_KEY is missing from .env file")

app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"


# Register blueprints
app.register_blueprint(test_bp)
app.register_blueprint(resume_bp)
app.register_blueprint(auth_bp)
app.register_blueprint(ai_bp)

# Home route - serve HTML
@app.route("/", methods=["GET"])
def home():
    return send_from_directory(FRONTEND_FOLDER, "index.html")


# Health check API
@app.route("/api/health", methods=["GET"])
def health():

    return jsonify({
        "status": "success",
        "message": "Backend is running successfully"
    })


# Start server
if __name__ == "__main__":
    app.run(debug=True)
