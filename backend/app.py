
import os
from flask import Flask, jsonify, send_from_directory
from dotenv import load_dotenv

from routes.test_route import test_bp
from routes.resume_routes import resume_bp
from routes.auth_routes import auth_bp
from routes.ai_routes import ai_bp

from database import get_db_connection


# =============================================
# LOAD ENVIRONMENT VARIABLES
# =============================================

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))

load_dotenv(os.path.join(BACKEND_DIR, ".env"))


# =============================================
# FRONTEND FOLDER PATH
# =============================================

FRONTEND_FOLDER = os.path.join(BASE_DIR, "Frontend")


# =============================================
# INITIALIZE FLASK
# =============================================

app = Flask(
    __name__,
    static_folder=FRONTEND_FOLDER,
    static_url_path=""
)


# =============================================
# CONFIGURE FLASK SESSION
# =============================================

app.secret_key = os.getenv("SECRET_KEY")

if not app.secret_key:
    raise ValueError("SECRET_KEY is missing from environment variables")

app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"


# =============================================
# REGISTER BLUEPRINTS
# =============================================

app.register_blueprint(test_bp)
app.register_blueprint(resume_bp)
app.register_blueprint(auth_bp)
app.register_blueprint(ai_bp)


# =============================================
# HOME ROUTE - SERVE HTML
# =============================================

@app.route("/", methods=["GET"])
def home():
    return send_from_directory(FRONTEND_FOLDER, "index.html")


# =============================================
# HEALTH CHECK API - BACKEND + DATABASE
# =============================================

@app.route("/api/health", methods=["GET"])
def health():

    connection = None
    cursor = None

    try:
        # Connect to MySQL
        connection = get_db_connection()

        cursor = connection.cursor()

        # Check database name
        cursor.execute("SELECT DATABASE()")

        database_name = cursor.fetchone()

        return jsonify({
            "status": "success",
            "message": "Backend and database connected successfully",
            "database": database_name[0]
        })

    except Exception as e:

        return jsonify({
            "status": "error",
            "message": "Database connection failed",
            "error": str(e)
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()


# =============================================
# START SERVER
# =============================================

if __name__ == "__main__":
    app.run(debug=True)
