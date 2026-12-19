"""Payment APIs (mounted at /api/payments/)."""

import logging
import time

import razorpay
import requests
from django.conf import settings
from rest_framework import status
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView

from documents.models import Document
from users.permissions import IsRegularUser

from .fees import get_fee
from .models import Payment
from .razorpay_client import get_client

logger = logging.getLogger(__name__)

RAZORPAY_ERRORS = (
    razorpay.errors.BadRequestError,
    razorpay.errors.ServerError,
    razorpay.errors.GatewayError,
    requests.RequestException,  # network problems (no internet, timeout)
)


class CreateOrderView(APIView):
    """POST /api/payments/create-order/  {"document_id": 5}

    Creates a Razorpay order for the document's verification fee and returns
    what the React checkout needs. The amount is decided here, never by the browser.
    """

    permission_classes = [IsRegularUser]

    def post(self, request):
        if not settings.RAZORPAY_KEY_ID or not settings.RAZORPAY_KEY_SECRET:
            return Response({"detail": "Payments are not configured."}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

        # Only the owner's own document; anyone else's gives 404
        document = get_object_or_404(Document, pk=request.data.get("document_id"), user=request.user)
        if document.status != Document.Status.AWAITING_PAYMENT:
            return Response({"detail": "This document doesn't need a payment."}, status=status.HTTP_400_BAD_REQUEST)

        amount = get_fee(document.document_type)  # paise

        # Reuse an unpaid order for this document, so clicking "Pay" twice
        # doesn't create two orders (and can't charge the user twice).
        payment = document.payments.filter(status=Payment.Status.CREATED, amount=amount).first()

        if payment is None:
            try:
                order = get_client().order.create({
                    "amount": amount,
                    "currency": "INR",
                    "receipt": f"doc{document.id}-{int(time.time())}",
                    "notes": {"document_id": str(document.id), "user_id": str(request.user.id)},
                })
            except RAZORPAY_ERRORS:
                logger.exception("Razorpay order creation failed for document %s", document.id)
                return Response(
                    {"detail": "Payment service is unavailable. Please try again."},
                    status=status.HTTP_502_BAD_GATEWAY,
                )
            payment = Payment.objects.create(
                user=request.user,
                document=document,
                amount=order["amount"],
                currency=order["currency"],
                razorpay_order_id=order["id"],
            )

        return Response({
            "payment_id": payment.id,
            "order_id": payment.razorpay_order_id,
            "amount": payment.amount,
            "currency": payment.currency,
            "key_id": settings.RAZORPAY_KEY_ID,  # public; the secret never leaves the server
            "name": "DocVerify",
            "description": f"{document.get_document_type_display()} verification fee",
            "prefill": {
                "name": request.user.full_name,
                "email": request.user.email,
                "contact": request.user.phone or "",
            },
        })