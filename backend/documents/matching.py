"""Compare what the user typed (name, DOB, number) with the OCR text.

This only *helps* the admin: it highlights what was found in the text.
The admin still makes the final decision by looking at the document.
"""

import re

MATCH = "match"
PARTIAL = "partial"
NOT_FOUND = "not_found"
NOT_PROVIDED = "not_provided"
NO_TEXT = "no_text"


def _words(text):
    return re.sub(r"[^A-Z0-9 ]", " ", (text or "").upper()).split()


def _compact(text):
    return re.sub(r"[^A-Z0-9]", "", (text or "").upper())


def check_name(name, ocr_text):
    if not name:
        return NOT_PROVIDED
    expected = [w for w in _words(name) if len(w) > 1]
    if not expected:
        return NOT_PROVIDED
    found_words = set(_words(ocr_text))
    hits = sum(1 for w in expected if w in found_words)
    if hits == len(expected):
        return MATCH
    return PARTIAL if hits else NOT_FOUND


def check_number(number, ocr_text):
    if not number:
        return NOT_PROVIDED
    return MATCH if _compact(number) in _compact(ocr_text) else NOT_FOUND


def check_dob(dob, ocr_text):
    if not dob:
        return NOT_PROVIDED
    d, m, y = f"{dob.day:02d}", f"{dob.month:02d}", str(dob.year)
    # Documents print dates as 12/04/1998, 12-04-1998, 12.04.1998 or 1998-04-12.
    variants = {d + m + y, y + m + d, f"{dob.day}{dob.month}{y}"}
    compact = _compact(ocr_text)
    if any(v in compact for v in variants):
        return MATCH
    return PARTIAL if y in compact else NOT_FOUND


def run_checks(document):
    text = document.extracted_text
    fields = [
        ("name_on_document", "Name on document", document.name_on_document, check_name),
        ("account_name", "Account name", document.user.full_name, check_name),
        ("document_number", "Document number", document.document_number, check_number),
        ("date_of_birth", "Date of birth", document.date_of_birth, check_dob),
    ]
    results = []
    for key, label, value, fn in fields:
        if not value:
            result = NOT_PROVIDED
        elif not text.strip():
            result = NO_TEXT
        else:
            result = fn(value, text)
        shown = value.strftime("%d/%m/%Y") if hasattr(value, "strftime") else value
        results.append({"field": key, "label": label, "expected": shown or "", "result": result})
    return results
