from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Notification
from .serializers import NotificationSerializer


class NotificationListView(generics.ListAPIView):
    """GET /api/notifications/?is_read=false&page=1"""

    serializer_class = NotificationSerializer
    filterset_fields = ["is_read", "type"]

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user)


class UnreadCountView(APIView):
    """GET /api/notifications/unread-count/  -> polled by the bell icon."""

    def get(self, request):
        return Response({"unread": Notification.objects.filter(user=request.user, is_read=False).count()})


class MarkReadView(APIView):
    """POST /api/notifications/<id>/read/"""

    def post(self, request, pk):
        updated = Notification.objects.filter(pk=pk, user=request.user).update(is_read=True)
        if not updated:
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
        return Response({"message": "Marked as read."})


class MarkAllReadView(APIView):
    """POST /api/notifications/read-all/"""

    def post(self, request):
        count = Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return Response({"message": f"{count} notification(s) marked as read."})


class ClearReadView(APIView):
    """DELETE /api/notifications/clear/  -> delete notifications already read."""

    def delete(self, request):
        Notification.objects.filter(user=request.user, is_read=True).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
