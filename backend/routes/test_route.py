from flask import Blueprint,request,jsonify
#creating a blueprint
test_bp = Blueprint("test",__name__)
#test post api
@test_bp.route("/api/test",methods=["POST"])
def test_api():
    data = request.get_json()
    return jsonify({
        "status":"success",
        "received_data":data
    })
    