from django.contrib import admin
from django.utils.html import format_html
from django.urls import reverse
from django.utils.safestring import mark_safe

from .models import Monitor, MonitorCheck, MonitorAlert


@admin.register(Monitor)
class MonitorAdmin(admin.ModelAdmin):
    list_display = [
        "name",
        "url",
        "status",
        "is_active",
        "last_check",
        "uptime_percentage",
        "average_response_time",
    ]
    list_filter = ["status", "is_active", "scheme", "method", "created_at"]
    search_fields = ["name", "url", "host"]
    readonly_fields = [
        "id",
        "status",
        "last_check",
        "last_success",
        "last_failure",
        "created_at",
        "updated_at",
        "uptime_link",
    ]
    fieldsets = (
        (None, {
            "fields": ("organization_id", "name", "url", "is_active")
        }),
        ("Request Configuration", {
            "fields": ("method", "scheme", "host", "port", "path", "query", "headers", "body", "timeout")
        }),
        ("Monitoring Settings", {
            "fields": ("interval", "failure_threshold", "success_threshold")
        }),
        ("Alert Configuration", {
            "fields": ("alert_on_failure", "alert_on_recovery", "alert_emails")
        }),
        ("Status Information", {
            "fields": ("status", "last_check", "last_success", "last_failure", "uptime_link")
        }),
        ("Timestamps", {
            "fields": ("created_at", "updated_at")
        }),
    )

    def uptime_link(self, obj):
        url = reverse("admin:uptime_monitor_changelist")
        return format_html('<a href="{}">View Uptime</a>', url)
    uptime_link.short_description = "Uptime"

    def uptime_percentage(self, obj):
        from .models import MonitorStatus
        return f"{MonitorStatus(obj).uptime_percentage:.1f}%"
    uptime_percentage.short_description = "Uptime %"

    def average_response_time(self, obj):
        from .models import MonitorStatus
        avg_time = MonitorStatus(obj).average_response_time
        return f"{avg_time:.0f}ms" if avg_time else "N/A"
    average_response_time.short_description = "Avg Response Time"


@admin.register(MonitorCheck)
class MonitorCheckAdmin(admin.ModelAdmin):
    list_display = [
        "monitor",
        "status",
        "response_time",
        "status_code",
        "checked_at",
    ]
    list_filter = ["status", "checked_at", "created_at"]
    search_fields = ["monitor__name", "error_message"]
    readonly_fields = ["id", "created_at"]
    ordering = ["-checked_at"]


@admin.register(MonitorAlert)
class MonitorAlertAdmin(admin.ModelAdmin):
    list_display = [
        "monitor",
        "check",
        "sent_at",
        "acknowledged",
        "acknowledged_at",
    ]
    list_filter = ["acknowledged", "sent_at", "created_at"]
    search_fields = ["monitor__name"]
    readonly_fields = ["id", "sent_at"]
    ordering = ["-sent_at"]