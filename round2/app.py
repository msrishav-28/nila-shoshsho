import argparse
import json
import re
import subprocess
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory
from vosk import KaldiRecognizer, Model, SetLogLevel
from waitress import serve

HERE = Path(__file__).resolve().parent
MODEL_NAMES = {"en": "vosk-model-small-en-in-0.4", "hi": "vosk-model-small-hi-0.22"}

CHECKLISTS = {
    "en": {
        "paddy": (["rice", "paddy"], ["Keep each variety and grade separate.", "Ask the buyer about moisture and quality requirements.", "Confirm the accepted bag size, weighing method and payment terms."]),
        "onions": (["onion", "onions"], ["Separate visibly damaged or spoiled bulbs.", "Ask how the buyer grades bulbs by size.", "Confirm packaging, delivery time and deductions before dispatch."]),
        "tomatoes": (["tomato", "tomatoes"], ["Sort by ripeness and set damaged fruit aside.", "Confirm the grade, packaging and delivery slot with the buyer.", "Ask how rejected weight, transport charges and payment are handled."]),
    },
    "hi": {
        "धान": (["धान", "चावल"], ["किस्म और ग्रेड के अनुसार धान अलग रखें।", "खरीदार से नमी और गुणवत्ता की शर्तें पूछें।", "बोरी का आकार, तौल और भुगतान पहले तय करें।"]),
        "प्याज़": (["प्याज", "प्याज़"], ["खराब या चोट लगे प्याज़ अलग करें।", "खरीदार से आकार के अनुसार ग्रेड पूछें।", "पैकिंग, पहुँचाने का समय और कटौती पहले तय करें।"]),
        "टमाटर": (["टमाटर"], ["पके और कच्चे टमाटर अलग करें और खराब फल हटा दें।", "खरीदार से ग्रेड, पैकिंग और पहुँचाने का समय तय करें।", "वजन में कटौती, ढुलाई और भुगतान की शर्तें पूछें।"]),
    },
}


def checklist_for(transcript, language):
    words = set(re.sub(r"[^\w\u0900-\u097f]+", " ", transcript.lower()).split())
    matches = [
        (crop, steps) for crop, (aliases, steps) in CHECKLISTS[language].items()
        if words.intersection(aliases)
    ]
    return matches[0] if len(matches) == 1 else (None, [])


def transcribe(audio, model):
    decoded = subprocess.run(
        ["ffmpeg", "-nostdin", "-loglevel", "error", "-protocol_whitelist", "pipe",
         "-i", "pipe:0", "-t", "12", "-ac", "1", "-ar", "16000", "-f", "s16le", "pipe:1"],
        input=audio, capture_output=True, timeout=8, check=True,
    ).stdout
    recognizer = KaldiRecognizer(model, 16000)
    parts = []
    for offset in range(0, len(decoded), 8000):
        if recognizer.AcceptWaveform(decoded[offset:offset + 8000]):
            parts.append(json.loads(recognizer.Result()).get("text", ""))
    parts.append(json.loads(recognizer.FinalResult()).get("text", ""))
    return " ".join(part for part in parts if part)


def create_app(model_dir):
    SetLogLevel(-1)
    models = {language: Model(str(model_dir / name)) for language, name in MODEL_NAMES.items()}
    app = Flask(__name__, static_folder=None)
    app.config["MAX_CONTENT_LENGTH"] = 1024 * 1024

    @app.get("/")
    def index():
        return send_from_directory(HERE / "web", "index.html")

    @app.get("/assets/<path:name>")
    def assets(name):
        return send_from_directory(HERE / "web", name)

    @app.post("/ask")
    def ask():
        language = request.args.get("lang")
        audio = request.get_data()
        if language not in models or not audio:
            return jsonify(error="invalid_request"), 400
        try:
            transcript = transcribe(audio, models[language])
        except (subprocess.CalledProcessError, subprocess.TimeoutExpired):
            return jsonify(error="invalid_recording"), 422
        crop, steps = checklist_for(transcript, language)
        return jsonify(transcript=transcript, crop=crop, steps=steps)

    @app.errorhandler(413)
    def too_large(_error):
        return jsonify(error="recording_too_large"), 413

    return app


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--models", type=Path, default=HERE / "models")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=3000)
    args = parser.parse_args()
    serve(create_app(args.models), host=args.host, port=args.port,
          threads=2, max_request_body_size=1024 * 1024, channel_timeout=20)
