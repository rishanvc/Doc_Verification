from django.urls import path

from . import views

# Mounted at /api/admin/
urlpatterns = [
    path("users/", views.AdminUserListView.as_view(), name="admin-users"),
    path("users/<int:pk>/status/", views.AdminUserStatusView.as_view(), name="admin-user-status"),
]
