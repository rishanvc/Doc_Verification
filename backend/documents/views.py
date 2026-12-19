"""User-side document APIs (mounted at /api/documents/)."""

import mimetypes

from django.db import IntegrityError, transaction
from django.db.models import Count, Q
from django.http import FileResponse, Http404
from rest_framework import generics, status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from activity_logs.models import ActivityLog
from activity_logs.services import log_activity
from notifications.models import Notification
from notifications.services import notify, notify_admins
from users.permissions import IsRegularUser
from payments.models import Payment

from .constants import public_type_list
from .models import Document
from .ocr import run_ocr
from .serializers import DocumentReuploadSerializer, DocumentUploadSerializer, UserDocumentSerializer


class DocumentTypesView(APIView):
    """GET /api/documents/types/  -> the types and their field rules (drives the upload form)."""

    def get(self, request):
        return Response(public_type_list())


class DocumentUploadView(APIView):
    """POST /api/documents/upload/  (multipart: document_type, file, name_on_document, document_number, date_of_birth)"""

    permission_classes = [IsRegularUser]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        serializer = DocumentUploadSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        try:
            with transaction.atomic():
                document = serializer.save()
        except IntegrityError:
            return Response(
                {"document_type": ["You have already uploaded this document type."]},
                status=status.HTTP_400_BAD_REQUEST,
            )

        run_ocr(document)  # extract text for the admin right away

        label = document.get_document_type_display()
        log_activity(
            request.user, ActivityLog.Action.DOCUMENT_UPLOADED,
            f"{request.user.full_name} uploaded {label}", document=document, request=request,
        )
        notify(
            request.user, Notification.Type.DOCUMENT_SUBMITTED, f"{label} uploaded — payment needed",
            f"Pay the verification fee to send your {label} for review.", link=f"/documents/{document.id}",
        )
        # Admins are notified only after the payment is verified (payments app).
        return Response(UserDocumentSerializer(document).data, status=status.HTTP_201_CREATED)


class DocumentListView(generics.ListAPIView):
    """GET /api/documents/list/?status=pending&page=1"""

    permission_classes = [IsRegularUser]
    serializer_class = UserDocumentSerializer
    filterset_fields = ["status", "document_type"]
    search_fields = ["document_type", "original_filename"]
    ordering_fields = ["uploaded_at", "updated_at", "status"]

    def get_queryset(self):
        return Document.objects.filter(user=self.request.user)


class DocumentSummaryView(APIView):
    """GET /api/documents/summary/  -> counts for the user dashboard."""

    permission_classes = [IsRegularUser]

    def get(self, request):
        counts = Document.objects.filter(user=request.user).aggregate(
            total=Count("id"),
            pending=Count("id", filter=Q(status=Document.Status.PENDING)),
            approved=Count("id", filter=Q(status=Document.Status.APPROVED)),
            rejected=Count("id", filter=Q(status=Document.Status.REJECTED)),
        )
        uploaded = set(Document.objects.filter(user=request.user).values_list("document_type", flat=True))
        counts["remaining_types"] = [
            {"value": v, "label": l} for v, l in Document.DocumentType.choices if v not in uploaded
        ]
        return Response(counts)


class DocumentDetailView(generics.RetrieveDestroyAPIView):
    """GET / DELETE /api/documents/<id>/  (delete is not allowed once approved)"""

    permission_classes = [IsRegularUser]
    serializer_class = UserDocumentSerializer

    def get_queryset(self):
        return Document.objects.filter(user=self.request.user)

    def destroy(self, request, *args, **kwargs):
        document = self.get_object()
        if document.status == Document.Status.APPROVED:
            return Response({"detail": "Approved documents cannot be deleted."}, status=status.HTTP_400_BAD_REQUEST)
        if document.payments.filter(status=Payment.Status.PAID).exists():
            return Response({"detail": "This document has been paid for, so it can't be deleted."},
                            status=status.HTTP_400_BAD_REQUEST)
        label = document.get_document_type_display()
        log_activity(
            request.user, ActivityLog.Action.DOCUMENT_DELETED, f"{request.user.full_name} deleted {label}",
            metadata={"document_type": document.document_type}, request=request,
        )
        document.delete()  # the file is removed by the post_delete signal
        return Response(status=status.HTTP_204_NO_CONTENT)


class DocumentReuploadView(APIView):
    """POST /api/documents/<id>/reupload/  -> replace a rejected document; OCR runs again."""

    permission_classes = [IsRegularUser]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, pk):
        document = generics.get_object_or_404(Document, pk=pk, user=request.user)
        serializer = DocumentReuploadSerializer(data=request.data, context={"document": document})
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        old_file = document.file
        new_file = data.pop("file")
        for field, value in data.items():  # optional corrections to name / number / DOB
            setattr(document, field, value)

        document.file = new_file
        document.original_filename = new_file.name[:255]
        document.file_size = new_file.size
        # Reset everything about the previous attempt
        document.status = Document.Status.PENDING
        document.reject_reason = None
        document.verification_notes = None
        document.reviewed_by = None
        document.reviewed_at = None
        document.extracted_text = ""
        document.ocr_status = Document.OCRStatus.PENDING
        document.ocr_confidence = None
        document.ocr_error = ""
        document.reupload_count += 1
        document.save()
        old_file.storage.delete(old_file.name)

        run_ocr(document)

        label = document.get_document_type_display()
        log_activity(
            request.user, ActivityLog.Action.DOCUMENT_REUPLOADED,
            f"{request.user.full_name} reuploaded {label} (attempt {document.reupload_count + 1})",
            document=document, request=request,
        )
        notify(
            request.user, Notification.Type.DOCUMENT_SUBMITTED, f"{label} resubmitted",
            f"Your new {label} was uploaded and is waiting for verification.", link=f"/documents/{document.id}",
        )
        notify_admins(
            Notification.Type.NEW_SUBMISSION, "Document reuploaded",
            f"{request.user.full_name} reuploaded {label}.", link=f"/admin/documents/{document.id}",
        )
        return Response(UserDocumentSerializer(document).data)


class DocumentFileView(APIView):
    """GET /api/documents/<id>/file/  -> streams the file to its owner or an admin only."""

    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        document = generics.get_object_or_404(Document, pk=pk)
        if not request.user.is_admin_role and document.user_id != request.user.id:
            raise Http404  # don't reveal that the document exists
        try:
            handle = document.file.open("rb")
        except FileNotFoundError:
            raise Http404("File is missing from storage.")
        content_type = mimetypes.guess_type(document.file.name)[0] or "application/octet-stream"
        response = FileResponse(
            handle,
            content_type=content_type,
            as_attachment=request.query_params.get("download") == "1",
            filename=document.original_filename or document.file.name.rsplit("/", 1)[-1],
        )
        response["Cache-Control"] = "private, no-store"
        return response
