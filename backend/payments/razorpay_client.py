import razorpay
from django.conf import settings


def get_client():
    """A Razorpay client using the keys from .env."""
    return razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))