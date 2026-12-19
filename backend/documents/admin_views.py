"""Admin-side document APIs (mounted at /api/admin/)."""

from django.conf import settings
from django.contrib.auth import get_user_model
from django.db.models import Count, Q
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from activity_logs.models import ActivityLog
from activity_logs.serializers import ActivityLogSerializer
from activity_logs.services import log_activity
from notifications.models import Notification
from notifications.services import notify
from users.permissions import IsAdminRole

from .filters import AdminDocumentFilter
from .models import Document
from .ocr import run_ocr
from .serializers import (
    AdminDocumentDetailSerializer,
    AdminDocumentListSerializer,
    NotesSerializer,
    ReviewSerializer,
)

User = get_user_model()


class AdminDashboardView(APIView):
    """GET /api/admin/dashboard/"""

    permission_classes = [IsAdminRole]

    def get(self, request):
        low = settings.LOW_CONFIDENCE_THRESHOLD
        S, O = Document.Status, Document.OCRStatus
        stats = Document.objects.aggregate(
            total_documents=Count("id"),
            pending_documents=Count("id", filter=Q(status=S.PENDING)),
            approved_documents=Count("id", filter=Q(status=S.APPROVED)),
            rejected_documents=Count("id", filter=Q(status=S.REJECTED)),
            ocr_processed=Count("id", filter=Q(ocr_status=O.SUCCESS)),
            ocr_failed=Count("id", filter=Q(ocr_status=O.FAILED)),
            low_confidence=Count("id", filter=Q(ocr_status=O.SUCCESS, ocr_confidence__lt=low)),
            reuploaded=Count("id", filter=Q(reupload_count__gt=0)),
        )
        stats["total_users"] = User.objects.filter(role=User.Role.USER).count()

        by_type = dict(Document.objects.values_list("document_type").annotate(c=Count("id")))
        stats["documents_by_type"] = [
            {"type": value, "label": label, "count": by_type.get(value, 0)}
            for value, label in Document.DocumentType.choices
        ]
        recent = Document.objects.select_related("user").filter(status=S.PENDING).order_by("uploaded_at")[:5]
        stats["review_queue"] = AdminDocumentListSerializer(recent, many=True).data
        logs = ActivityLog.objects.select_related("actor", "document")[:8]
        stats["recent_activity"] = ActivityLogSerializer(logs, many=True).data
        return Response(stats)


class AdminDocumentListView(generics.ListAPIView):
    """GET /api/admin/documents/?search=&status=&ocr_status=&document_type=&low_confidence=&reuploaded=&ordering="""

    permission_classes = [IsAdminRole]
    serializer_class = AdminDocumentListSerializer
    filterset_class = AdminDocumentFilter
    search_fields = ["user__full_name", "user__email", "document_type", "document_number", "name_on_document"]
    ordering_fields = ["uploaded_at", "updated_at", "ocr_confidence", "status"]
    ordering = ["-uploaded_at"]

    def get_queryset(self):
        return Document.objects.select_related("user")


class AdminDocumentDetailView(generics.RetrieveAPIView):
    """GET /api/admin/documents/<id>/"""

    permission_classes = [IsAdminRole]
    serializer_class = AdminDocumentDetailSerializer
    queryset = Document.objects.select_related("user", "reviewed_by")


class AdminDocumentReviewView(APIView):
    """POST /api/admin/documents/<id>/review/ {status, verification_notes, reject_reason}"""

    permission_classes = [IsAdminRole]

    def post(self, request, pk):
        document = generics.get_object_or_404(Document.objects.select_related("user"), pk=pk)
        if document.status != Document.Status.PENDING:
            return Response(
                {"detail": f"This document is already {document.status}."}, status=status.HTTP_400_BAD_REQUEST
            )
        serializer = ReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        document.status = data["status"]
        document.verification_notes = data.get("verification_notes") or document.verification_notes
        document.reject_reason = data.get("reject_reason", "").strip() if data["status"] == "rejected" else None
        document.reviewed_by = request.user
        document.reviewed_at = timezone.now()
        document.save()

        owner, label = document.user, document.get_document_type_display()
        link = f"/documents/{document.id}"
        if document.status == Document.Status.APPROVED:
            log_activity(
                request.user, ActivityLog.Action.DOCUMENT_APPROVED,
                f"{request.user.full_name} approved {owner.full_name}'s {label}", document=document, request=request,
            )
            notify(owner, Notification.Type.DOCUMENT_APPROVED, f"{label} approved",
                   f"Your {label} has been verified and approved.", link=link)
        else:
            log_activity(
                request.user, ActivityLog.Action.DOCUMENT_REJECTED,
                f"{request.user.full_name} rejected {owner.full_name}'s {label}: {document.reject_reason}",
                document=document, metadata={"reason": document.reject_reason}, request=request,
            )
            notify(owner, Notification.Type.DOCUMENT_REJECTED, f"{label} rejected — please reupload",
                   f"Reason: {document.reject_reason}", link=link)

        return Response(AdminDocumentDetailSerializer(document).data)


class AdminDocumentNotesView(APIView):
    """PATCH /api/admin/documents/<id>/notes/ {verification_notes}  -> internal remarks, any status."""

    permission_classes = [IsAdminRole]

    def patch(self, request, pk):
        document = generics.get_object_or_404(Document.objects.select_related("user"), pk=pk)
        serializer = NotesSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        document.verification_notes = serializer.validated_data["verification_notes"]
        document.save(update_fields=["verification_notes", "updated_at"])
        log_activity(
            request.user, ActivityLog.Action.REMARKS_ADDED,
            f"{request.user.full_name} added remarks on {document.user.full_name}'s {document.get_document_type_display()}",
            document=document, request=request,
        )
        return Response(AdminDocumentDetailSerializer(document).data)


class AdminRerunOCRView(APIView):
    """POST /api/admin/documents/<id>/rerun-ocr/"""

    permission_classes = [IsAdminRole]

    def post(self, request, pk):
        document = generics.get_object_or_404(Document.objects.select_related("user"), pk=pk)
        run_ocr(document)
        log_activity(
            request.user, ActivityLog.Action.OCR_RERUN,
            f"{request.user.full_name} re-ran OCR on {document.user.full_name}'s {document.get_document_type_display()}",
            document=document, metadata={"ocr_status": document.ocr_status, "confidence": document.ocr_confidence},
            request=request,
        )
        return Response(AdminDocumentDetailSerializer(document).data)
