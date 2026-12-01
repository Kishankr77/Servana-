from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from config.query_params import int_param
from jobs.notifications import notify

from . import gateway
from .models import Payment, PaymentStatus, Transaction
from .serializers import (
    PaymentOrderSerializer,
    PaymentSerializer,
    PaymentVerifySerializer,
)


def _payment_path(payment, user):
    return '/worker/my-work' if user.id == payment.worker_id else '/employer/service-bookings'


def _log_status(payment, event, note='', payload=None):
    Transaction.objects.create(
        payment=payment,
        event=event,
        status=payment.status,
        mode=payment.mode,
        gateway=payment.gateway,
        gateway_order_id=payment.gateway_order_id,
        gateway_payment_id=payment.transaction_id,
        amount=payment.amount,
        payload=payload or {},
        note=note,
    )


class PaymentListCreateView(generics.ListCreateAPIView):
    serializer_class = PaymentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        queryset = Payment.objects.filter(Q(employer=user) | Q(worker=user))
        queryset = queryset.select_related(
            'booking', 'employer', 'worker'
        ).prefetch_related('transactions')

        params = self.request.query_params
        status_filter = params.get('status')
        mode = params.get('mode')
        booking_id = int_param(params, 'booking')
        if booking_id:
            queryset = queryset.filter(booking_id=booking_id)
        if status_filter:
            queryset = queryset.filter(status__iexact=status_filter)
        if mode:
            queryset = queryset.filter(mode__iexact=mode)
        return queryset.order_by('-created_at')

    def perform_create(self, serializer):
        payment = serializer.save()
        _log_status(payment, 'PAYMENT_CREATED', 'Payment record opened; no money has been taken.')
        notify(
            payment.worker,
            'Payment record created',
            f'A payment record for “{payment.booking.title}” was opened.',
            '/worker/my-work',
            category='PAYMENT',
            metadata={'payment_id': payment.id, 'booking_id': payment.booking_id, 'mode': payment.mode},
        )


class PaymentHistoryView(generics.ListAPIView):
    """A participant's immutable payment/transaction history."""

    serializer_class = PaymentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        queryset = Payment.objects.filter(Q(employer=user) | Q(worker=user))
        params = self.request.query_params
        booking_id = int_param(params, 'booking')
        if booking_id:
            queryset = queryset.filter(booking_id=booking_id)
        if params.get('status'):
            queryset = queryset.filter(status__iexact=params['status'])
        return queryset.select_related('booking', 'employer', 'worker').prefetch_related(
            'transactions'
        ).order_by('-created_at')


class PaymentDetailView(generics.RetrieveAPIView):
    serializer_class = PaymentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return Payment.objects.filter(Q(employer=user) | Q(worker=user)).select_related(
            'booking', 'employer', 'worker'
        ).prefetch_related('transactions')


class GatewayStatusView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(gateway.gateway_status(), status=status.HTTP_200_OK)


class PaymentOrderView(APIView):
    """Create a Razorpay order in live mode, or a labelled test payload otherwise."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = PaymentOrderSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        result = serializer.save()
        self._notify_order(request.user, serializer.payment, result['order'])
        return Response(result, status=status.HTTP_201_CREATED)

    def _notify_order(self, user, payment, order):
        recipient = payment.worker if user.id == payment.employer_id else payment.employer
        if order.get('test_mode'):
            message = (
                f'TEST MODE: a payment order draft for “{payment.booking.title}” was created. '
                'No real payment was taken.'
            )
        elif order.get('status') == 'GATEWAY_ERROR':
            message = f'A payment order for “{payment.booking.title}” could not be created.'
        else:
            message = f'A payment order for “{payment.booking.title}” is awaiting confirmation.'
        notify(
            recipient,
            'Payment update',
            message,
            _payment_path(payment, recipient),
            category='PAYMENT',
            metadata={'payment_id': payment.id, 'booking_id': payment.booking_id, 'mode': payment.mode},
        )


class PaymentVerifyView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = PaymentVerifySerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        result = serializer.save()
        payment = serializer.payment
        recipient = payment.worker if request.user.id == payment.employer_id else payment.employer
        notify(
            recipient,
            'Payment update',
            result['message'],
            _payment_path(payment, recipient),
            category='PAYMENT',
            metadata={'payment_id': payment.id, 'status': payment.status, 'mode': payment.mode},
        )
        return Response(result, status=status.HTTP_200_OK)


class PaymentStatusView(APIView):
    """Employer-only failure/retry bookkeeping. Money state is gateway-only."""

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        payment = get_object_or_404(Payment, pk=pk)
        if request.user.id != payment.employer_id:
            raise PermissionDenied('Only the employer who created this payment can change its status.')

        new_status = request.data.get('status')
        transitions = {
            PaymentStatus.PENDING: {PaymentStatus.FAILED},
            PaymentStatus.PAID: set(),
            PaymentStatus.FAILED: {PaymentStatus.PENDING},
            PaymentStatus.REFUNDED: set(),
        }
        if new_status not in transitions.get(payment.status, set()):
            raise ValidationError(
                {'status': f'Cannot change a {payment.status.lower()} payment to {str(new_status).lower()}.'}
            )

        previous = payment.status
        payment.status = new_status
        payment.save(update_fields=['status', 'updated_at'])
        _log_status(payment, 'STATUS_CHANGED', f'{previous} → {new_status}')

        recipient = payment.worker if request.user.id == payment.employer_id else payment.employer
        notify(
            recipient,
            'Payment update',
            f'Payment “{payment.reference}” is now {payment.get_status_display().lower()}.',
            _payment_path(payment, recipient),
            category='PAYMENT',
            metadata={'payment_id': payment.id, 'status': payment.status},
        )
        return Response(PaymentSerializer(payment, context={'request': request}).data)
