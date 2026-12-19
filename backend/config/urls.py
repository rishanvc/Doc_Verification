from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def health(request):
    return JsonResponse({"status": "ok"})


admin.site.site_header = "DocVerify Administration"

urlpatterns = [
    path("django-admin/", admin.site.urls),
    path("api/health/", health),
    path("api/auth/", include("users.urls")),
    path("api/documents/", include("documents.urls")),
    path("api/notifications/", include("notifications.urls")),
    path("api/activity/", include("activity_logs.urls")),
    path("api/payments/", include("payments.urls")),
    # Admin (verification officer) APIs
    path("api/admin/", include("documents.admin_urls")),
    path("api/admin/", include("users.admin_urls")),
    path("api/admin/", include("activity_logs.admin_urls")),
]

if settings.DEBUG:
    # Only public media (profile pictures). Identity documents are in private_media/.
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
