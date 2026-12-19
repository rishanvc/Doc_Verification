from .models import ActivityLog


def _client_ip(request):
    if request is None:
        return None
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR")


def log_activity(actor, action, description, document=None, metadata=None, request=None):
    """Write one line to the audit trail. Never raises, so logging can't break a request."""
    try:
        return ActivityLog.objects.create(
            actor=actor,
            actor_role=getattr(actor, "role", "") or "",
            action=action,
            description=description,
            document=document,
            metadata=metadata or {},
            ip_address=_client_ip(request),
        )
    except Exception:  # pragma: no cover - logging must never break the main action
        import logging

        logging.getLogger(__name__).exception("Could not write activity log")
        return None
