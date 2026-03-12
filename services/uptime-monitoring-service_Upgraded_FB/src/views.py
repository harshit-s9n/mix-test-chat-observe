import requests
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated

from django.shortcuts import get_object_or_404
from django.utils import timezone
from datetime import timedelta

from .models import Monitor, MonitorCheck, MonitorAlert
from .serializers import (
    MonitorSerializer,
    MonitorCheckSerializer,
    MonitorAlertSerializer,
    MonitorCheckCreateSerializer,
    MonitorTestSerializer,
)
from .utils import check_monitor
from .permissions import MonitorPermission


class MonitorViewSet(ModelViewSet):
    queryset = Monitor.objects.all()
    serializer_class = MonitorSerializer
    permission_classes = [IsAuthenticated, MonitorPermission]

    def get_queryset(self):
        queryset = super().get_queryset()
        if hasattr(self.request, "organization_id"):
            queryset = queryset.filter(organization_id=self.request.organization_id)
        return queryset

    @action(detail=True, methods=["get"])
    def checks(self, request, pk=None):
        """Get recent checks for a monitor"""
        monitor = self.get_object()
        checks = MonitorCheck.objects.filter(monitor=monitor).order_by("-checked_at")[:100]
        serializer = MonitorCheckSerializer(checks, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=["get"])
    def alerts(self, request, pk=None):
        """Get alerts for a monitor"""
        monitor = self.get_object()
        alerts = MonitorAlert.objects.filter(monitor=monitor).order_by("-sent_at")[:50]
        serializer = MonitorAlertSerializer(alerts, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=["post"])
    def check_now(self, request, pk=None):
        """Manually trigger a check for a monitor"""
        monitor = self.get_object()
        check = check_monitor(monitor)
        serializer = MonitorCheckSerializer(check)
        return Response(serializer.data)


class MonitorCheckViewSet(ModelViewSet):
    queryset = MonitorCheck.objects.all()
    serializer_class = MonitorCheckSerializer
    permission_classes = [IsAuthenticated, MonitorPermission]

    def get_queryset(self):
        queryset = super().get_queryset()
        if hasattr(self.request, "organization_id"):
            queryset = queryset.filter(monitor__organization_id=self.request.organization_id)
        return queryset


class MonitorAlertViewSet(ModelViewSet):
    queryset = MonitorAlert.objects.all()
    serializer_class = MonitorAlertSerializer
    permission_classes = [IsAuthenticated, MonitorPermission]

    def get_queryset(self):
        queryset = super().get_queryset()
        if hasattr(self.request, "organization_id"):
            queryset = queryset.filter(monitor__organization_id=self.request.organization_id)
        return queryset

    @action(detail=True, methods=["post"])
    def acknowledge(self, request, pk=None):
        """Acknowledge an alert"""
        alert = self.get_object()
        alert.acknowledged = True
        alert.acknowledged_at = timezone.now()
        alert.acknowledged_by_id = request.user.id
        alert.save()
        
        serializer = self.get_serializer(alert)
        return Response(serializer.data)


class MonitorTestView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Test a monitor configuration without saving it"""
        serializer = MonitorTestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        # Test the monitor
        data = serializer.validated_data
        url = data["url"]
        method = data.get("method", Monitor.GET)
        headers = data.get("headers", {})
        body = data.get("body", "")
        timeout = data.get("timeout", 30)
        
        try:
            headers.setdefault("User-Agent", "Uptime Monitor Service")
            
            response = requests.request(
                method=method,
                url=url,
                headers=headers,
                data=body if body else None,
                timeout=timeout,
                allow_redirects=True,
                verify=True
            )
            
            return Response({
                "success": True,
                "status_code": response.status_code,
                "response_time": None,  # Could be calculated if needed
            })
            
        except requests.exceptions.Timeout:
            return Response({
                "success": False,
                "error": f"Timeout after {timeout} seconds"
            }, status=status.HTTP_408_REQUEST_TIMEOUT)
        except requests.exceptions.ConnectionError as e:
            return Response({
                "success": False,
                "error": f"Connection error: {str(e)}"
            }, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except requests.exceptions.RequestException as e:
            return Response({
                "success": False,
                "error": f"Request error: {str(e)}"
            }, status=status.HTTP_400_BAD_REQUEST)


class MonitorCheckCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Manually create a monitor check (for testing)"""
        serializer = MonitorCheckCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        check = serializer.save()
        serializer = MonitorCheckSerializer(check)
        return Response(serializer.data, status=status.HTTP_201_CREATED)