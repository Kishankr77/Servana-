from django.urls import path

from .views import (
    GatewayStatusView,
    PaymentDetailView,
    PaymentHistoryView,
    PaymentListCreateView,
    PaymentOrderView,
    PaymentStatusView,
    PaymentVerifyView,
)

app_name = 'payments'

urlpatterns = [
    path('', PaymentListCreateView.as_view(), name='payment-list'),
    path('history/', PaymentHistoryView.as_view(), name='payment-history'),
    path('gateway-status/', GatewayStatusView.as_view(), name='gateway-status'),
    path('orders/', PaymentOrderView.as_view(), name='payment-order'),
    path('verify/', PaymentVerifyView.as_view(), name='payment-verify'),
    path('<int:pk>/', PaymentDetailView.as_view(), name='payment-detail'),
    path('<int:pk>/status/', PaymentStatusView.as_view(), name='payment-status'),
]
