from django.urls import path

from . import views

# Mounted at /api/documents/
urlpatterns = [
    path("types/", views.DocumentTypesView.as_view(), name="document-types"),
    path("upload/", views.DocumentUploadView.as_view(), name="document-upload"),
    path("list/", views.DocumentListView.as_view(), name="document-list"),
    path("summary/", views.DocumentSummaryView.as_view(), name="document-summary"),
    path("<int:pk>/", views.DocumentDetailView.as_view(), name="document-detail"),
    path("<int:pk>/reupload/", views.DocumentReuploadView.as_view(), name="document-reupload"),
    path("<int:pk>/file/", views.DocumentFileView.as_view(), name="document-file"),
]
