
from flask import Blueprint, request, jsonify, session
from database import get_db_connection

# Creating resume blueprint
resume_bp = Blueprint("resume", __name__)


# Check whether user is logged in
def is_logged_in():

    return "user_id" in session


# 1. CREATE RESUME API
@resume_bp.route("/api/resumes", methods=["POST"])
def create_resume():

    if not is_logged_in():
        return jsonify({
            "status": "error",
            "message": "Please login first"
        }), 401

    data = request.get_json(silent=True) or {}

    connection = None
    cursor = None

    try:

        connection = get_db_connection()
        cursor = connection.cursor()

        query = """
        INSERT INTO resumes (
            user_id,
            full_name,
            job_title,
            email,
            phone,
            location,
            linkedin,
            portfolio,
            target_role,
            summary,
            education,
            skills,
            experience,
            projects,
            certifications,
            template
        )
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """

        values = (
            session["user_id"],
            data.get("full_name"),
            data.get("job_title"),
            data.get("email"),
            data.get("phone"),
            data.get("location"),
            data.get("linkedin"),
            data.get("portfolio"),
            data.get("target_role"),
            data.get("summary"),
            data.get("education"),
            data.get("skills"),
            data.get("experience"),
            data.get("projects"),
            data.get("certifications"),
            data.get("template")
        )

        cursor.execute(query, values)
        connection.commit()

        resume_id = cursor.lastrowid

        return jsonify({
            "status": "success",
            "message": "Resume saved successfully",
            "resume_id": resume_id
        }), 201

    except Exception as error:

        if connection:
            connection.rollback()

        print("Create resume error:", error)

        return jsonify({
            "status": "error",
            "message": "Unable to save resume"
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()


# 2. GET ALL RESUMES OF LOGGED-IN USER
@resume_bp.route("/api/resumes", methods=["GET"])
def get_resumes():

    if not is_logged_in():
        return jsonify({
            "status": "error",
            "message": "Please login first"
        }), 401

    connection = None
    cursor = None

    try:

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        query = """
        SELECT * FROM resumes
        WHERE user_id = %s
        ORDER BY created_at DESC
        """

        cursor.execute(query, (session["user_id"],))

        resumes = cursor.fetchall()

        return jsonify({
            "status": "success",
            "resumes": resumes
        }), 200

    except Exception as error:

        print("Get resumes error:", error)

        return jsonify({
            "status": "error",
            "message": "Unable to fetch resumes"
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()


# 3. GET RESUME BY ID
@resume_bp.route("/api/resumes/<int:resume_id>", methods=["GET"])
def get_resume(resume_id):

    if not is_logged_in():
        return jsonify({
            "status": "error",
            "message": "Please login first"
        }), 401

    connection = None
    cursor = None

    try:

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        query = """
        SELECT * FROM resumes
        WHERE id = %s AND user_id = %s
        """

        cursor.execute(query, (resume_id, session["user_id"]))

        resume = cursor.fetchone()

        if resume is None:
            return jsonify({
                "status": "error",
                "message": "Resume not found"
            }), 404

        return jsonify({
            "status": "success",
            "resume": resume
        }), 200

    except Exception as error:

        print("Get resume error:", error)

        return jsonify({
            "status": "error",
            "message": "Unable to fetch resume"
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()


# 4. UPDATE RESUME
@resume_bp.route("/api/resumes/<int:resume_id>", methods=["PUT"])
def update_resume(resume_id):

    if not is_logged_in():
        return jsonify({
            "status": "error",
            "message": "Please login first"
        }), 401

    data = request.get_json(silent=True) or {}

    connection = None
    cursor = None

    try:

        connection = get_db_connection()
        cursor = connection.cursor()

        query = """
        UPDATE resumes
        SET
            full_name = %s,
            job_title = %s,
            email = %s,
            phone = %s,
            location = %s,
            linkedin = %s,
            portfolio = %s,
            target_role = %s,
            summary = %s,
            education = %s,
            skills = %s,
            experience = %s,
            projects = %s,
            certifications = %s,
            template = %s
        WHERE id = %s AND user_id = %s
        """

        values = (
            data.get("full_name"),
            data.get("job_title"),
            data.get("email"),
            data.get("phone"),
            data.get("location"),
            data.get("linkedin"),
            data.get("portfolio"),
            data.get("target_role"),
            data.get("summary"),
            data.get("education"),
            data.get("skills"),
            data.get("experience"),
            data.get("projects"),
            data.get("certifications"),
            data.get("template"),
            resume_id,
            session["user_id"]
        )

        cursor.execute(query, values)
        connection.commit()

        if cursor.rowcount == 0:

            return jsonify({
                "status": "error",
                "message": "Resume not found or no changes made"
            }), 404

        return jsonify({
            "status": "success",
            "message": "Resume updated successfully"
        }), 200

    except Exception as error:

        if connection:
            connection.rollback()

        print("Update resume error:", error)

        return jsonify({
            "status": "error",
            "message": "Unable to update resume"
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()


# 5. DELETE RESUME
@resume_bp.route("/api/resumes/<int:resume_id>", methods=["DELETE"])
def delete_resume(resume_id):

    if not is_logged_in():
        return jsonify({
            "status": "error",
            "message": "Please login first"
        }), 401

    connection = None
    cursor = None

    try:

        connection = get_db_connection()
        cursor = connection.cursor()

        query = """
        DELETE FROM resumes
        WHERE id = %s AND user_id = %s
        """

        cursor.execute(query, (resume_id, session["user_id"]))

        connection.commit()

        if cursor.rowcount == 0:
            return jsonify({
                "status": "error",
                "message": "Resume not found"
            }), 404

        return jsonify({
            "status": "success",
            "message": "Resume deleted successfully"
        }), 200

    except Exception as error:

        if connection:
            connection.rollback()

        print("Delete resume error:", error)

        return jsonify({
            "status": "error",
            "message": "Unable to delete resume"
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()
