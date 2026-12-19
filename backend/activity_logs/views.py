import django_filters
from rest_framework import generics
from rest_framework.response import Response

from users.permissions import IsAdminRole

from .models import ActivityLog
from .serializers import ActivityLogSerializer, MyActivitySerializer


class MyActivityView(generics.ListAPIView):
    """GET /api/activity/  -> the logged-in user's own activity."""

    serializer_class = MyActivitySerializer

    def get_queryset(self):
        return ActivityLog.objects.filter(actor=self.request.user)


class ActivityLogFilter(django_filters.FilterSet):
    date_from = django_filters.DateFilter(field_name="created_at", lookup_expr="date__gte")
    date_to = django_filters.DateFilter(field_name="created_at", lookup_expr="date__lte")

    class Meta:
        model = ActivityLog
        fields = ["actor_role", "action", "document"]


class AdminActivityLogView(generics.ListAPIView):
    """GET /api/admin/activity-logs/?actor_role=admin&action=document_approved&search=&date_from="""

    permission_classes = [IsAdminRole]
    serializer_class = ActivityLogSerializer
    filterset_class = ActivityLogFilter
    search_fields = ["description", "actor__full_name", "actor__email"]

    def get_queryset(self):
        return ActivityLog.objects.select_related("actor")


class ActivityActionsView(generics.GenericAPIView):
    """GET /api/admin/activity-logs/actions/  -> list of action values for the filter dropdown."""

    permission_classes = [IsAdminRole]
    pagination_class = None

    def get(self, request):
        return Response([{"value": v, "label": l} for v, l in ActivityLog.Action.choices])
