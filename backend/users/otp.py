"""Create, email and check one-time codes (OTP) for email verification and password reset."""

import logging
import secrets
from datetime import timedelta

from django.conf import settings
from django.core.mail import send_mail
from django.utils import timezone
from django.utils.crypto import constant_time_compare, salted_hmac
from django.utils.html import escape

from .models import EmailOTP

logger = logging.getLogger(__name__)


class OTPError(Exception):
    pass


def _hash(code):
    return salted_hmac("users.otp", code).hexdigest()


EMAIL_TEXT = {
    EmailOTP.Purpose.VERIFY_EMAIL: (
        "Verify your DocVerify account",
        "Welcome to DocVerify! Use this code to verify your email address",
    ),
    EmailOTP.Purpose.RESET_PASSWORD: (
        "Reset your DocVerify password",
        "We received a request to reset your password. Use this code to continue",
    ),
}


def send_otp(user, purpose):
    """Invalidate older codes, create a new 6-digit code and email it."""
    last = EmailOTP.objects.filter(user=user, purpose=purpose).first()
    if last:
        wait = settings.OTP_RESEND_COOLDOWN_SECONDS - (timezone.now() - last.created_at).total_seconds()
        if wait > 0:
            raise OTPError(f"Please wait {int(wait) + 1} seconds before requesting a new code.")

    EmailOTP.objects.filter(user=user, purpose=purpose, is_used=False).update(is_used=True)

    code = f"{secrets.randbelow(1_000_000):06d}"
    EmailOTP.objects.create(
        user=user,
        purpose=purpose,
        code_hash=_hash(code),
        expires_at=timezone.now() + timedelta(minutes=settings.OTP_EXPIRY_MINUTES),
    )

    subject, intro = EMAIL_TEXT[purpose]
    minutes = settings.OTP_EXPIRY_MINUTES
    text = (
        f"Hi {user.full_name},\n\n{intro}:\n\n    {code}\n\n"
        f"The code expires in {minutes} minutes. If you did not request it, you can ignore this email.\n\n"
        "— DocVerify"
    )
    html = f"""
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:12px">
      <h2 style="color:#4f46e5;margin-top:0">DocVerify</h2>
      <p>Hi {escape(user.full_name)},</p>
      <p>{intro}:</p>
      <p style="font-size:32px;font-weight:bold;letter-spacing:8px;text-align:center;background:#eef2ff;padding:16px;border-radius:8px">{code}</p>
      <p style="color:#6b7280;font-size:13px">The code expires in {minutes} minutes. If you did not request it, you can ignore this email.</p>
    </div>
    """
    send_mail(subject, text, settings.DEFAULT_FROM_EMAIL, [user.email], html_message=html)
    logger.info("OTP (%s) sent to %s", purpose, user.email)


def verify_otp(user, purpose, code):
    """Return normally if the code is right, otherwise raise OTPError."""
    otp = EmailOTP.objects.filter(user=user, purpose=purpose, is_used=False).first()
    if otp is None:
        raise OTPError("No active code. Please request a new one.")
    if otp.is_expired:
        raise OTPError("This code has expired. Please request a new one.")
    if otp.attempts >= settings.OTP_MAX_ATTEMPTS:
        raise OTPError("Too many wrong attempts. Please request a new code.")

    if not constant_time_compare(otp.code_hash, _hash(str(code).strip())):
        otp.attempts += 1
        otp.save(update_fields=["attempts"])
        left = settings.OTP_MAX_ATTEMPTS - otp.attempts
        raise OTPError(f"Incorrect code. {left} attempt(s) left." if left else "Too many wrong attempts. Please request a new code.")

    otp.is_used = True
    otp.save(update_fields=["is_used"])
