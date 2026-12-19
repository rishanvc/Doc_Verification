
from django.conf import settings
from django.db import models


class Payment(models.Model):
    """One Razorpay order for one document's verification fee."""

    class Status(models.TextChoices):
        CREATED = "created", "Created"   # order made, not paid yet
        PAID = "paid", "Paid"            # signature verified by our backend
        FAILED = "failed", "Failed"      # payment failed or was cancelled

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="payments")
    document = models.ForeignKey("documents.Document", on_delete=models.CASCADE, related_name="payments")

    amount = models.PositiveIntegerField()  # in paise
    currency = models.CharField(max_length=3, default="INR")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.CREATED)

    # Values Razorpay gives us
    razorpay_order_id = models.CharField(max_length=100, unique=True)
    razorpay_payment_id = models.CharField(max_length=100, blank=True)
    razorpay_signature = models.CharField(max_length=255, blank=True)
    failure_reason = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    paid_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.razorpay_order_id} — ₹{self.amount / 100:.2f} ({self.status})"

    @property
    def amount_rupees(self):
        return self.amount / 100