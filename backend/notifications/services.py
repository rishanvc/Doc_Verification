from django.contrib.auth import get_user_model

from .models import Notification


def notify(user, type, title, message, link=""):
    return Notification.objects.create(user=user, type=type, title=title, message=message, link=link)


def notify_admins(type, title, message, link=""):
    """Send the same notification to every active admin."""
    User = get_user_model()
    admins = User.objects.filter(role=User.Role.ADMIN, is_active=True)
    Notification.objects.bulk_create(
        [Notification(user=a, type=type, title=title, message=message, link=link) for a in admins]
    )
