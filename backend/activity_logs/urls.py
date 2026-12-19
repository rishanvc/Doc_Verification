from django.urls import path

from . import views

# Mounted at /api/activity/
urlpatterns = [
    path("", views.MyActivityView.as_view(), name="my-activity"),
]
