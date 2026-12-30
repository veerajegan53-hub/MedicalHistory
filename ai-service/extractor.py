"""
Extracts text from uploaded medical documents (PDF or image) so the AI
summary can take their actual content into account. Returns an empty
string (never fabricated text) when extraction is not possible.
"""
import os


def extract_text_from_pdf(file_path):
    try:
        from PyPDF2 import PdfReader
        reader = PdfReader(file_path)
        return "\n".join((page.extract_text() or "") for page in reader.pages).strip()
    except Exception:
        return ""


def extract_text_from_image(file_path):
    try:
        import pytesseract
        from PIL import Image
        return pytesseract.image_to_string(Image.open(file_path)).strip()
    except Exception:
        # pytesseract requires the Tesseract OCR binary to be installed
        # on the host machine; if unavailable, we degrade gracefully.
        return ""


def extract_text(file_path):
    ext = os.path.splitext(file_path)[1].lower()
    if ext == ".pdf":
        return extract_text_from_pdf(file_path)
    if ext in (".png", ".jpg", ".jpeg", ".webp"):
        return extract_text_from_image(file_path)
    return ""
