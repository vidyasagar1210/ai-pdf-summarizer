"""
Utility helpers: filename sanitisation, text statistics, time formatting.
"""
import re
import math
import time


# ── Filename ──────────────────────────────────────────────────────────────────

def sanitize_filename(filename: str) -> str:
    """Remove dangerous characters from an uploaded filename."""
    basename = filename.rsplit("/", 1)[-1].rsplit("\\", 1)[-1]
    # Keep only alphanumeric, dashes, underscores, dots
    safe = re.sub(r"[^\w.\-]", "_", basename)
    return safe or "upload.pdf"


# ── Text statistics ───────────────────────────────────────────────────────────

def count_words(text: str) -> int:
    return len(text.split())


def count_characters(text: str) -> int:
    return len(text)


def estimate_reading_time(word_count: int, wpm: int = 200) -> str:
    """Return a human-readable reading-time string (e.g. '3 min read')."""
    minutes = math.ceil(word_count / wpm)
    if minutes < 1:
        return "< 1 min read"
    return f"{minutes} min read"


# ── Timing ────────────────────────────────────────────────────────────────────

def format_processing_time(start: float) -> str:
    """Return elapsed seconds formatted to two decimal places."""
    elapsed = time.time() - start
    return f"{elapsed:.2f}s"


# ── Text truncation ───────────────────────────────────────────────────────────

def truncate_text(text: str, max_chars: int) -> str:
    """Truncate text to max_chars, appending a notice if cut."""
    if len(text) <= max_chars:
        return text
    return text[:max_chars] + "\n\n[... text truncated for summarization ...]"
