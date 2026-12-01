from flask import Blueprint,request,jsonify
from database import get_db_connection
#creating resume blueprint
resume_bp = Blueprint("resume",__name__)
# Create Resume API
@resume_bp.route("/api/resumes", methods=["POST"])
def create_resume():

    data = request.get_json()

    connection = get_db_connection()

    cursor = connection.cursor()

    query = """
    INSERT INTO resumes (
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
    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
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
        data.get("template")
    )

    cursor.execute(query, values)

    connection.commit()

    resume_id = cursor.lastrowid

    cursor.close()
    connection.close()

    return jsonify({
        "status": "success",
        "message": "Resume saved successfully",
        "resume_id": resume_id
    }), 201
    
#get all resumes api
@resume_bp.route("/api/resumes",methods=["GET"])
def get_resumes():
    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)
    query = "SELECT*from resumes"
    cursor.execute(query)
    resumes = cursor.fetchall()
    cursor.close()
    
    return jsonify({
        "status": "success",
        "resumes": resumes
    })

# Get Resume By ID API
@resume_bp.route("/api/resumes/<int:resume_id>", methods=["GET"])
def get_resume(resume_id):

    connection = get_db_connection()

    cursor = connection.cursor(dictionary=True)

    query = "SELECT * FROM resumes WHERE id = %s"

    cursor.execute(query, (resume_id,))

    resume = cursor.fetchone()

    cursor.close()
    connection.close()

    if resume is None:

        return jsonify({
            "status": "error",
            "message": "Resume not found"
        }), 404

    return jsonify({
        "status": "success",
        "resume": resume
    })
    
    
#update resume api
@resume_bp.route("/api/resumes/<int:resume_id>",methods=["PUT"])
def update_resume(resume_id):
    data = request.get_json()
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
    WHERE id = %s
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
        resume_id
    )
    cursor.execute(query,values)
    connection.commit()
    cursor.close()
    connection.close()
    
    return jsonify({
        "status": "success",
        "message": "Resume updated successfully"
    })
    
#delete resume api
@resume_bp.route("/api/resumes/<int:resume_id>",methods=["DELETE"])
def delete_resume(resume_id):
    connection = get_db_connection()
    cursor = connection.cursor()
    query="DELETE FROM resumes WHERE id=%s"
    cursor.execute(query,(resume_id,))
    
    connection.commit()
    if cursor.rowcount == 0:
        cursor.close()
        connection.close()

        return jsonify({
            "status": "error",
            "message": "Resume not found"
        }), 404
    cursor.close()
    connection.close()

    return jsonify({
        "status": "success",
        "message": "Resume deleted successfully"
    })