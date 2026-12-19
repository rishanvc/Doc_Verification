from django.urls import path

from . import views

# Mounted at /api/notifications/
urlpatterns = [
    path("", views.NotificationListView.as_view(), name="notifications"),
    path("unread-count/", views.UnreadCountView.as_view(), name="notifications-unread-count"),
    path("read-all/", views.MarkAllReadView.as_view(), name="notifications-read-all"),
    path("clear/", views.ClearReadView.as_view(), name="notifications-clear"),
    path("<int:pk>/read/", views.MarkReadView.as_view(), name="notification-read"),
]
