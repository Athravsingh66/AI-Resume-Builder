
from flask import Flask, request, jsonify
import mysql.connector
import json

print("JSON module:", json.__file__)
print("JSON dumps:", json.dumps)
print("JSON test:", json.dumps(["Python", "C", "HTML"]))
# Initialize Flask
app = Flask(__name__)

#MYsql database connection
db = mysql.connector.connect(
    host="localhost",
    user = "root",
    password = "Durgesh@9604",
    database = "resume"
)
print("Mysql Connected Successfully!")

# Temporary storage
resumes = []


# Home route
@app.route("/", methods=["GET"])
def home():
    return "Welcome to AI Resume Builder!"


# Health check API
@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "success",
        "message": "AI Resume Backend is running!"
    })


# Create Resume API
@app.route("/api/resumes", methods=["POST"])
def create_resume():

    data = request.get_json()

    # Check whether data is provided
    if not data:
        return jsonify({
            "status": "error",
            "message": "Resume data is required"
        }), 400
        
    name = data.get("name")
    email = data.get("email")
    education = data.get("education")
    skills = data.get("skills", [])
    projects = data.get("projects", [])
    #insert resume into mysql
    cursor = db.cursor()
    query = """
    INSERT INTO resumes(name,email,education,skills,projects)
    VALUES(%s,%s,%s,%s,%s)
    """
    values = (
        name,
        email,
        education,
        json.dumps(skills),
        json.dumps(projects)
    )
    cursor.execute(query, values)
    db.commit()
    resume_id = cursor.lastrowid
    cursor.close()

    # Create resume
    resume = {
        "id": resume_id,
        "data": data
    }
    # Send response
    return jsonify({
        "status": "success",
        "message": "Resume created successfully!",
        "resume": resume
    }), 201


# Display registered routes
print(app.url_map)


# Start Flask server
if __name__ == "__main__":
    app.run(debug=True, use_reloader=False)
