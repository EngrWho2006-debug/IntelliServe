import re
from pathlib import Path

from ai_modules.common import load


def _ocr(image) -> str:
    import pytesseract
    return pytesseract.image_to_string(image)


def _extract_text(path: str, suffix: str) -> str:
    if suffix in {".txt", ".csv"}:
        return Path(path).read_text(encoding="utf-8", errors="ignore")
    if suffix == ".docx":
        from docx import Document
        doc = Document(path)
        cells = [c.text for t in doc.tables for r in t.rows for c in r.cells]
        return "\n".join([p.text for p in doc.paragraphs] + cells)
    if suffix in {".png", ".jpg", ".jpeg"}:
        from PIL import Image
        return _ocr(Image.open(path))
    if suffix == ".pdf":
        import pdfplumber
        pages = []
        with pdfplumber.open(path) as pdf:
            for page in pdf.pages[:20]:
                text = page.extract_text() or ""
                if len(text.strip()) < 20:  # scanned page
                    text = _ocr(page.to_image(resolution=250).original)
                pages.append(text)
        return "\n".join(pages)
    raise ValueError(f"Unsupported file type: {suffix}")


def _fields(text: str):
    inv = re.search(r"\b(INV[-_ ]?\d{3,10})\b", text, re.I) or re.search(
        r"invoice\s*(?:no\.?|number|#)\s*[:\-]?\s*([A-Z0-9\-/]*\d[A-Z0-9\-/]*)", text, re.I)
    amounts = re.findall(
        r"(?<!sub)(?<!sub )\b(?:grand total|total due|amount due|total)\b\s*[:\-]?\s*(?:rs\.?|inr|usd|₹|\$)?\s*(\d[\d,]*(?:\.\d{1,2})?)",
        text, re.I)
    number = inv.group(1).upper().replace(" ", "-") if inv else None
    amount = float(amounts[-1].replace(",", "")) if amounts else None
    return number, amount


def process_document(file_path: str, filename: str) -> dict:
    result = {"document_type": "report", "extracted_text": "", "invoice_number": None,
              "amount": None, "processing_status": "failed"}
    try:
        text = _extract_text(file_path, Path(filename).suffix.lower()).strip()
    except Exception as exc:  # corrupt file, unsupported type, missing Tesseract
        result["extracted_text"] = f"Extraction failed: {exc}"
        return result
    if not text:
        return result
    number, amount = _fields(text)
    result.update(document_type=str(load("document_classifier").predict([text])[0]), extracted_text=text,
                  invoice_number=number, amount=amount, processing_status="processed")
    return result
