"""OCR: turn an uploaded image/PDF into text + a confidence score for the admin.

Flow:  load file -> image(s) -> clean up each image -> Tesseract -> text + confidence
"""

import io
import logging

import pypdfium2 as pdfium
import pytesseract
from django.conf import settings
from django.utils import timezone
from PIL import Image, ImageFilter, ImageOps

from .models import Document

logger = logging.getLogger(__name__)

MAX_PDF_PAGES = 2       # ID documents are 1–2 pages; more just slows OCR down
PDF_RENDER_DPI = 300
MAX_SIDE = 3000         # shrink huge phone photos (faster, same accuracy)
MIN_SIDE = 1200         # enlarge tiny images (Tesseract struggles with small text)
TESSERACT_TIMEOUT = 60  # seconds per page


class OCRResult:
    def __init__(self, text="", confidence=None, error=""):
        self.text = text
        self.confidence = confidence
        self.error = error

    @property
    def ok(self):
        return not self.error and bool(self.text.strip())


def _configure():
    if settings.TESSERACT_CMD:
        pytesseract.pytesseract.tesseract_cmd = settings.TESSERACT_CMD


def load_images(data, is_pdf):
    """Return a list of PIL images from the file bytes."""
    if is_pdf:
        pdf = pdfium.PdfDocument(data)
        try:
            pages = min(len(pdf), MAX_PDF_PAGES)
            return [pdf[i].render(scale=PDF_RENDER_DPI / 72).to_pil() for i in range(pages)]
        finally:
            pdf.close()
    img = Image.open(io.BytesIO(data))
    img.load()
    return [img]


def preprocess(img):
    """Fix rotation, drop colour, resize, boost contrast and sharpen slightly."""
    img = ImageOps.exif_transpose(img)  # phone photos are often stored sideways

    if img.mode in ("RGBA", "LA", "P"):
        img = img.convert("RGBA")
        background = Image.new("RGB", img.size, "white")  # transparent -> white, not black
        background.paste(img, mask=img.split()[-1])
        img = background

    img = img.convert("L")  # grayscale

    longest = max(img.size)
    if longest > MAX_SIDE:
        scale = MAX_SIDE / longest
    elif longest < MIN_SIDE:
        scale = min(MIN_SIDE / longest, 3)
    else:
        scale = 1
    if scale != 1:
        img = img.resize((int(img.width * scale), int(img.height * scale)), Image.Resampling.LANCZOS)

    img = ImageOps.autocontrast(img, cutoff=1)
    img = img.filter(ImageFilter.SHARPEN)  # helps slightly blurry photos
    return img


def _read_page(img, psm):
    """Run Tesseract once; rebuild the text line by line and average word confidence."""
    data = pytesseract.image_to_data(
        img, output_type=pytesseract.Output.DICT, config=f"--oem 3 --psm {psm}", timeout=TESSERACT_TIMEOUT
    )
    lines, order, confidences = {}, [], []
    for i, word in enumerate(data["text"]):
        word = (word or "").strip()
        conf = float(data["conf"][i])
        if not word or conf < 0:
            continue
        key = (data["block_num"][i], data["par_num"][i], data["line_num"][i])
        if key not in lines:
            lines[key] = []
            order.append(key)
        lines[key].append(word)
        confidences.append(conf)

    text_lines, last_block = [], None
    for key in order:
        if last_block is not None and key[0] != last_block:
            text_lines.append("")  # blank line between text blocks
        text_lines.append(" ".join(lines[key]))
        last_block = key[0]

    avg = sum(confidences) / len(confidences) if confidences else 0.0
    return "\n".join(text_lines), avg, len(confidences)


def read_page(img):
    """Try normal layout mode first; ID cards with scattered text often do better in 'sparse' mode."""
    text, conf, words = _read_page(img, psm=3)
    if conf < 60 or words < 5:
        text2, conf2, words2 = _read_page(img, psm=11)
        if words2 >= 3 and conf2 > conf:
            return text2, conf2, words2
    return text, conf, words


def extract_text(data, is_pdf):
    _configure()
    try:
        images = load_images(data, is_pdf)
    except Exception as e:
        logger.warning("OCR could not open file: %s", e)
        return OCRResult(error="Could not open the file for OCR. It may be corrupted.")

    texts, weighted, total_words = [], 0.0, 0
    try:
        for page_no, img in enumerate(images, start=1):
            text, conf, words = read_page(preprocess(img))
            if text.strip():
                texts.append(f"--- Page {page_no} ---\n{text}" if len(images) > 1 else text)
                weighted += conf * words
                total_words += words
    except pytesseract.TesseractNotFoundError:
        logger.error("Tesseract not found. Set TESSERACT_CMD in .env")
        return OCRResult(error="OCR engine (Tesseract) is not installed or TESSERACT_CMD is wrong.")
    except RuntimeError as e:  # pytesseract raises RuntimeError on timeout
        return OCRResult(error=f"OCR timed out: {e}")
    except Exception as e:
        logger.exception("OCR failed")
        return OCRResult(error=f"OCR failed: {e}")

    if not total_words:
        return OCRResult(error="No readable text found. The image may be blurry, dark or not a document.")
    return OCRResult(text="\n\n".join(texts), confidence=round(weighted / total_words, 1))


def run_ocr(document):
    """Run OCR on a Document and save the result on it."""
    with document.file.open("rb") as f:
        data = f.read()
    result = extract_text(data, document.is_pdf)

    document.extracted_text = result.text if result.ok else ""
    document.ocr_confidence = result.confidence if result.ok else None
    document.ocr_status = Document.OCRStatus.SUCCESS if result.ok else Document.OCRStatus.FAILED
    document.ocr_error = "" if result.ok else (result.error or "No readable text found.")
    document.ocr_processed_at = timezone.now()
    document.save(update_fields=[
        "extracted_text", "ocr_confidence", "ocr_status", "ocr_error", "ocr_processed_at", "updated_at",
    ])
    logger.info("OCR for document %s: %s (confidence=%s)", document.pk, document.ocr_status, document.ocr_confidence)
    return document
