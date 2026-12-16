from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import os

app = Flask(__name__)
CORS(app)

@app.route("/")
def home():
    return send_file("index.html")

@app.route("/command", methods=["POST"])
def command():
    data = request.get_json(silent=True) or {}
    text = data.get("command", "")
    return jsonify({
        "response": "JARVIS online. You said: " + text
    })

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=8001)
