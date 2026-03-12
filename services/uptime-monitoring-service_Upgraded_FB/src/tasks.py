from celery import shared_task
from django.utils import timezone
from datetime import timedelta
import logging

from .models import Monitor, MonitorCheck, MonitorAlert
from .utils import check_monitor
from .email import send_uptime_alert

logger = logging.getLogger(__name__)


@shared_task
def check_all_monitors():
    """Check all active monitors that are due for a check"""
    now = timezone.now()
    monitors = Monitor.objects.filter(
        is_active=True,
        last_check__lt=now - timedelta(seconds=models.F("interval")),
    ) | Monitor.objects.filter(is_active=True, last_check__isnull=True)

    for monitor in monitors:
        check_monitor_task.delay(monitor.id)


@shared_task
def check_monitor_task(monitor_id):
    """Check a specific monitor"""
    try:
        monitor = Monitor.objects.get(id=monitor_id)
        check_monitor(monitor)
    except Monitor.DoesNotExist:
        logger.error(f"Monitor {monitor_id} not found")


@shared_task
def cleanup_old_checks():
    """Clean up monitor checks older than 90 days"""
    cutoff_date = timezone.now() - timedelta(days=90)
    deleted_count, _ = MonitorCheck.objects.filter(checked_at__lt=cutoff_date).delete()
    logger.info(f"Deleted {deleted_count} old monitor checks")


@shared_task
def send_uptime_alert_task(alert_id):
    """Send uptime alert email"""
    try:
        alert = MonitorAlert.objects.get(id=alert_id)
        send_uptime_alert(alert)
    except MonitorAlert.DoesNotExist:
        logger.error(f"Monitor alert {alert_id} not found")