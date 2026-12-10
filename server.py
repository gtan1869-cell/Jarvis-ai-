from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from jarvis import ask_jarvis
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
    response = ask_jarvis(text)
    return jsonify({"response": response})

if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 8001))
    )
