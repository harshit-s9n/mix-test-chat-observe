import requests
import socket
import time
import logging
from datetime import datetime
from urllib.parse import urlparse

from django.utils import timezone

from .models import MonitorCheck, MonitorAlert

logger = logging.getLogger(__name__)


def check_http_monitor(monitor):
    """Check HTTP/HTTPS monitor"""
    start_time = time.time()
    
    try:
        headers = monitor.headers or {}
        headers.setdefault("User-Agent", "Uptime Monitor Service")
        
        response = requests.request(
            method=monitor.method,
            url=monitor.url,
            headers=headers,
            data=monitor.body if monitor.body else None,
            timeout=monitor.timeout,
            allow_redirects=True,
            verify=True
        )
        
        response_time = int((time.time() - start_time) * 1000)  # Convert to milliseconds
        
        if response.status_code >= 200 and response.status_code < 400:
            return MonitorCheck.SUCCESS, response_time, response.status_code, None
        else:
            error_message = f"HTTP {response.status_code}: {response.reason}"
            return MonitorCheck.FAILURE, response_time, response.status_code, error_message
            
    except requests.exceptions.Timeout:
        return MonitorCheck.ERROR, None, None, f"Timeout after {monitor.timeout} seconds"
    except requests.exceptions.ConnectionError as e:
        return MonitorCheck.ERROR, None, None, f"Connection error: {str(e)}"
    except requests.exceptions.RequestException as e:
        return MonitorCheck.ERROR, None, None, f"Request error: {str(e)}"
    except Exception as e:
        logger.error(f"Unexpected error checking HTTP monitor {monitor.id}: {str(e)}")
        return MonitorCheck.ERROR, None, None, f"Unexpected error: {str(e)}"


def check_tcp_monitor(monitor):
    """Check TCP monitor"""
    start_time = time.time()
    
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(monitor.timeout)
        
        result = sock.connect_ex((monitor.host, monitor.port))
        sock.close()
        
        response_time = int((time.time() - start_time) * 1000)
        
        if result == 0:
            return MonitorCheck.SUCCESS, response_time, None, None
        else:
            return MonitorCheck.FAILURE, response_time, None, f"TCP connection failed with code {result}"
            
    except socket.timeout:
        return MonitorCheck.ERROR, None, None, f"TCP timeout after {monitor.timeout} seconds"
    except socket.error as e:
        return MonitorCheck.ERROR, None, None, f"Socket error: {str(e)}"
    except Exception as e:
        logger.error(f"Unexpected error checking TCP monitor {monitor.id}: {str(e)}")
        return MonitorCheck.ERROR, None, None, f"Unexpected error: {str(e)}"


def check_udp_monitor(monitor):
    """Check UDP monitor"""
    start_time = time.time()
    
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        sock.settimeout(monitor.timeout)
        
        # Send empty packet to test connectivity
        sock.sendto(b"", (monitor.host, monitor.port))
        
        # Try to receive response (may fail for some UDP services)
        try:
            sock.recv(1024)
        except socket.timeout:
            # No response is OK for UDP, connection was successful
            pass
        
        sock.close()
        response_time = int((time.time() - start_time) * 1000)
        
        return MonitorCheck.SUCCESS, response_time, None, None
        
    except socket.timeout:
        return MonitorCheck.ERROR, None, None, f"UDP timeout after {monitor.timeout} seconds"
    except socket.error as e:
        return MonitorCheck.ERROR, None, None, f"Socket error: {str(e)}"
    except Exception as e:
        logger.error(f"Unexpected error checking UDP monitor {monitor.id}: {str(e)}")
        return MonitorCheck.ERROR, None, None, f"Unexpected error: {str(e)}"


def check_monitor(monitor):
    """Check a monitor and create a MonitorCheck record"""
    logger.info(f"Checking monitor {monitor.id}: {monitor.name}")
    
    # Determine check function based on scheme
    if monitor.scheme in [monitor.HTTP, monitor.HTTPS]:
        status, response_time, status_code, error_message = check_http_monitor(monitor)
    elif monitor.scheme == monitor.TCP:
        status, response_time, status_code, error_message = check_tcp_monitor(monitor)
    elif monitor.scheme == monitor.UDP:
        status, response_time, status_code, error_message = check_udp_monitor(monitor)
    else:
        logger.error(f"Unsupported scheme {monitor.scheme} for monitor {monitor.id}")
        return None
    
    # Create MonitorCheck record
    check = MonitorCheck.objects.create(
        monitor=monitor,
        status=status,
        response_time=response_time,
        status_code=status_code,
        error_message=error_message or "",
    )
    
    # Update monitor status
    monitor.last_check = timezone.now()
    
    if status == MonitorCheck.SUCCESS:
        monitor.last_success = timezone.now()
        if monitor.status != Monitor.UP:
            # Monitor recovered
            monitor.status = Monitor.UP
            if monitor.alert_on_recovery:
                create_alert(monitor, check)
    else:
        monitor.last_failure = timezone.now()
        if monitor.status != Monitor.DOWN:
            # Monitor went down
            monitor.status = Monitor.DOWN
            if monitor.alert_on_failure:
                create_alert(monitor, check)
    
    monitor.save()
    
    logger.info(f"Monitor {monitor.id} check completed: {status}")
    return check


def create_alert(monitor, check):
    """Create a monitor alert"""
    alert = MonitorAlert.objects.create(
        monitor=monitor,
        check=check,
    )
    
    # Send email notification asynchronously
    from .tasks import send_uptime_alert_task
    send_uptime_alert_task.delay(alert.id)
    
    return alert