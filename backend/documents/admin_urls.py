from django.urls import path

from . import admin_views as views

# Mounted at /api/admin/
urlpatterns = [
    path("dashboard/", views.AdminDashboardView.as_view(), name="admin-dashboard"),
    path("documents/", views.AdminDocumentListView.as_view(), name="admin-documents"),
    path("documents/<int:pk>/", views.AdminDocumentDetailView.as_view(), name="admin-document-detail"),
    path("documents/<int:pk>/review/", views.AdminDocumentReviewView.as_view(), name="admin-document-review"),
    path("documents/<int:pk>/notes/", views.AdminDocumentNotesView.as_view(), name="admin-document-notes"),
    path("documents/<int:pk>/rerun-ocr/", views.AdminRerunOCRView.as_view(), name="admin-document-rerun-ocr"),
]
