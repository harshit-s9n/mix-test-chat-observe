from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    MonitorViewSet,
    MonitorCheckViewSet,
    MonitorAlertViewSet,
    MonitorTestView,
    MonitorCheckCreateView,
)

router = DefaultRouter()
router.register(r"monitors", MonitorViewSet)
router.register(r"monitor-checks", MonitorCheckViewSet)
router.register(r"monitor-alerts", MonitorAlertViewSet)

urlpatterns = [
    path("", include(router.urls)),
    path("monitor-test/", MonitorTestView.as_view(), name="monitor-test"),
    path("monitor-checks/create/", MonitorCheckCreateView.as_view(), name="monitor-check-create"),
]