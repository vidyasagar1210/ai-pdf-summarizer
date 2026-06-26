"""
Central configuration loaded from environment variables.
"""
import os
from pathlib import Path
from dotenv import load_dotenv

# Always load from the .env file sitting next to this file,
# and override any values already set in the process environment.
_env_path = Path(__file__).parent / ".env"
load_dotenv(dotenv_path=_env_path, override=True)

# ── AI API ──────────────────────────────────────────────────────────────────
OPENAI_API_KEY  = os.getenv("OPENAI_API_KEY", "").strip()
OPENAI_BASE_URL = os.getenv("OPENAI_BASE_URL", "https://api.groq.com/openai/v1").strip()
MODEL_NAME      = os.getenv("MODEL_NAME", "llama-3.3-70b-versatile").strip()

if not OPENAI_API_KEY or OPENAI_API_KEY == "your_groq_api_key_here":
    print("[WARNING] OPENAI_API_KEY is not set in backend/.env — summarization will fail.")

# ── Flask ────────────────────────────────────────────────────────────────────
FLASK_PORT      = int(os.getenv("FLASK_PORT", 5000))
DEBUG           = os.getenv("FLASK_DEBUG", "false").lower() == "true"

# ── Upload ───────────────────────────────────────────────────────────────────
UPLOAD_FOLDER        = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
ALLOWED_EXTENSIONS   = {"pdf"}
MAX_FILE_SIZE_BYTES  = 20 * 1024 * 1024   # 20 MB

# ── LLM limits ───────────────────────────────────────────────────────────────
MAX_TOKENS_INPUT = 80_000    # characters sent to LLM (safety truncation for Groq 32K context)
REQUEST_TIMEOUT  = 180       # seconds
