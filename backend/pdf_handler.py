"""
PDF text extraction utilities using PyPDF2.
"""
import io
import PyPDF2
from PyPDF2.errors import PdfReadError


SCANNED_PDF_MESSAGE = (
    "⚠️ This PDF appears to contain scanned images and cannot be summarized "
    "without OCR processing. Please use a text-based PDF."
)


def extract_text_from_pdf(file_stream: io.BytesIO) -> dict:
    """
    Extract all readable text from a PDF file stream.

    Returns a dict:
        {
            "text": str,          # Full extracted text
            "pages": int,         # Total page count
            "is_scanned": bool,   # True when no text could be extracted
            "error": str | None   # Friendly error message if extraction failed
        }
    """
    result = {"text": "", "pages": 0, "is_scanned": False, "error": None}

    try:
        reader = PyPDF2.PdfReader(file_stream)
    except PdfReadError as exc:
        result["error"] = f"Could not read PDF: {exc}"
        return result
    except Exception as exc:
        result["error"] = f"Unexpected error opening PDF: {exc}"
        return result

    # Detect encrypted (password-protected) PDFs
    if reader.is_encrypted:
        try:
            reader.decrypt("")   # attempt blank password
        except Exception:
            result["error"] = "This PDF is password-protected and cannot be processed."
            return result

    total_pages = len(reader.pages)
    result["pages"] = total_pages
    extracted_parts: list[str] = []

    for page_num, page in enumerate(reader.pages, start=1):
        try:
            raw = page.extract_text() or ""
            cleaned = raw.strip()
            if cleaned:
                # Preserve paragraph separation between pages
                extracted_parts.append(cleaned)
        except Exception:
            # Skip pages that fail silently
            continue

    full_text = "\n\n".join(extracted_parts)

    if not full_text.strip():
        result["is_scanned"] = True
        result["error"] = SCANNED_PDF_MESSAGE
        return result

    result["text"] = full_text
    return result
