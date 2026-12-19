import re

from django.core import mail
from django.core.cache import cache
from rest_framework.test import APITestCase

from .models import User

PASSWORD = "Str0ng!Passw0rd"


def code_from_last_email():
    return re.search(r"\b(\d{6})\b", mail.outbox[-1].body).group(1)


class AuthFlowTests(APITestCase):
    def setUp(self):
        cache.clear()  # reset rate limits between tests

    def register(self, email="rahul@example.com"):
        return self.client.post("/api/auth/register/", {
            "full_name": "Rahul Kumar", "email": email,
            "password": PASSWORD, "confirm_password": PASSWORD,
        })

    def test_register_verify_login(self):
        res = self.register("Rahul@Example.com")
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(len(mail.outbox), 1)
        user = User.objects.get(email="rahul@example.com")  # stored lowercase
        self.assertFalse(user.is_email_verified)

        # Can't log in before verifying
        res = self.client.post("/api/auth/login/", {"email": "rahul@example.com", "password": PASSWORD})
        self.assertEqual(res.status_code, 403)
        self.assertEqual(res.data["code"], "email_not_verified")

        # Wrong code is counted
        res = self.client.post("/api/auth/verify-email/", {"email": "rahul@example.com", "otp": "000000"})
        if code_from_last_email() != "000000":
            self.assertEqual(res.status_code, 400)
            self.assertIn("attempt", res.data["detail"])

        res = self.client.post("/api/auth/verify-email/", {"email": "rahul@example.com", "otp": code_from_last_email()})
        self.assertEqual(res.status_code, 200, res.data)
        self.assertIn("access", res.data)
        self.assertTrue(res.data["user"]["is_email_verified"])

        res = self.client.post("/api/auth/login/", {"email": "rahul@example.com", "password": PASSWORD})
        self.assertEqual(res.status_code, 200)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")
        self.assertEqual(self.client.get("/api/auth/me/").data["email"], "rahul@example.com")
        # Welcome notification was created
        self.assertEqual(self.client.get("/api/notifications/unread-count/").data["unread"], 1)

    def test_duplicate_email_and_weak_password(self):
        self.register()
        self.assertEqual(self.register().status_code, 400)
        res = self.client.post("/api/auth/register/", {
            "full_name": "Test User", "email": "x@example.com", "password": "12345678", "confirm_password": "12345678",
        })
        self.assertEqual(res.status_code, 400)
        self.assertIn("password", str(res.data).lower())

    def test_resend_cooldown(self):
        self.register()
        res = self.client.post("/api/auth/resend-otp/", {"email": "rahul@example.com"})
        self.assertEqual(res.status_code, 429)  # within 60 s of the first code

    def test_admin_and_user_logins_are_separate(self):
        User.objects.create_user("user@example.com", PASSWORD, full_name="Normal User", is_email_verified=True)
        User.objects.create_superuser("admin@example.com", PASSWORD, full_name="Admin Person")

        res = self.client.post("/api/auth/admin/login/", {"email": "user@example.com", "password": PASSWORD})
        self.assertEqual(res.status_code, 403)
        res = self.client.post("/api/auth/login/", {"email": "admin@example.com", "password": PASSWORD})
        self.assertEqual(res.status_code, 403)
        self.assertEqual(res.data["code"], "use_admin_login")
        res = self.client.post("/api/auth/admin/login/", {"email": "admin@example.com", "password": PASSWORD})
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["user"]["role"], "admin")

    def test_wrong_password(self):
        User.objects.create_user("user@example.com", PASSWORD, full_name="Normal User", is_email_verified=True)
        res = self.client.post("/api/auth/login/", {"email": "user@example.com", "password": "wrong"})
        self.assertEqual(res.status_code, 400)

    def test_forgot_and_reset_password(self):
        User.objects.create_user("user@example.com", PASSWORD, full_name="Normal User", is_email_verified=True)
        old_session = self.client.post("/api/auth/login/", {"email": "user@example.com", "password": PASSWORD}).data
        res = self.client.post("/api/auth/forgot-password/", {"email": "user@example.com"})
        self.assertEqual(res.status_code, 200)
        # Unknown email gets the same answer
        res = self.client.post("/api/auth/forgot-password/", {"email": "nobody@example.com"})
        self.assertEqual(res.status_code, 200)

        new = "N3w!Passw0rd#"
        res = self.client.post("/api/auth/reset-password/", {
            "email": "user@example.com", "otp": code_from_last_email(),
            "new_password": new, "confirm_password": new,
        })
        self.assertEqual(res.status_code, 200, res.data)
        res = self.client.post("/api/auth/login/", {"email": "user@example.com", "password": new})
        self.assertEqual(res.status_code, 200)
        # Sessions from before the reset are ended
        res = self.client.post("/api/auth/token/refresh/", {"refresh": old_session["refresh"]})
        self.assertEqual(res.status_code, 401)

    def test_change_password_and_logout(self):
        User.objects.create_user("user@example.com", PASSWORD, full_name="Normal User", is_email_verified=True)
        tokens = self.client.post("/api/auth/login/", {"email": "user@example.com", "password": PASSWORD}).data
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")

        res = self.client.post("/api/auth/change-password/", {
            "current_password": "wrong", "new_password": "N3w!Passw0rd#", "confirm_password": "N3w!Passw0rd#",
        })
        self.assertEqual(res.status_code, 400)
        res = self.client.post("/api/auth/change-password/", {
            "current_password": PASSWORD, "new_password": "N3w!Passw0rd#", "confirm_password": "N3w!Passw0rd#",
        })
        self.assertEqual(res.status_code, 200)

        self.client.post("/api/auth/logout/", {"refresh": tokens["refresh"]})
        res = self.client.post("/api/auth/token/refresh/", {"refresh": tokens["refresh"]})
        self.assertEqual(res.status_code, 401)  # refresh token was blacklisted

    def test_profile_update(self):
        User.objects.create_user("user@example.com", PASSWORD, full_name="Normal User", is_email_verified=True)
        tokens = self.client.post("/api/auth/login/", {"email": "user@example.com", "password": PASSWORD}).data
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")
        res = self.client.patch("/api/auth/me/", {"full_name": "  New   Name ", "phone": "98765 43210"}, format="json")
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(res.data["full_name"], "New Name")
        self.assertEqual(res.data["phone"], "9876543210")
