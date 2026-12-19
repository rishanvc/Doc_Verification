from django.conf import settings
from django.db import models


class Notification(models.Model):
    """An in-app message shown under the bell icon.

    To add a new kind (for example payment alerts), add a value to Type,
    run makemigrations, and call notifications.services.notify().
    """

    class Type(models.TextChoices):
        WELCOME = "welcome", "Welcome"
        DOCUMENT_SUBMITTED = "document_submitted", "Document submitted"
        DOCUMENT_APPROVED = "document_approved", "Document approved"
        DOCUMENT_REJECTED = "document_rejected", "Document rejected"
        NEW_SUBMISSION = "new_submission", "New submission (admin)"
        SYSTEM = "system", "System"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notifications")
    type = models.CharField(max_length=30, choices=Type.choices, default=Type.SYSTEM)
    title = models.CharField(max_length=150)
    message = models.TextField()
    link = models.CharField(max_length=255, blank=True)  # frontend route, e.g. /documents/5
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["user", "is_read"])]

    def __str__(self):
        return f"{self.user.email}: {self.title}"
