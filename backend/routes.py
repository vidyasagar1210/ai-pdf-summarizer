"""
Flask Blueprint defining all API routes.
"""
import os
import io
import time

from flask import Blueprint, request, jsonify
from werkzeug.utils import secure_filename

import config
from pdf_handler import extract_text_from_pdf
from summarizer import summarize
from utils import (
    sanitize_filename,
    count_words,
    count_characters,
    estimate_reading_time,
    format_processing_time,
    truncate_text,
)

api = Blueprint("api", __name__, url_prefix="/api")

VALID_SUMMARY_TYPES = {"short", "detailed", "bullets", "highlights"}


# ── Health check ──────────────────────────────────────────────────────────────

@api.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"}), 200


# ── Summarize ─────────────────────────────────────────────────────────────────

@api.route("/summarize", methods=["POST"])
def summarize_pdf():
    start_time = time.time()

    # ── Validate file presence ────────────────────────────────────────────────
    if "file" not in request.files:
        return jsonify({"error": "No file was uploaded."}), 400

    uploaded_file = request.files["file"]

    if uploaded_file.filename == "":
        return jsonify({"error": "No file selected."}), 400

    # ── Validate file type ────────────────────────────────────────────────────
    original_name = sanitize_filename(uploaded_file.filename)
    if not original_name.lower().endswith(".pdf"):
        return jsonify({"error": "Only PDF files are accepted."}), 400

    # ── Validate summary type ─────────────────────────────────────────────────
    summary_type = request.form.get("summaryType", "short").lower()
    if summary_type not in VALID_SUMMARY_TYPES:
        summary_type = "short"

    # ── Read file into memory (no disk persistence beyond this function) ───────
    file_bytes = uploaded_file.read()
    file_size  = len(file_bytes)

    if file_size > config.MAX_FILE_SIZE_BYTES:
        return jsonify({"error": "File exceeds the 20 MB size limit."}), 413

    if file_size == 0:
        return jsonify({"error": "The uploaded file is empty."}), 400

    # ── Extract text ──────────────────────────────────────────────────────────
    pdf_stream = io.BytesIO(file_bytes)
    extraction = extract_text_from_pdf(pdf_stream)

    if extraction["error"]:
        status_code = 400
        return jsonify({"error": extraction["error"]}), status_code

    raw_text = extraction["text"]
    pages    = extraction["pages"]

    # Truncate very large documents before sending to LLM
    safe_text = truncate_text(raw_text, config.MAX_TOKENS_INPUT)

    words      = count_words(raw_text)
    characters = count_characters(raw_text)
    reading    = estimate_reading_time(words)

    # ── Call AI ───────────────────────────────────────────────────────────────
    ai_result = summarize(safe_text, summary_type)

    if ai_result["error"]:
        error_msg = ai_result["error"]
        # Map known errors to appropriate HTTP codes
        if "rate limit" in error_msg.lower():
            return jsonify({"error": error_msg}), 429
        if "AI service" in error_msg or "cannot reach" in error_msg.lower():
            return jsonify({"error": error_msg}), 502
        return jsonify({"error": error_msg}), 500

    processing_time = format_processing_time(start_time)

    return jsonify({
        "filename":       original_name,
        "pages":          pages,
        "words":          words,
        "characters":     characters,
        "readingTime":    reading,
        "summary":        ai_result["summary"],
        "summaryType":    summary_type,
        "processingTime": processing_time,
    }), 200
