"""
AI summarization logic. Builds prompts and calls the OpenAI-compatible API.
"""
import requests
from config import OPENAI_API_KEY, OPENAI_BASE_URL, MODEL_NAME, REQUEST_TIMEOUT


# ── Prompt templates ──────────────────────────────────────────────────────────

SYSTEM_PROMPT = (
    "You are an expert document analyst. Produce concise, factual, and well-structured "
    "summaries of the provided text. Never hallucinate, never add information not present "
    "in the document. Use clear Markdown formatting: headings, bullet points, bold for "
    "key terms. Do not repeat yourself."
)

USER_PROMPTS = {
    "short": (
        "Write a SHORT SUMMARY of the following document in approximately 150 words. "
        "Use a single section with 2–3 short paragraphs. Focus on the core message.\n\n"
        "Document:\n{text}"
    ),
    "detailed": (
        "Write a DETAILED SUMMARY of the following document in 400–700 words. "
        "Use ## headings for each major topic and include supporting details.\n\n"
        "Document:\n{text}"
    ),
    "bullets": (
        "Extract the most IMPORTANT BULLET POINTS from the following document. "
        "Return a Markdown list (use - for bullets, ## for section headings). "
        "Each bullet should be a single, standalone point. No lengthy paragraphs.\n\n"
        "Document:\n{text}"
    ),
    "highlights": (
        "Identify only the KEY HIGHLIGHTS and critical information from the following document. "
        "Use ## Key Highlights as the main heading, then list each highlight in bold followed "
        "by a one-sentence explanation. Maximum 10 highlights.\n\n"
        "Document:\n{text}"
    ),
}


# ── Public API ────────────────────────────────────────────────────────────────

def summarize(text: str, summary_type: str) -> dict:
    """
    Send extracted PDF text to the LLM and return the summary.

    Args:
        text:         Extracted PDF text (already truncated to safe length).
        summary_type: One of 'short', 'detailed', 'bullets', 'highlights'.

    Returns:
        {"summary": str, "error": None} on success.
        {"summary": None, "error": str} on failure.
    """
    if not OPENAI_API_KEY:
        return {"summary": None, "error": "OPENAI_API_KEY is not set in the environment."}

    template = USER_PROMPTS.get(summary_type, USER_PROMPTS["short"])
    user_message = template.format(text=text)

    payload = {
        "model": MODEL_NAME,
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user",   "content": user_message},
        ],
        "temperature": 0.3,
    }

    headers = {
        "Authorization": f"Bearer {OPENAI_API_KEY}",
        "Content-Type": "application/json",
    }

    try:
        response = requests.post(
            f"{OPENAI_BASE_URL.rstrip('/')}/chat/completions",
            json=payload,
            headers=headers,
            timeout=REQUEST_TIMEOUT,
        )
    except requests.exceptions.Timeout:
        return {"summary": None, "error": "AI service timed out. Please try again."}
    except requests.exceptions.ConnectionError:
        return {"summary": None, "error": "Cannot reach the AI service. Check OPENAI_BASE_URL."}

    if response.status_code == 401:
        return {"summary": None, "error": "Invalid API key. Check your OPENAI_API_KEY."}
    if response.status_code == 413:
        return {"summary": None, "error": "Document is too large for the AI model. Try a shorter PDF or use 'Short Summary' mode."}
    if response.status_code == 429:
        return {"summary": None, "error": "API rate limit reached. Please wait and try again."}
    if response.status_code == 400:
        error_body = response.text.lower()
        if "context length" in error_body or "token" in error_body:
            return {"summary": None, "error": "Document exceeds the AI model's context limit. Try a shorter PDF or use 'Short Summary' mode."}
        return {"summary": None, "error": f"AI request error: {response.text[:200]}"}
    if response.status_code >= 500:
        return {"summary": None, "error": "The AI service returned a server error. Try again later."}
    if not response.ok:
        return {"summary": None, "error": f"AI API error {response.status_code}: {response.text[:200]}"}

    try:
        data = response.json()
        summary_text = data["choices"][0]["message"]["content"].strip()
    except (KeyError, IndexError, ValueError):
        return {"summary": None, "error": "Unexpected response format from AI service."}

    return {"summary": summary_text, "error": None}
