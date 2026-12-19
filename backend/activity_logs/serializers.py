from rest_framework import serializers

from .models import ActivityLog


class ActivityLogSerializer(serializers.ModelSerializer):
    actor_name = serializers.CharField(source="actor.full_name", default="System", read_only=True)
    actor_email = serializers.CharField(source="actor.email", default="", read_only=True)
    action_display = serializers.CharField(source="get_action_display", read_only=True)

    class Meta:
        model = ActivityLog
        fields = [
            "id", "action", "action_display", "description", "actor_name", "actor_email", "actor_role",
            "document", "metadata", "ip_address", "created_at",
        ]
        read_only_fields = fields


class MyActivitySerializer(serializers.ModelSerializer):
    """For a user's own history: no IP or internal metadata."""

    action_display = serializers.CharField(source="get_action_display", read_only=True)

    class Meta:
        model = ActivityLog
        fields = ["id", "action", "action_display", "description", "document", "created_at"]
        read_only_fields = fields
