from django.contrib import admin

from .models import ActivityLog


@admin.register(ActivityLog)
class ActivityLogAdmin(admin.ModelAdmin):
    list_display = ["created_at", "actor", "actor_role", "action", "description"]
    list_filter = ["action", "actor_role"]
    search_fields = ["description", "actor__email"]
    readonly_fields = [f.name for f in ActivityLog._meta.fields]
