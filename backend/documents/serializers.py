from datetime import date

from django.conf import settings
from rest_framework import serializers
from payments.models import Payment
from payments import fees

from activity_logs.models import ActivityLog

from .constants import DOCUMENT_TYPE_RULES, mask_document_number, normalize_document_number
from .matching import run_checks
from .models import Document
from .validators import validate_document_file


def validate_details(document_type, attrs, partial=False):
    """Validate document number + date of birth against the rules for this type."""
    rules = DOCUMENT_TYPE_RULES[document_type]
    errors = {}

    if "document_number" in attrs or not partial:
        number = normalize_document_number(document_type, attrs.get("document_number"))
        if not number and rules["number_required"]:
            errors["document_number"] = f"{rules['number_label']} is required."
        elif number and not rules["pattern"].match(number):
            errors["document_number"] = rules["error"]
        attrs["document_number"] = number

    if "date_of_birth" in attrs or not partial:
        dob = attrs.get("date_of_birth")
        if not dob and rules["dob_required"]:
            errors["date_of_birth"] = "Date of birth is required for this document."
        elif dob and (dob >= date.today() or dob.year < 1900):
            errors["date_of_birth"] = "Enter a valid date of birth."

    if "name_on_document" in attrs:
        name = " ".join((attrs["name_on_document"] or "").split())
        if len(name) < 3:
            errors["name_on_document"] = "Enter the name exactly as printed on the document."
        attrs["name_on_document"] = name

    if errors:
        raise serializers.ValidationError(errors)
    return attrs


# --------------------------------------------------------------------------
# User side — never includes OCR data
# --------------------------------------------------------------------------
class DocumentUploadSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = ["document_type", "file", "name_on_document", "document_number", "date_of_birth"]
        extra_kwargs = {"document_number": {"required": False, "allow_blank": True},
                        "date_of_birth": {"required": False}}

    def validate_file(self, file):
        return validate_document_file(file)

    def validate(self, attrs):
        user = self.context["request"].user
        doc_type = attrs["document_type"]
        if Document.objects.filter(user=user, document_type=doc_type).exists():
            label = Document.DocumentType(doc_type).label
            raise serializers.ValidationError(
                {"document_type": f"You have already uploaded a {label}. "
                                  f"If it was rejected, use 'Reupload' on that document."}
            )
        return validate_details(doc_type, attrs)

    def create(self, validated_data):
        file = validated_data["file"]
        return Document.objects.create(
            user=self.context["request"].user,
            original_filename=file.name[:255],
            file_size=file.size,
            **validated_data,
        )


class DocumentReuploadSerializer(serializers.Serializer):
    """A new file, plus optional corrections to the typed details."""

    file = serializers.FileField()
    name_on_document = serializers.CharField(max_length=150, required=False)
    document_number = serializers.CharField(max_length=50, required=False, allow_blank=True)
    date_of_birth = serializers.DateField(required=False, allow_null=True)

    def validate_file(self, file):
        return validate_document_file(file)

    def validate(self, attrs):
        document = self.context["document"]
        if document.status != Document.Status.REJECTED:
            raise serializers.ValidationError("Only rejected documents can be reuploaded.")
        return validate_details(document.document_type, attrs, partial=True)


class UserDocumentSerializer(serializers.ModelSerializer):
    document_type_display = serializers.CharField(source="get_document_type_display", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    document_number = serializers.SerializerMethodField()
    file_type = serializers.SerializerMethodField()
    can_reupload = serializers.SerializerMethodField()
    can_delete = serializers.SerializerMethodField()
    fee = serializers.SerializerMethodField()

    class Meta:
        model = Document
        fields = [
            "id", "document_type", "document_type_display", "original_filename", "file_size", "file_type",
            "name_on_document", "document_number", "date_of_birth",
            "status", "status_display", "reject_reason", "reupload_count",
            "uploaded_at", "updated_at", "reviewed_at", "can_reupload", "can_delete","fee",
        ]
        read_only_fields = fields

    def get_document_number(self, obj):
        return mask_document_number(obj.document_type, obj.document_number)

    def get_file_type(self, obj):
        return "pdf" if obj.is_pdf else "image"

    def get_can_reupload(self, obj):
        return obj.status == Document.Status.REJECTED

    def get_can_delete(self, obj):
        has_paid = obj.payments.filter(status=Payment.Status.PAID).exists()
        return obj.status != Document.Status.APPROVED and not has_paid
        
    def get_fee(self, obj):
        return fees.get_fee(obj.document_type)  # paise, for display only


# --------------------------------------------------------------------------
# Admin side
# --------------------------------------------------------------------------
class DocumentOwnerSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    full_name = serializers.CharField()
    email = serializers.EmailField()
    phone = serializers.CharField()


class AdminDocumentListSerializer(serializers.ModelSerializer):
    user = DocumentOwnerSerializer(read_only=True)
    document_type_display = serializers.CharField(source="get_document_type_display", read_only=True)
    extracted_text_preview = serializers.SerializerMethodField()
    file_type = serializers.SerializerMethodField()
    is_low_confidence = serializers.SerializerMethodField()

    class Meta:
        model = Document
        fields = [
            "id", "user", "document_type", "document_type_display", "file_type",
            "status", "ocr_status", "ocr_confidence", "is_low_confidence", "extracted_text_preview",
            "reupload_count", "uploaded_at", "updated_at",
        ]
        read_only_fields = fields

    def get_extracted_text_preview(self, obj):
        text = " ".join(obj.extracted_text.split())
        return text[:120] + ("…" if len(text) > 120 else "")

    def get_file_type(self, obj):
        return "pdf" if obj.is_pdf else "image"

    def get_is_low_confidence(self, obj):
        return obj.ocr_confidence is not None and obj.ocr_confidence < settings.LOW_CONFIDENCE_THRESHOLD


class DocumentHistorySerializer(serializers.ModelSerializer):
    actor_name = serializers.CharField(source="actor.full_name", default="System", read_only=True)

    class Meta:
        model = ActivityLog
        fields = ["id", "action", "description", "actor_name", "actor_role", "created_at"]


class AdminDocumentDetailSerializer(AdminDocumentListSerializer):
    reviewed_by_name = serializers.CharField(source="reviewed_by.full_name", default=None, read_only=True)
    ocr_checks = serializers.SerializerMethodField()
    history = serializers.SerializerMethodField()

    class Meta(AdminDocumentListSerializer.Meta):
        fields = AdminDocumentListSerializer.Meta.fields + [
            "original_filename", "file_size", "name_on_document", "document_number", "date_of_birth",
            "extracted_text", "ocr_error", "ocr_processed_at", "ocr_checks",
            "verification_notes", "reject_reason", "reviewed_by_name", "reviewed_at", "history",
        ]
        read_only_fields = fields

    def get_ocr_checks(self, obj):
        return run_checks(obj)

    def get_history(self, obj):
        logs = obj.activity_logs.select_related("actor").order_by("-created_at")[:20]
        return DocumentHistorySerializer(logs, many=True).data


class ReviewSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=[Document.Status.APPROVED, Document.Status.REJECTED])
    verification_notes = serializers.CharField(required=False, allow_blank=True, max_length=2000)
    reject_reason = serializers.CharField(required=False, allow_blank=True, max_length=1000)

    def validate(self, attrs):
        if attrs["status"] == Document.Status.REJECTED and not attrs.get("reject_reason", "").strip():
            raise serializers.ValidationError({"reject_reason": "Please give a reason so the user knows what to fix."})
        return attrs


class NotesSerializer(serializers.Serializer):
    verification_notes = serializers.CharField(allow_blank=True, max_length=2000)
