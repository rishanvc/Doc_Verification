import uuid

from django.conf import settings
from django.core.files.storage import storages
from django.db import models


def private_storage():
    """Storage for identity documents (see STORAGES['private'] in settings)."""
    return storages["private"]


def document_upload_path(instance, filename):
    ext = filename.rsplit(".", 1)[-1].lower()
    return f"documents/user_{instance.user_id}/{uuid.uuid4().hex}.{ext}"


class Document(models.Model):
    class DocumentType(models.TextChoices):
        AADHAAR = "aadhaar", "Aadhaar Card"
        PAN = "pan", "PAN Card"
        PASSPORT = "passport", "Passport"
        DEGREE_CERTIFICATE = "degree_certificate", "Degree Certificate"

    class Status(models.TextChoices):
        AWAITING_PAYMENT = "awaiting_payment", "Awaiting payment"
        PENDING = "pending", "Pending"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"

    class OCRStatus(models.TextChoices):
        PENDING = "pending", "Pending"
        SUCCESS = "success", "Success"
        FAILED = "failed", "Failed"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="documents")
    document_type = models.CharField(max_length=30, choices=DocumentType.choices)
    file = models.FileField(upload_to=document_upload_path, storage=private_storage)
    original_filename = models.CharField(max_length=255, blank=True)
    file_size = models.PositiveIntegerField(default=0)  # bytes

    # Details the user typed in, so the admin can compare them with the OCR text
    name_on_document = models.CharField(max_length=150)
    document_number = models.CharField(max_length=50, blank=True)
    date_of_birth = models.DateField(null=True, blank=True)

    # Review
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.AWAITING_PAYMENT)    
    verification_notes = models.TextField(blank=True, null=True)
    reject_reason = models.TextField(blank=True, null=True)
    reupload_count = models.IntegerField(default=0)
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="reviewed_documents"
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)

    # OCR (admin-only data, never sent to the user)
    extracted_text = models.TextField(blank=True)
    ocr_status = models.CharField(max_length=20, choices=OCRStatus.choices, default=OCRStatus.PENDING)
    ocr_confidence = models.FloatField(null=True, blank=True)  # 0–100
    ocr_error = models.TextField(blank=True)
    ocr_processed_at = models.DateTimeField(null=True, blank=True)

    uploaded_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-uploaded_at"]
        constraints = [
            # One document per type per user. A rejected one is fixed by reuploading.
            models.UniqueConstraint(fields=["user", "document_type"], name="unique_document_type_per_user"),
        ]
        indexes = [models.Index(fields=["status"]), models.Index(fields=["ocr_status"])]

    def __str__(self):
        return f"{self.get_document_type_display()} — {self.user.full_name} ({self.status})"

    @property
    def file_extension(self):
        return self.file.name.rsplit(".", 1)[-1].lower() if self.file else ""

    @property
    def is_pdf(self):
        return self.file_extension == "pdf"
