import io
import shutil
import tempfile
from unittest import skipUnless

import pytesseract
from django.conf import settings
from django.core.cache import cache
from django.core.files.storage import FileSystemStorage
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image, ImageDraw, ImageFont
from rest_framework.test import APITestCase

from activity_logs.models import ActivityLog
from notifications.models import Notification
from users.models import User

from .models import Document



def tesseract_available():
    try:
        if settings.TESSERACT_CMD:
            pytesseract.pytesseract.tesseract_cmd = settings.TESSERACT_CMD
        pytesseract.get_tesseract_version()
        return True
    except Exception:
        return False


HAS_TESSERACT = tesseract_available()


def make_card_image(lines, fmt="PNG"):
    """Draw a fake ID card with clear black text."""
    img = Image.new("RGB", (1400, 800), "white")
    draw = ImageDraw.Draw(img)
    try:
        font = ImageFont.truetype("arial.ttf", 56)
    except OSError:
        font = ImageFont.load_default(size=56)
    for i, line in enumerate(lines):
        draw.text((60, 60 + i * 110), line, fill="black", font=font)
    buf = io.BytesIO()
    img.save(buf, format=fmt)
    return buf.getvalue()


PAN_LINES = ["INCOME TAX DEPARTMENT", "Name: RAHUL KUMAR", "DOB: 12/04/1998", "PAN: ABCDE1234F"]


class DocumentFlowTests(APITestCase):
    """Uploads go to a temporary folder, never to the real private_media/."""

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.temp_dir = tempfile.mkdtemp()
        field = Document._meta.get_field("file")
        cls._real_storage = field.storage
        field.storage = FileSystemStorage(location=cls.temp_dir)

    @classmethod
    def tearDownClass(cls):
        Document._meta.get_field("file").storage = cls._real_storage
        shutil.rmtree(cls.temp_dir, ignore_errors=True)
        super().tearDownClass()

    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user("rahul@example.com", "Str0ng!Pass", full_name="Rahul Kumar",
                                             is_email_verified=True)
        self.other = User.objects.create_user("other@example.com", "Str0ng!Pass", full_name="Other Person",
                                              is_email_verified=True)
        self.admin = User.objects.create_superuser("admin@example.com", "Str0ng!Pass", full_name="Admin Officer")

    def login(self, user):
        self.client.force_authenticate(user)

    def upload_pan(self, content=None, name="pan.png", **overrides):
        data = {
            "document_type": "pan",
            "file": SimpleUploadedFile(name, content or make_card_image(PAN_LINES), content_type="image/png"),
            "name_on_document": "Rahul Kumar",
            "document_number": "abcde1234f",
            "date_of_birth": "1998-04-12",
        }
        data.update(overrides)
        return self.client.post("/api/documents/upload/", data, format="multipart")

    # ---------------------------------------------------------------- upload
    def test_upload_hides_ocr_from_user_and_notifies(self):
        self.login(self.user)
        res = self.upload_pan()
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data["status"], "pending")
        self.assertEqual(res.data["document_number"], "ABCDE1234F")  # normalised to uppercase
        for hidden in ("extracted_text", "ocr_status", "ocr_confidence"):
            self.assertNotIn(hidden, res.data)

        self.assertTrue(Notification.objects.filter(user=self.user, type="document_submitted").exists())
        self.assertTrue(Notification.objects.filter(user=self.admin, type="new_submission").exists())
        self.assertTrue(ActivityLog.objects.filter(actor=self.user, action="document_uploaded").exists())

        detail = self.client.get(f"/api/documents/{res.data['id']}/").data
        self.assertNotIn("extracted_text", detail)

    @skipUnless(HAS_TESSERACT, "Tesseract not installed")
    def test_ocr_extracts_text_and_checks_fields(self):
        self.login(self.user)
        doc_id = self.upload_pan().data["id"]
        doc = Document.objects.get(pk=doc_id)
        self.assertEqual(doc.ocr_status, "success", doc.ocr_error)
        self.assertIn("ABCDE1234F", doc.extracted_text.replace(" ", ""))
        self.assertGreater(doc.ocr_confidence, 70)

        self.login(self.admin)
        detail = self.client.get(f"/api/admin/documents/{doc_id}/").data
        checks = {c["field"]: c["result"] for c in detail["ocr_checks"]}
        self.assertEqual(checks["document_number"], "match")
        self.assertEqual(checks["name_on_document"], "match")
        self.assertEqual(checks["date_of_birth"], "match")

    @skipUnless(HAS_TESSERACT, "Tesseract not installed")
    def test_pdf_upload_runs_ocr(self):
        self.login(self.user)
        pdf = make_card_image(PAN_LINES, fmt="PDF")
        res = self.upload_pan(content=pdf, name="pan.pdf")
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data["file_type"], "pdf")
        doc = Document.objects.get(pk=res.data["id"])
        self.assertEqual(doc.ocr_status, "success", doc.ocr_error)
        self.assertIn("RAHUL", doc.extracted_text.upper())

    @skipUnless(HAS_TESSERACT, "Tesseract not installed")
    def test_blank_image_marks_ocr_failed(self):
        self.login(self.user)
        blank = io.BytesIO()
        Image.new("RGB", (800, 500), "white").save(blank, format="PNG")
        res = self.upload_pan(content=blank.getvalue())
        self.assertEqual(res.status_code, 201)
        doc = Document.objects.get(pk=res.data["id"])
        self.assertEqual(doc.ocr_status, "failed")
        self.assertTrue(doc.ocr_error)

    def test_validation_errors(self):
        self.login(self.user)
        # Wrong extension
        res = self.upload_pan(content=b"hello", name="notes.txt")
        self.assertEqual(res.status_code, 400)
        self.assertIn("file", res.data)
        # Right extension, fake content
        res = self.upload_pan(content=b"not really an image", name="fake.png")
        self.assertEqual(res.status_code, 400)
        # Bad PAN format
        res = self.upload_pan(document_number="12345")
        self.assertEqual(res.status_code, 400)
        self.assertIn("document_number", res.data)
        # Too large
        with self.settings(MAX_UPLOAD_SIZE_MB=0):
            self.assertEqual(self.upload_pan().status_code, 400)

    def test_one_document_per_type(self):
        self.login(self.user)
        self.assertEqual(self.upload_pan().status_code, 201)
        res = self.upload_pan()
        self.assertEqual(res.status_code, 400)
        self.assertIn("document_type", res.data)

    # ---------------------------------------------------------------- access
    def test_file_access_owner_and_admin_only(self):
        self.login(self.user)
        doc_id = self.upload_pan().data["id"]
        res = self.client.get(f"/api/documents/{doc_id}/file/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res["Content-Type"], "image/png")

        self.login(self.other)
        self.assertEqual(self.client.get(f"/api/documents/{doc_id}/file/").status_code, 404)
        self.assertEqual(self.client.get(f"/api/documents/{doc_id}/").status_code, 404)

        self.login(self.admin)
        self.assertEqual(self.client.get(f"/api/documents/{doc_id}/file/").status_code, 200)

    def test_regular_user_cannot_use_admin_api(self):
        self.login(self.user)
        for url in ("/api/admin/dashboard/", "/api/admin/documents/", "/api/admin/users/", "/api/admin/activity-logs/"):
            self.assertEqual(self.client.get(url).status_code, 403, url)

    def test_admin_cannot_upload(self):
        self.login(self.admin)
        self.assertEqual(self.upload_pan().status_code, 403)

    # ---------------------------------------------------------------- review cycle
    def test_reject_reupload_approve_cycle(self):
        self.login(self.user)
        doc_id = self.upload_pan().data["id"]

        self.login(self.admin)
        res = self.client.post(f"/api/admin/documents/{doc_id}/review/", {"status": "rejected"})
        self.assertEqual(res.status_code, 400)  # reason required
        res = self.client.post(f"/api/admin/documents/{doc_id}/review/",
                               {"status": "rejected", "reject_reason": "Blurry image"})
        self.assertEqual(res.status_code, 200, res.data)
        self.assertTrue(Notification.objects.filter(user=self.user, type="document_rejected").exists())

        self.login(self.user)
        doc = self.client.get(f"/api/documents/{doc_id}/").data
        self.assertEqual(doc["status"], "rejected")
        self.assertEqual(doc["reject_reason"], "Blurry image")
        self.assertTrue(doc["can_reupload"])

        res = self.client.post(f"/api/documents/{doc_id}/reupload/", {
            "file": SimpleUploadedFile("pan2.png", make_card_image(PAN_LINES), content_type="image/png"),
        }, format="multipart")
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(res.data["status"], "pending")
        self.assertEqual(res.data["reupload_count"], 1)
        self.assertIsNone(res.data["reject_reason"])

        # Can't reupload while pending
        res = self.client.post(f"/api/documents/{doc_id}/reupload/", {
            "file": SimpleUploadedFile("pan3.png", make_card_image(PAN_LINES), content_type="image/png"),
        }, format="multipart")
        self.assertEqual(res.status_code, 400)

        self.login(self.admin)
        res = self.client.get("/api/admin/documents/?reuploaded=true")
        self.assertEqual(res.data["count"], 1)
        res = self.client.post(f"/api/admin/documents/{doc_id}/review/",
                               {"status": "approved", "verification_notes": "OCR matched successfully"})
        self.assertEqual(res.status_code, 200)
        # Already reviewed
        self.assertEqual(self.client.post(f"/api/admin/documents/{doc_id}/review/", {"status": "approved"}).status_code, 400)

        self.login(self.user)
        self.assertEqual(self.client.delete(f"/api/documents/{doc_id}/").status_code, 400)  # approved = locked

    def test_admin_dashboard_list_and_filters(self):
        self.login(self.user)
        self.upload_pan()
        self.client.post("/api/documents/upload/", {
            "document_type": "degree_certificate",
            "file": SimpleUploadedFile("deg.png", make_card_image(["UNIVERSITY OF DELHI", "Bachelor of Science"]),
                                       content_type="image/png"),
            "name_on_document": "Rahul Kumar",
        }, format="multipart")

        self.login(self.admin)
        stats = self.client.get("/api/admin/dashboard/").data
        self.assertEqual(stats["total_users"], 2)
        self.assertEqual(stats["total_documents"], 2)
        self.assertEqual(stats["pending_documents"], 2)
        self.assertEqual(len(stats["review_queue"]), 2)

        res = self.client.get("/api/admin/documents/?search=rahul&document_type=pan")
        self.assertEqual(res.data["count"], 1)
        self.assertIn("extracted_text_preview", res.data["results"][0])
        self.assertEqual(self.client.get("/api/admin/documents/?status=approved").data["count"], 0)
        self.assertEqual(self.client.get("/api/admin/documents/?page_size=1").data["total_pages"], 2)

        users = self.client.get("/api/admin/users/?role=user").data
        self.assertEqual(users["count"], 2)

        logs = self.client.get("/api/admin/activity-logs/?actor_role=user").data
        self.assertGreaterEqual(logs["count"], 2)

    def test_delete_removes_file(self):
        self.login(self.user)
        doc_id = self.upload_pan().data["id"]
        doc = Document.objects.get(pk=doc_id)
        storage, name = doc.file.storage, doc.file.name
        self.assertTrue(storage.exists(name))
        self.assertEqual(self.client.delete(f"/api/documents/{doc_id}/").status_code, 204)
        self.assertFalse(storage.exists(name))
