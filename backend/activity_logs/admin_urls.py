from django.urls import path

from . import views

# Mounted at /api/admin/
urlpatterns = [
    path("activity-logs/", views.AdminActivityLogView.as_view(), name="admin-activity-logs"),
    path("activity-logs/actions/", views.ActivityActionsView.as_view(), name="admin-activity-actions"),
]
