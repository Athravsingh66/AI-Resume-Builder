
import secrets
from datetime import datetime, timedelta

from flask import Blueprint, request, jsonify, session
from werkzeug.security import generate_password_hash, check_password_hash
from mysql.connector import IntegrityError

from database import get_db_connection
from utils.email_utils import send_otp_email


auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


# =========================================
# REGISTER - SEND OTP
# =========================================

@auth_bp.route("/register", methods=["POST"])
def register():

    data = request.get_json(silent=True) or {}

    full_name = data.get("full_name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not full_name or not email or not password:
        return jsonify({
            "status": "error",
            "message": "All fields are required"
        }), 400

    if len(password) < 8:
        return jsonify({
            "status": "error",
            "message": "Password must contain at least 8 characters"
        }), 400

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            "SELECT id FROM users WHERE email = %s",
            (email,)
        )

        if cursor.fetchone():
            return jsonify({
                "status": "error",
                "message": "Email already registered. Please login."
            }), 409

        cursor.execute(
            "SELECT created_at FROM email_otps WHERE email = %s",
            (email,)
        )

        existing_otp = cursor.fetchone()

        if existing_otp:
            created_at = existing_otp["created_at"]

            if created_at:
                resend_time = created_at + timedelta(minutes=5)

                if datetime.now() < resend_time:
                    remaining = int(
                        (resend_time - datetime.now()).total_seconds()
                    )

                    return jsonify({
                        "status": "error",
                        "message": "Please wait 5 minutes before requesting another OTP.",
                        "retry_after": remaining
                    }), 429

        otp = str(secrets.randbelow(900000) + 100000)

        otp_hash = generate_password_hash(otp)
        password_hash = generate_password_hash(password)

        expires_at = datetime.now() + timedelta(minutes=5)

        if not send_otp_email(email, otp):
            return jsonify({
                "status": "error",
                "message": "Unable to send OTP. Please try again."
            }), 500

        cursor.execute("""
            INSERT INTO email_otps
            (email, otp_hash, expires_at, attempts, full_name, password_hash)
            VALUES (%s, %s, %s, 0, %s, %s)

            ON DUPLICATE KEY UPDATE
                otp_hash = VALUES(otp_hash),
                expires_at = VALUES(expires_at),
                attempts = 0,
                full_name = VALUES(full_name),
                password_hash = VALUES(password_hash),
                created_at = CURRENT_TIMESTAMP
        """, (
            email,
            otp_hash,
            expires_at,
            full_name,
            password_hash
        ))

        connection.commit()

        return jsonify({
            "status": "success",
            "message": "OTP sent successfully. Please verify your email."
        }), 200

    except Exception as e:

        if connection:
            connection.rollback()

        print("Registration error:", str(e))

        return jsonify({
            "status": "error",
            "message": "Registration failed. Please try again."
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()


# =========================================
# VERIFY OTP - COMPLETE REGISTRATION
# =========================================

@auth_bp.route("/verify-otp", methods=["POST"])
def verify_otp():

    data = request.get_json(silent=True) or {}

    email = data.get("email", "").strip().lower()
    otp = data.get("otp", "").strip()

    if not email or not otp:
        return jsonify({
            "status": "error",
            "message": "Email and OTP are required"
        }), 400

    if not otp.isdigit() or len(otp) != 6:
        return jsonify({
            "status": "error",
            "message": "Please enter a valid six-digit OTP"
        }), 400

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        connection.start_transaction()

        cursor.execute("""
            SELECT *
            FROM email_otps
            WHERE email = %s
            FOR UPDATE
        """, (email,))

        pending = cursor.fetchone()

        if not pending:
            connection.rollback()

            return jsonify({
                "status": "error",
                "message": "No pending verification found. Please register again."
            }), 404

        if pending["attempts"] >= 5:

            cursor.execute(
                "DELETE FROM email_otps WHERE email = %s",
                (email,)
            )

            connection.commit()

            return jsonify({
                "status": "error",
                "message": "Too many incorrect attempts. Please register again."
            }), 429

        if datetime.now() > pending["expires_at"]:

            cursor.execute(
                "DELETE FROM email_otps WHERE email = %s",
                (email,)
            )

            connection.commit()

            return jsonify({
                "status": "error",
                "message": "OTP expired. Please register again."
            }), 400

        if not check_password_hash(pending["otp_hash"], otp):

            cursor.execute("""
                UPDATE email_otps
                SET attempts = attempts + 1
                WHERE email = %s
            """, (email,))

            connection.commit()

            return jsonify({
                "status": "error",
                "message": "Incorrect OTP. Please try again."
            }), 400

        cursor.execute(
            "SELECT id FROM users WHERE email = %s",
            (email,)
        )

        if cursor.fetchone():

            cursor.execute(
                "DELETE FROM email_otps WHERE email = %s",
                (email,)
            )

            connection.commit()

            return jsonify({
                "status": "error",
                "message": "This email is already registered. Please login."
            }), 409

        cursor.execute("""
            INSERT INTO users
            (full_name, email, password, is_verified)
            VALUES (%s, %s, %s, 1)
        """, (
            pending["full_name"],
            email,
            pending["password_hash"]
        ))

        cursor.execute(
            "DELETE FROM email_otps WHERE email = %s",
            (email,)
        )

        connection.commit()

        return jsonify({
            "status": "success",
            "message": "Email verified! Registration completed successfully."
        }), 201

    except IntegrityError:

        if connection:
            connection.rollback()

        return jsonify({
            "status": "error",
            "message": "This email is already registered."
        }), 409

    except Exception as e:

        if connection:
            connection.rollback()

        print("OTP verification error:", str(e))

        return jsonify({
            "status": "error",
            "message": "OTP verification failed. Please try again."
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()


# =========================================
# RESEND REGISTRATION OTP
# =========================================

@auth_bp.route("/resend-otp", methods=["POST"])
def resend_otp():

    data = request.get_json(silent=True) or {}

    email = data.get("email", "").strip().lower()

    if not email:
        return jsonify({
            "status": "error",
            "message": "Email is required"
        }), 400

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            "SELECT * FROM email_otps WHERE email = %s",
            (email,)
        )

        pending = cursor.fetchone()

        if not pending:
            return jsonify({
                "status": "error",
                "message": "No pending registration found. Please register again."
            }), 404

        created_at = pending["created_at"]

        if created_at:

            resend_time = created_at + timedelta(minutes=5)

            if datetime.now() < resend_time:

                remaining = int(
                    (resend_time - datetime.now()).total_seconds()
                )

                return jsonify({
                    "status": "error",
                    "message": "Please wait 5 minutes before requesting another OTP.",
                    "retry_after": remaining
                }), 429

        otp = str(secrets.randbelow(900000) + 100000)

        otp_hash = generate_password_hash(otp)
        expires_at = datetime.now() + timedelta(minutes=5)

        if not send_otp_email(email, otp):
            return jsonify({
                "status": "error",
                "message": "Unable to send OTP. Please try again."
            }), 500

        cursor.execute("""
            UPDATE email_otps
            SET otp_hash = %s,
                expires_at = %s,
                attempts = 0,
                created_at = CURRENT_TIMESTAMP
            WHERE email = %s
        """, (
            otp_hash,
            expires_at,
            email
        ))

        connection.commit()

        return jsonify({
            "status": "success",
            "message": "A new OTP has been sent to your email."
        }), 200

    except Exception as e:

        if connection:
            connection.rollback()

        print("Resend OTP error:", str(e))

        return jsonify({
            "status": "error",
            "message": "Unable to resend OTP. Please try again."
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()


# =========================================
# FORGOT PASSWORD - SEND OTP
# =========================================

@auth_bp.route("/forgot-password", methods=["POST"])
def forgot_password():

    data = request.get_json(silent=True) or {}

    email = data.get("email", "").strip().lower()

    if not email:
        return jsonify({
            "status": "error",
            "message": "Email is required"
        }), 400

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            "SELECT id FROM users WHERE email = %s AND is_verified = 1",
            (email,)
        )

        user = cursor.fetchone()

        # Use the same response for existing and unknown emails.
        if not user:
            return jsonify({
                "status": "success",
                "message": "If this email is registered, an OTP will be sent."
            }), 200

        cursor.execute(
            "SELECT created_at FROM password_reset_otps WHERE email = %s",
            (email,)
        )

        existing = cursor.fetchone()

        if existing and existing["created_at"]:

            resend_time = existing["created_at"] + timedelta(minutes=5)

            if datetime.now() < resend_time:

                remaining = int(
                    (resend_time - datetime.now()).total_seconds()
                )

                return jsonify({
                    "status": "error",
                    "message": "Please wait before requesting another OTP.",
                    "retry_after": remaining
                }), 429

        otp = str(secrets.randbelow(900000) + 100000)

        otp_hash = generate_password_hash(otp)
        expires_at = datetime.now() + timedelta(minutes=5)

        if not send_otp_email(email, otp):
            return jsonify({
                "status": "error",
                "message": "Unable to send OTP. Please try again."
            }), 500

        cursor.execute("""
            INSERT INTO password_reset_otps
            (email, otp_hash, expires_at, attempts, reset_token_hash)
            VALUES (%s, %s, %s, 0, NULL)

            ON DUPLICATE KEY UPDATE
                otp_hash = VALUES(otp_hash),
                expires_at = VALUES(expires_at),
                attempts = 0,
                reset_token_hash = NULL,
                created_at = CURRENT_TIMESTAMP
        """, (
            email,
            otp_hash,
            expires_at
        ))

        connection.commit()

        return jsonify({
            "status": "success",
            "message": "If this email is registered, an OTP will be sent."
        }), 200

    except Exception as e:

        if connection:
            connection.rollback()

        print("Forgot password error:", str(e))

        return jsonify({
            "status": "error",
            "message": "Unable to process your request."
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()


# =========================================
# VERIFY PASSWORD RESET OTP
# =========================================

@auth_bp.route("/verify-reset-otp", methods=["POST"])
def verify_reset_otp():

    data = request.get_json(silent=True) or {}

    email = data.get("email", "").strip().lower()
    otp = data.get("otp", "").strip()

    if not email or not otp:
        return jsonify({
            "status": "error",
            "message": "Email and OTP are required"
        }), 400

    if not otp.isdigit() or len(otp) != 6:
        return jsonify({
            "status": "error",
            "message": "Please enter a valid six-digit OTP"
        }), 400

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        connection.start_transaction()

        cursor.execute("""
            SELECT *
            FROM password_reset_otps
            WHERE email = %s
            FOR UPDATE
        """, (email,))

        record = cursor.fetchone()

        if not record:
            connection.rollback()

            return jsonify({
                "status": "error",
                "message": "No password reset request found. Please request a new OTP."
            }), 404

        if record["attempts"] >= 5:

            cursor.execute(
                "DELETE FROM password_reset_otps WHERE email = %s",
                (email,)
            )

            connection.commit()

            return jsonify({
                "status": "error",
                "message": "Too many incorrect attempts. Please request a new OTP."
            }), 429

        if datetime.now() > record["expires_at"]:

            cursor.execute(
                "DELETE FROM password_reset_otps WHERE email = %s",
                (email,)
            )

            connection.commit()

            return jsonify({
                "status": "error",
                "message": "OTP expired. Please request a new OTP."
            }), 400

        if not check_password_hash(record["otp_hash"], otp):

            cursor.execute("""
                UPDATE password_reset_otps
                SET attempts = attempts + 1
                WHERE email = %s
            """, (email,))

            connection.commit()

            return jsonify({
                "status": "error",
                "message": "Incorrect OTP. Please try again."
            }), 400

        # Generate a secure temporary reset token.
        reset_token = secrets.token_urlsafe(32)

        reset_token_hash = generate_password_hash(reset_token)

        # Token remains valid for 5 minutes after OTP verification.
        token_expiry = datetime.now() + timedelta(minutes=5)

        cursor.execute("""
            UPDATE password_reset_otps
            SET reset_token_hash = %s,
                expires_at = %s
            WHERE email = %s
        """, (
            reset_token_hash,
            token_expiry,
            email
        ))

        connection.commit()

        return jsonify({
            "status": "success",
            "message": "OTP verified successfully.",
            "reset_token": reset_token
        }), 200

    except Exception as e:

        if connection:
            connection.rollback()

        print("Reset OTP verification error:", str(e))

        return jsonify({
            "status": "error",
            "message": "OTP verification failed. Please try again."
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()


# =========================================
# RESET PASSWORD
# =========================================

@auth_bp.route("/reset-password", methods=["POST"])
def reset_password():

    data = request.get_json(silent=True) or {}

    email = data.get("email", "").strip().lower()
    reset_token = data.get("reset_token", "")
    new_password = data.get("new_password", "")
    confirm_password = data.get("confirm_password", "")

    if not email or not reset_token or not new_password or not confirm_password:
        return jsonify({
            "status": "error",
            "message": "All fields are required"
        }), 400

    if len(new_password) < 8:
        return jsonify({
            "status": "error",
            "message": "Password must contain at least 8 characters"
        }), 400

    if new_password != confirm_password:
        return jsonify({
            "status": "error",
            "message": "Passwords do not match"
        }), 400

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        connection.start_transaction()

        cursor.execute("""
            SELECT *
            FROM password_reset_otps
            WHERE email = %s
            FOR UPDATE
        """, (email,))

        record = cursor.fetchone()

        if not record or not record["reset_token_hash"]:

            connection.rollback()

            return jsonify({
                "status": "error",
                "message": "Please verify your OTP first."
            }), 403

        if datetime.now() > record["expires_at"]:

            cursor.execute(
                "DELETE FROM password_reset_otps WHERE email = %s",
                (email,)
            )

            connection.commit()

            return jsonify({
                "status": "error",
                "message": "Password reset session expired. Please start again."
            }), 400

        if not check_password_hash(
            record["reset_token_hash"],
            reset_token
        ):

            connection.rollback()

            return jsonify({
                "status": "error",
                "message": "Invalid password reset session. Please verify your OTP again."
            }), 403

        new_password_hash = generate_password_hash(new_password)

        cursor.execute("""
            UPDATE users
            SET password = %s
            WHERE email = %s AND is_verified = 1
        """, (
            new_password_hash,
            email
        ))

        if cursor.rowcount == 0:

            connection.rollback()

            return jsonify({
                "status": "error",
                "message": "Account not found."
            }), 404

        # Delete the reset token so it cannot be reused.
        cursor.execute(
            "DELETE FROM password_reset_otps WHERE email = %s",
            (email,)
        )

        connection.commit()

        return jsonify({
            "status": "success",
            "message": "Password updated successfully. Please login with your new password."
        }), 200

    except Exception as e:

        if connection:
            connection.rollback()

        print("Password reset error:", str(e))

        return jsonify({
            "status": "error",
            "message": "Unable to reset password. Please try again."
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()


# =========================================
# LOGIN
# =========================================

@auth_bp.route("/login", methods=["POST"])
def login():

    data = request.get_json(silent=True) or {}

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({
            "status": "error",
            "message": "Email and password are required"
        }), 400

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            "SELECT * FROM users WHERE email = %s",
            (email,)
        )

        user = cursor.fetchone()

        if user is None or not check_password_hash(
            user["password"], password
        ):

            return jsonify({
                "status": "error",
                "message": "Invalid email or password"
            }), 401

        if not user["is_verified"]:

            return jsonify({
                "status": "error",
                "message": "Please verify your email first."
            }), 403

        session.clear()

        session["user_id"] = user["id"]
        session["user_name"] = user["full_name"]

        return jsonify({
            "status": "success",
            "message": "Login successful",
            "user": {
                "id": user["id"],
                "full_name": user["full_name"],
                "email": user["email"]
            }
        }), 200

    except Exception as e:

        print("Login error:", str(e))

        return jsonify({
            "status": "error",
            "message": "Login failed. Please try again."
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()


# =========================================
# CURRENT USER
# =========================================

@auth_bp.route("/me", methods=["GET"])
def get_current_user():

    if "user_id" not in session:

        return jsonify({
            "status": "error",
            "message": "User not logged in"
        }), 401

    return jsonify({
        "status": "success",
        "user": {
            "id": session["user_id"],
            "full_name": session["user_name"]
        }
    }), 200


# =========================================
# LOGOUT
# =========================================

@auth_bp.route("/logout", methods=["POST"])
def logout():

    session.clear()

    return jsonify({
        "status": "success",
        "message": "Logout successful"
    }), 200
