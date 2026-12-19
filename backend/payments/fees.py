"""Verification fee per document type, in PAISE (₹1 = 100 paise).
The fee is decided here, on the server, never sent from the browser."""

VERIFICATION_FEES = {
    "aadhaar": 9900,              # ₹99
    "pan": 9900,                  # ₹99
    "passport": 14900,            # ₹149
    "degree_certificate": 7900,   # ₹79
}


def get_fee(document_type):
    return VERIFICATION_FEES[document_type]