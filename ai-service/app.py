import os
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv

from summarizer import generate_summary
from extractor import extract_text

load_dotenv()

app = Flask(__name__)
CORS(app, origins=[os.environ.get("NODE_BACKEND_ORIGIN", "http://localhost:5000")])


@app.get("/health")
def health():
    return jsonify({"status": "ok", "service": "MedMango AI service"})


@app.post("/summarize")
def summarize():
    """
    Expects JSON: { language, patient, medicalHistory, documents }
    Returns: { summary: "<text>" }
    Uses only the data provided - never fabricates patient information.
    """
    data = request.get_json(silent=True) or {}
    patient = data.get("patient") or {}
    medical_history = data.get("medicalHistory") or []
    documents = data.get("documents") or []
    language = data.get("language", "en")

    if not patient:
        return jsonify({"error": "Patient data is required."}), 400

    try:
        summary = generate_summary(patient, medical_history, documents, language)
        return jsonify({"summary": summary})
    except Exception as exc:
        app.logger.error("Summary generation failed: %s", exc)
        return jsonify({"error": "Could not generate a summary at this time."}), 500


@app.post("/extract-text")
def extract_text_route():
    """
    Expects JSON: { filePath }
    Returns: { text: "<extracted text or empty string>" }
    Used by the Node backend after a document upload to populate
    medical_documents.extracted_text for use in future summaries.
    """
    data = request.get_json(silent=True) or {}
    file_path = data.get("filePath")
    if not file_path or not os.path.exists(file_path):
        return jsonify({"error": "A valid filePath is required."}), 400

    text = extract_text(file_path)
    return jsonify({"text": text})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 6000))
    app.run(host="0.0.0.0", port=port, debug=False)
