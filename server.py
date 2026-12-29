from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from jarvis import ask_jarvis
import os
import json
import re
import time
import urllib.request
import urllib.error
import threading

app = Flask(__name__)
CORS(app)

FAL_MODEL = "minimax/h3-max-turbo"
FAL_QUEUE = "https://queue.fal.run/" + FAL_MODEL
RATE_LIMIT = {}
RATE_LOCK = threading.Lock()

def fal_api(url, method="GET", payload=None):
    key = os.environ.get("FAL_KEY")
    if not key:
        raise RuntimeError("Render par FAL_KEY configured nahi hai.")

    data = None
    headers = {"Authorization": "Key " + key}

    if payload is not None:
        data = json.dumps(payload).encode("utf-8")
        headers["Content-Type"] = "application/json"

    req = urllib.request.Request(
        url, data=data, headers=headers, method=method
    )

    try:
        with urllib.request.urlopen(req, timeout=30) as response:
            return json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", errors="replace")
        raise RuntimeError("fal API error " + str(e.code) + ": " + detail[:500])
    except urllib.error.URLError as e:
        raise RuntimeError("fal connection error: " + str(e.reason))

@app.route("/")
def home():
    return send_file("index.html")

@app.route("/command", methods=["POST"])
def command():
    data = request.get_json(silent=True) or {}
    if not isinstance(data, dict):
        return jsonify({"error": "Invalid request body."}), 400

    command_text = str(data.get("command", "")).strip()
    if not command_text:
        return jsonify({"error": "Please enter a message."}), 400
    if len(command_text) > 4000:
        return jsonify({"error": "Message is too long. Keep it under 4000 characters."}), 400

    raw_history = data.get("history", [])
    history = []

    if isinstance(raw_history, list):
        for item in raw_history[-12:]:
            if not isinstance(item, dict):
                continue

            role = item.get("role")
            content = item.get("content")

            if role not in ("user", "assistant"):
                continue
            if not isinstance(content, str):
                continue

            content = content.strip()[:4000]
            if content:
                history.append({
                    "role": role,
                    "content": content
                })

    response = ask_jarvis(command_text, history=history)
    return jsonify({"response": response})

@app.route("/video/generate", methods=["POST"])
def video_generate():
    if not os.environ.get("FAL_KEY"):
        return jsonify({"error": "Video API key missing on server."}), 503

    data = request.get_json(silent=True) or {}
    prompt = str(data.get("prompt", "")).strip()

    if len(prompt) < 5:
        return jsonify({"error": "Video prompt kam se kam 5 characters ka hona chahiye."}), 400

    if len(prompt) > 1500:
        return jsonify({"error": "Prompt 1500 characters se chhota rakhein."}), 400

    # Basic accidental-repeat throttle; not a replacement for user authentication.
    ip = request.headers.get("X-Forwarded-For", request.remote_addr or "unknown")
    ip = ip.split(",")[0].strip()
    now = time.time()

    with RATE_LOCK:
        last = RATE_LIMIT.get(ip, 0)
        if now - last < 60:
            return jsonify({"error": "Ek minute baad dobara try karein."}), 429
        RATE_LIMIT[ip] = now

    payload = {
        "prompt": prompt,
        "duration": 5,
        "resolution": "480P",
        "aspect_ratio": "9:16",
        "prompt_expansion_mode": "balanced",
        "generate_audio": True,
        "enable_safety_checker": True
    }

    try:
        result = fal_api(FAL_QUEUE + "/text-to-video", "POST", payload)
        request_id = result.get("request_id")

        if not request_id:
            return jsonify({"error": "fal ne request ID nahi diya.", "details": result}), 502

        return jsonify({
            "success": True,
            "request_id": request_id,
            "status": "IN_QUEUE",
            "message": "Video generation queue mein bhej diya gaya hai."
        }), 202

    except Exception as e:
        app.logger.exception("Video submission failed")
        return jsonify({"error": str(e)}), 502

@app.route("/video/status/<request_id>", methods=["GET"])
def video_status(request_id):
    if not os.environ.get("FAL_KEY"):
        return jsonify({"error": "Video API key missing on server."}), 503

    if not re.fullmatch(r"[a-fA-F0-9-]{20,60}", request_id):
        return jsonify({"error": "Invalid request ID."}), 400

    base = FAL_QUEUE
    try:
        status_data = fal_api(
            base + "/requests/" + request_id + "/status"
        )
        state = status_data.get("status", "UNKNOWN")

        if state == "COMPLETED":
            if status_data.get("error"):
                return jsonify({
                    "status": "FAILED",
                    "error": status_data.get("error")
                })

            result = fal_api(base + "/requests/" + request_id)
            video = result.get("video") or {}
            video_url = video.get("url")

            if not video_url:
                return jsonify({
                    "status": "FAILED",
                    "error": "Completed response mein video URL nahi mila."
                }), 502

            return jsonify({
                "status": "COMPLETED",
                "video_url": video_url
            })

        return jsonify({
            "status": state,
            "queue_position": status_data.get("queue_position")
        })

    except Exception as e:
        app.logger.exception("Video status check failed")
        return jsonify({"error": str(e)}), 502

if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 8001))
    )
