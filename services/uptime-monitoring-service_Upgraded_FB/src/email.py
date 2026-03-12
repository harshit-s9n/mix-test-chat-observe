from django.template.loader import render_to_string
from django.core.mail import send_mail
from django.conf import settings
from django.utils import timezone

from .models import MonitorAlert


def send_uptime_alert(alert):
    """Send uptime alert email"""
    monitor = alert.monitor
    check = alert.check
    
    context = {
        "monitor": monitor,
        "check": check,
        "alert": alert,
        "site_url": settings.SITE_URL,
    }
    
    subject = render_to_string("uptime/uptime_alert_subject.txt", context).strip()
    html_message = render_to_string("uptime/uptime_alert.html", context)
    plain_message = render_to_string("uptime/uptime_alert.txt", context)
    
    recipient_list = monitor.alert_emails
    if not recipient_list:
        return
    
    send_mail(
        subject=subject,
        message=plain_message,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=recipient_list,
        html_message=html_message,
        fail_silently=False,
    )