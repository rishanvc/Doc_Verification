from django.conf import settings
from django.db import models


class ActivityLog(models.Model):
    """Audit trail: who did what, and when.

    To log a new kind of event (for example payments), add a value to
    Action, run makemigrations, and call activity_logs.services.log_activity().
    """

    class Action(models.TextChoices):
        # Account
        USER_REGISTERED = "user_registered", "Registered"
        EMAIL_VERIFIED = "email_verified", "Verified email"
        PROFILE_UPDATED = "profile_updated", "Updated profile"
        PASSWORD_CHANGED = "password_changed", "Changed password"
        PASSWORD_RESET = "password_reset", "Reset password"
        # Documents (user)
        DOCUMENT_UPLOADED = "document_uploaded", "Uploaded document"
        DOCUMENT_REUPLOADED = "document_reuploaded", "Reuploaded document"
        DOCUMENT_DELETED = "document_deleted", "Deleted document"
        # Review (admin)
        DOCUMENT_APPROVED = "document_approved", "Approved document"
        DOCUMENT_REJECTED = "document_rejected", "Rejected document"
        REMARKS_ADDED = "remarks_added", "Added remarks"
        OCR_RERUN = "ocr_rerun", "Re-ran OCR"
        USER_STATUS_CHANGED = "user_status_changed", "Changed user status"

    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="activity_logs"
    )
    actor_role = models.CharField(max_length=10, blank=True)  # snapshot: "user" / "admin"
    action = models.CharField(max_length=50, choices=Action.choices)
    description = models.TextField()
    document = models.ForeignKey(
        "documents.Document", on_delete=models.SET_NULL, null=True, blank=True, related_name="activity_logs"
    )
    metadata = models.JSONField(default=dict, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["action"]), models.Index(fields=["created_at"])]

    def __str__(self):
        return f"{self.created_at:%Y-%m-%d %H:%M} {self.description}"
