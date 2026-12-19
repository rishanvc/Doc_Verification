from django.contrib import admin

from .models import Document


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = ["id", "user", "document_type", "status", "ocr_status", "ocr_confidence", "reupload_count", "uploaded_at"]
    list_filter = ["status", "ocr_status", "document_type"]
    search_fields = ["user__email", "user__full_name", "document_number", "name_on_document"]
    readonly_fields = ["uploaded_at", "updated_at", "ocr_processed_at", "reviewed_at"]
    raw_id_fields = ["user", "reviewed_by"]
