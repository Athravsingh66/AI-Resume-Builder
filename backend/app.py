
import os
from flask import Flask, jsonify, send_from_directory

from routes.test_route import test_bp
from routes.resume_routes import resume_bp


# Frontend folder path
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRONTEND_FOLDER = os.path.join(BASE_DIR, "frontend")


# Initialize Flask
app = Flask(
    __name__,
    static_folder=FRONTEND_FOLDER,
    static_url_path=""
)


# Register blueprints
app.register_blueprint(test_bp)
app.register_blueprint(resume_bp)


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
