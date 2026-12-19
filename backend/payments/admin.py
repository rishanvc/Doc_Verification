from django.contrib import admin

from .models import Payment


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ["razorpay_order_id", "user", "document", "amount_rupees", "status", "created_at", "paid_at"]
    list_filter = ["status", "currency"]
    search_fields = ["razorpay_order_id", "razorpay_payment_id", "user__email"]
    readonly_fields = ["razorpay_order_id", "razorpay_payment_id", "razorpay_signature", "created_at", "paid_at"]