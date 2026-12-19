"""Checks run on every uploaded document file before it is saved."""

from django.conf import settings
from PIL import Image, UnidentifiedImageError
from rest_framework import serializers


def validate_document_file(file):
    name = file.name or ""
    ext = name.rsplit(".", 1)[-1].lower() if "." in name else ""
    allowed = settings.ALLOWED_DOCUMENT_EXTENSIONS

    if ext not in allowed:
        raise serializers.ValidationError(
            f"Unsupported file type '.{ext}'. Allowed: {', '.join('.' + a for a in allowed)}."
        )

    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if file.size > max_bytes:
        raise serializers.ValidationError(f"File is too large. Maximum size is {settings.MAX_UPLOAD_SIZE_MB} MB.")
    if file.size == 0:
        raise serializers.ValidationError("The file is empty.")

    # Don't trust the extension alone: check the content really is a PDF / image.
    file.seek(0)
    if ext == "pdf":
        if file.read(5) != b"%PDF-":
            raise serializers.ValidationError("This file is not a valid PDF.")
    else:
        try:
            with Image.open(file) as img:
                img.verify()
        except (UnidentifiedImageError, OSError, SyntaxError):
            raise serializers.ValidationError("This file is not a valid image.")
    file.seek(0)
    return file
