import django_filters
from django.conf import settings

from .models import Document


class AdminDocumentFilter(django_filters.FilterSet):
    """?status=pending&ocr_status=failed&document_type=pan&low_confidence=true&reuploaded=true"""

    low_confidence = django_filters.BooleanFilter(method="filter_low_confidence")
    reuploaded = django_filters.BooleanFilter(method="filter_reuploaded")
    uploaded_after = django_filters.DateFilter(field_name="uploaded_at", lookup_expr="date__gte")
    uploaded_before = django_filters.DateFilter(field_name="uploaded_at", lookup_expr="date__lte")

    class Meta:
        model = Document
        fields = ["status", "ocr_status", "document_type"]

    def filter_low_confidence(self, queryset, name, value):
        low = {"ocr_status": Document.OCRStatus.SUCCESS, "ocr_confidence__lt": settings.LOW_CONFIDENCE_THRESHOLD}
        return queryset.filter(**low) if value else queryset.exclude(**low)

    def filter_reuploaded(self, queryset, name, value):
        return queryset.filter(reupload_count__gt=0) if value else queryset.filter(reupload_count=0)
