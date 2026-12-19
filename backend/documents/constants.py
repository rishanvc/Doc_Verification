"""Rules for each document type. The upload form on the frontend is built from this
(via GET /api/documents/types/), so it is the single source of truth."""

import re

from .models import Document

T = Document.DocumentType

DOCUMENT_TYPE_RULES = {
    T.AADHAAR: {
        "number_label": "Aadhaar Number",
        "number_placeholder": "1234 5678 9012",
        "number_required": True,
        "number_help": "12-digit number printed on your Aadhaar card",
        "dob_required": True,
        "pattern": re.compile(r"^\d{12}$"),
        "error": "Aadhaar number must be exactly 12 digits.",
    },
    T.PAN: {
        "number_label": "PAN Number",
        "number_placeholder": "ABCDE1234F",
        "number_required": True,
        "number_help": "10 characters: 5 letters, 4 digits, 1 letter",
        "dob_required": True,
        "pattern": re.compile(r"^[A-Z]{5}\d{4}[A-Z]$"),
        "error": "PAN must look like ABCDE1234F (5 letters, 4 digits, 1 letter).",
    },
    T.PASSPORT: {
        "number_label": "Passport Number",
        "number_placeholder": "A1234567",
        "number_required": True,
        "number_help": "1 letter followed by 7 digits",
        "dob_required": True,
        "pattern": re.compile(r"^[A-Z]\d{7}$"),
        "error": "Passport number must be 1 letter followed by 7 digits, e.g. A1234567.",
    },
    T.DEGREE_CERTIFICATE: {
        "number_label": "Certificate / Roll Number",
        "number_placeholder": "Optional",
        "number_required": False,
        "number_help": "Certificate or roll number, if printed on the certificate",
        "dob_required": False,
        "pattern": re.compile(r"^[A-Z0-9/\-]{3,50}$"),
        "error": "Use only letters, digits, '/' or '-' (3–50 characters).",
    },
}


def normalize_document_number(document_type, value):
    """Uppercase and strip spaces/dashes (except for degree numbers, which may use them)."""
    value = (value or "").strip().upper()
    if document_type == T.DEGREE_CERTIFICATE:
        return value.replace(" ", "")
    return re.sub(r"[\s\-]", "", value)


def mask_document_number(document_type, value):
    """Aadhaar numbers are shown to users as XXXX XXXX 1234."""
    if document_type == T.AADHAAR and value and len(value) == 12:
        return f"XXXX XXXX {value[-4:]}"
    return value


def public_type_list():
    return [
        {
            "value": value,
            "label": label,
            **{k: v for k, v in DOCUMENT_TYPE_RULES[value].items() if k not in ("pattern", "error")},
        }
        for value, label in T.choices
    ]
