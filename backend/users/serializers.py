from django.conf import settings
from django.contrib.auth import authenticate, password_validation
from rest_framework import serializers

from .models import User

MAX_AVATAR_MB = 2


class UserSerializer(serializers.ModelSerializer):
    """What the frontend knows about the logged-in user."""

    class Meta:
        model = User
        fields = [
            "id", "email", "full_name", "phone", "profile_picture",
            "role", "is_email_verified", "date_joined",
        ]
        read_only_fields = fields


class RegisterSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)
    confirm_password = serializers.CharField(write_only=True)

    def validate_full_name(self, value):
        value = " ".join(value.split())
        if len(value) < 3:
            raise serializers.ValidationError("Please enter your full name.")
        return value

    def validate_email(self, value):
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("An account with this email already exists. Please log in.")
        return value

    def validate(self, attrs):
        if attrs["password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        candidate = User(email=attrs["email"], full_name=attrs["full_name"])
        password_validation.validate_password(attrs["password"], user=candidate)
        return attrs

    def create(self, validated_data):
        validated_data.pop("confirm_password")
        return User.objects.create_user(**validated_data)


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        email = attrs["email"].strip().lower()
        user = authenticate(self.context.get("request"), email=email, password=attrs["password"])
        if user is None:
            # Could be a wrong password OR a deactivated account; don't reveal which.
            raise serializers.ValidationError("Invalid email or password.")
        attrs["user"] = user
        return attrs


class EmailSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        return value.strip().lower()


class VerifyOTPSerializer(EmailSerializer):
    otp = serializers.RegexField(r"^\d{6}$", error_messages={"invalid": "Enter the 6-digit code."})


class ResetPasswordSerializer(VerifyOTPSerializer):
    new_password = serializers.CharField(write_only=True)
    confirm_password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        if attrs["new_password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        password_validation.validate_password(attrs["new_password"])
        return attrs


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True)
    confirm_password = serializers.CharField(write_only=True)

    def validate_current_password(self, value):
        if not self.context["request"].user.check_password(value):
            raise serializers.ValidationError("Current password is incorrect.")
        return value

    def validate(self, attrs):
        if attrs["new_password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        if attrs["new_password"] == attrs["current_password"]:
            raise serializers.ValidationError({"new_password": "New password must be different from the current one."})
        password_validation.validate_password(attrs["new_password"], user=self.context["request"].user)
        return attrs


class ProfileUpdateSerializer(serializers.ModelSerializer):
    remove_picture = serializers.BooleanField(write_only=True, required=False, default=False)

    class Meta:
        model = User
        fields = ["full_name", "phone", "profile_picture", "remove_picture"]

    def validate_full_name(self, value):
        value = " ".join(value.split())
        if len(value) < 3:
            raise serializers.ValidationError("Please enter your full name.")
        return value

    def validate_phone(self, value):
        value = value.strip().replace(" ", "")
        if value and not value.lstrip("+").isdigit():
            raise serializers.ValidationError("Phone number can only contain digits.")
        if value and not 10 <= len(value.lstrip("+")) <= 13:
            raise serializers.ValidationError("Enter a valid phone number.")
        return value

    def validate_profile_picture(self, value):
        if value and value.size > MAX_AVATAR_MB * 1024 * 1024:
            raise serializers.ValidationError(f"Profile picture must be under {MAX_AVATAR_MB} MB.")
        return value

    def update(self, instance, validated_data):
        remove = validated_data.pop("remove_picture", False)
        new_picture = validated_data.get("profile_picture")
        if (remove or new_picture) and instance.profile_picture:
            instance.profile_picture.delete(save=False)
        if remove and not new_picture:
            instance.profile_picture = None
        return super().update(instance, validated_data)


class AdminUserSerializer(serializers.ModelSerializer):
    """User row for the admin Users page, with document counts."""

    total_documents = serializers.IntegerField(read_only=True)
    approved_documents = serializers.IntegerField(read_only=True)
    pending_documents = serializers.IntegerField(read_only=True)

    class Meta:
        model = User
        fields = [
            "id", "email", "full_name", "phone", "profile_picture", "role",
            "is_email_verified", "is_active", "date_joined", "last_login",
            "total_documents", "approved_documents", "pending_documents",
        ]
        read_only_fields = fields
