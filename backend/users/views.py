import logging

from django.db.models import Count, Q
from rest_framework import generics, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken
from rest_framework_simplejwt.tokens import RefreshToken

from activity_logs.models import ActivityLog
from activity_logs.services import log_activity
from notifications.models import Notification
from notifications.services import notify

from .models import EmailOTP, User
from .otp import OTPError, send_otp, verify_otp
from .permissions import IsAdminRole
from .serializers import (
    AdminUserSerializer,
    ChangePasswordSerializer,
    EmailSerializer,
    LoginSerializer,
    ProfileUpdateSerializer,
    RegisterSerializer,
    ResetPasswordSerializer,
    UserSerializer,
    VerifyOTPSerializer,
)

logger = logging.getLogger(__name__)


def auth_response(user, request):
    """JWT pair + user details, returned after login or email verification."""
    refresh = RefreshToken.for_user(user)
    return {
        "access": str(refresh.access_token),
        "refresh": str(refresh),
        "user": UserSerializer(user, context={"request": request}).data,
    }


def logout_everywhere(user):
    """Blacklist every refresh token the user has, so all other sessions end."""
    for token in OutstandingToken.objects.filter(user=user):
        BlacklistedToken.objects.get_or_create(token=token)


# --------------------------------------------------------------------------
# Registration + email OTP
# --------------------------------------------------------------------------
class RegisterView(APIView):
    """POST /api/auth/register/  -> creates the account and emails a 6-digit code."""

    permission_classes = [AllowAny]
    throttle_scope = "otp"

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        log_activity(user, ActivityLog.Action.USER_REGISTERED, f"{user.full_name} created an account", request=request)
        try:
            send_otp(user, EmailOTP.Purpose.VERIFY_EMAIL)
        except Exception:
            logger.exception("Could not send verification email to %s", user.email)
            return Response(
                {"message": "Account created, but we could not send the verification email. Use 'Resend code'.",
                 "email": user.email},
                status=status.HTTP_201_CREATED,
            )
        return Response(
            {"message": "Account created. We sent a 6-digit code to your email.", "email": user.email},
            status=status.HTTP_201_CREATED,
        )


class VerifyEmailView(APIView):
    """POST /api/auth/verify-email/ {email, otp}  -> verifies and logs the user in."""

    permission_classes = [AllowAny]
    throttle_scope = "otp"

    def post(self, request):
        serializer = VerifyOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = User.objects.filter(email__iexact=serializer.validated_data["email"]).first()
        if user is None:
            return Response({"detail": "Invalid or expired code."}, status=status.HTTP_400_BAD_REQUEST)
        if user.is_email_verified:
            return Response({"detail": "Email is already verified. Please log in."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            verify_otp(user, EmailOTP.Purpose.VERIFY_EMAIL, serializer.validated_data["otp"])
        except OTPError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

        user.is_email_verified = True
        user.save(update_fields=["is_email_verified"])
        log_activity(user, ActivityLog.Action.EMAIL_VERIFIED, f"{user.full_name} verified their email", request=request)
        notify(
            user, Notification.Type.WELCOME, "Welcome to DocVerify!",
            "Your email is verified. Upload your first document to get started.", link="/upload",
        )
        return Response(auth_response(user, request))


class ResendOTPView(APIView):
    """POST /api/auth/resend-otp/ {email}  -> new verification code."""

    permission_classes = [AllowAny]
    throttle_scope = "otp"

    def post(self, request):
        serializer = EmailSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = User.objects.filter(email__iexact=serializer.validated_data["email"], is_active=True).first()
        if user and not user.is_email_verified:
            try:
                send_otp(user, EmailOTP.Purpose.VERIFY_EMAIL)
            except OTPError as e:
                return Response({"detail": str(e)}, status=status.HTTP_429_TOO_MANY_REQUESTS)
        # Same answer either way, so nobody can probe which emails are registered.
        return Response({"message": "If this email needs verification, a new code has been sent."})


# --------------------------------------------------------------------------
# Login / logout
# --------------------------------------------------------------------------
class LoginView(APIView):
    """POST /api/auth/login/  (regular users only)"""

    permission_classes = [AllowAny]
    throttle_scope = "login"
    admin_only = False

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]

        if self.admin_only and not user.is_admin_role:
            return Response({"detail": "This account does not have admin access."}, status=status.HTTP_403_FORBIDDEN)
        if not self.admin_only and user.is_admin_role:
            return Response(
                {"detail": "Admin accounts must sign in from the admin login page.", "code": "use_admin_login"},
                status=status.HTTP_403_FORBIDDEN,
            )
        if not user.is_email_verified:
            return Response(
                {"detail": "Please verify your email before logging in.", "code": "email_not_verified",
                 "email": user.email},
                status=status.HTTP_403_FORBIDDEN,
            )
        return Response(auth_response(user, request))


class AdminLoginView(LoginView):
    """POST /api/auth/admin/login/  (admins only)"""

    admin_only = True


class LogoutView(APIView):
    """POST /api/auth/logout/ {refresh}  -> blacklists the refresh token."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            RefreshToken(request.data.get("refresh")).blacklist()
        except (TokenError, TypeError):
            pass  # already invalid: the user is logged out either way
        return Response({"message": "Logged out."})


# --------------------------------------------------------------------------
# Forgot / reset password
# --------------------------------------------------------------------------
class ForgotPasswordView(APIView):
    """POST /api/auth/forgot-password/ {email}  -> emails a reset code."""

    permission_classes = [AllowAny]
    throttle_scope = "otp"

    def post(self, request):
        serializer = EmailSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = User.objects.filter(email__iexact=serializer.validated_data["email"], is_active=True).first()
        if user:
            try:
                send_otp(user, EmailOTP.Purpose.RESET_PASSWORD)
            except OTPError as e:
                return Response({"detail": str(e)}, status=status.HTTP_429_TOO_MANY_REQUESTS)
        return Response({"message": "If an account exists for this email, a reset code has been sent."})


class ResetPasswordView(APIView):
    """POST /api/auth/reset-password/ {email, otp, new_password, confirm_password}"""

    permission_classes = [AllowAny]
    throttle_scope = "otp"

    def post(self, request):
        serializer = ResetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        user = User.objects.filter(email__iexact=data["email"], is_active=True).first()
        if user is None:
            return Response({"detail": "Invalid or expired code."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            verify_otp(user, EmailOTP.Purpose.RESET_PASSWORD, data["otp"])
        except OTPError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

        user.set_password(data["new_password"])
        # Receiving the code by email also proves the address is theirs.
        user.is_email_verified = True
        user.save(update_fields=["password", "is_email_verified"])
        logout_everywhere(user)  # whoever knew the old password is signed out
        log_activity(user, ActivityLog.Action.PASSWORD_RESET, f"{user.full_name} reset their password", request=request)
        return Response({"message": "Password updated. You can now log in."})


# --------------------------------------------------------------------------
# Profile
# --------------------------------------------------------------------------
class MeView(APIView):
    """GET / PATCH /api/auth/me/  (PATCH accepts multipart for the profile picture)"""

    permission_classes = [IsAuthenticated]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get(self, request):
        return Response(UserSerializer(request.user, context={"request": request}).data)

    def patch(self, request):
        serializer = ProfileUpdateSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        log_activity(user, ActivityLog.Action.PROFILE_UPDATED, f"{user.full_name} updated their profile", request=request)
        return Response(UserSerializer(user, context={"request": request}).data)


class ChangePasswordView(APIView):
    """POST /api/auth/change-password/"""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data["new_password"])
        request.user.save(update_fields=["password"])
        log_activity(
            request.user, ActivityLog.Action.PASSWORD_CHANGED,
            f"{request.user.full_name} changed their password", request=request,
        )
        return Response({"message": "Password changed successfully."})


# --------------------------------------------------------------------------
# Admin: users
# --------------------------------------------------------------------------
class AdminUserListView(generics.ListAPIView):
    """GET /api/admin/users/?search=&role=&is_active=&is_email_verified="""

    permission_classes = [IsAdminRole]
    serializer_class = AdminUserSerializer
    search_fields = ["full_name", "email", "phone"]
    filterset_fields = ["role", "is_active", "is_email_verified"]
    ordering_fields = ["date_joined", "full_name", "total_documents"]

    def get_queryset(self):
        return User.objects.annotate(
            total_documents=Count("documents", distinct=True),
            approved_documents=Count("documents", filter=Q(documents__status="approved"), distinct=True),
            pending_documents=Count("documents", filter=Q(documents__status="pending"), distinct=True),
        ).order_by("-date_joined")


class AdminUserStatusView(APIView):
    """PATCH /api/admin/users/<id>/status/ {is_active}  -> block / unblock a user."""

    permission_classes = [IsAdminRole]

    def patch(self, request, pk):
        user = generics.get_object_or_404(User, pk=pk)
        if user == request.user:
            return Response({"detail": "You cannot change your own status."}, status=status.HTTP_400_BAD_REQUEST)
        is_active = request.data.get("is_active")
        if not isinstance(is_active, bool):
            return Response({"detail": "is_active must be true or false."}, status=status.HTTP_400_BAD_REQUEST)
        user.is_active = is_active
        user.save(update_fields=["is_active"])
        word = "activated" if is_active else "deactivated"
        log_activity(
            request.user, ActivityLog.Action.USER_STATUS_CHANGED,
            f"{request.user.full_name} {word} {user.full_name}'s account",
            metadata={"user_id": user.id, "is_active": is_active}, request=request,
        )
        return Response({"message": f"User {word}.", "is_active": user.is_active})
