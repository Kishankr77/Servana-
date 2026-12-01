from django.conf import settings
from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework import serializers

from accounts.models import Role
from bookings.models import Booking, BookingStatus

from . import gateway
from .models import Gateway, Payment, PaymentMode, PaymentStatus, Transaction


class TransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Transaction
        fields = (
            'id',
            'event',
            'status',
            'mode',
            'gateway',
            'gateway_order_id',
            'gateway_payment_id',
            'amount',
            'note',
            'payload',
            'created_at',
        )
        read_only_fields = fields


class PaymentSerializer(serializers.ModelSerializer):
    booking_title = serializers.CharField(source='booking.title', read_only=True)
    employer_name = serializers.CharField(source='employer.full_name', read_only=True)
    worker_name = serializers.CharField(source='worker.full_name', read_only=True)
    transactions = TransactionSerializer(many=True, read_only=True)

    class Meta:
        model = Payment
        fields = (
            'id',
            'reference',
            'booking',
            'booking_title',
            'employer',
            'employer_name',
            'worker',
            'worker_name',
            'amount',
            'currency',
            'method',
            'status',
            'gateway',
            'mode',
            'transaction_id',
            'gateway_order_id',
            'failure_reason',
            'paid_at',
            'transactions',
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'reference',
            'employer',
            'employer_name',
            'worker',
            'worker_name',
            'gateway',
            'mode',
            'transaction_id',
            'gateway_order_id',
            'paid_at',
            'transactions',
            'created_at',
            'updated_at',
        )

    def validate_status(self, value):
        if self.instance is None and value != PaymentStatus.PENDING:
            raise serializers.ValidationError(
                'New payments always start as pending. Confirmation happens through the gateway.'
            )
        return value

    def validate_amount(self, value):
        if value is not None and value <= 0:
            raise serializers.ValidationError('Payment amount must be greater than zero.')
        return value

    def validate(self, attrs):
        request = self.context.get('request')
        booking = attrs.get('booking') or (self.instance.booking if self.instance else None)

        if request and booking and self.instance is None and request.user.id != booking.employer_id:
            raise serializers.ValidationError(
                {'detail': 'Only the employer who created the booking can record a payment.'}
            )
        if booking and self.instance is None and Payment.objects.filter(booking=booking).exists():
            raise serializers.ValidationError(
                {'booking': 'A payment already exists for this booking.'}
            )
        if booking and not attrs.get('amount') and not booking.agreed_amount:
            raise serializers.ValidationError(
                {'amount': 'This booking has no agreed amount to pay.'}
            )
        return attrs

    def create(self, validated_data):
        booking = validated_data['booking']
        status_info = gateway.gateway_status()
        validated_data.setdefault('amount', booking.agreed_amount)
        validated_data.setdefault('currency', settings.RAZORPAY_CURRENCY)
        validated_data['employer'] = booking.employer
        validated_data['worker'] = booking.worker
        validated_data['status'] = PaymentStatus.PENDING
        validated_data['gateway'] = Gateway.NONE if status_info['test_mode'] else Gateway.RAZORPAY
        validated_data['mode'] = PaymentMode.TEST if status_info['test_mode'] else PaymentMode.LIVE
        try:
            with transaction.atomic():
                return super().create(validated_data)
        except IntegrityError as exc:
            raise serializers.ValidationError(
                {'booking': 'A payment already exists for this booking.'}
            ) from exc


class PaymentOrderSerializer(serializers.Serializer):
    booking = serializers.PrimaryKeyRelatedField(queryset=Booking.objects.all())
    result = serializers.DictField(read_only=True)

    def validate_booking(self, value):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if not user or not user.is_authenticated or user.role != Role.EMPLOYER:
            raise serializers.ValidationError('Only employer accounts can create payment orders.')
        if value.employer_id != user.id:
            raise serializers.ValidationError('You can only pay for your own booking.')
        if value.status == BookingStatus.CANCELLED:
            raise serializers.ValidationError('Cancelled bookings cannot be paid.')
        if not value.agreed_amount or value.agreed_amount <= 0:
            raise serializers.ValidationError('This booking has no agreed amount to pay.')
        return value

    def create(self, validated_data):
        booking = validated_data['booking']
        status_info = gateway.gateway_status()
        existing = Payment.objects.filter(booking=booking).first()
        if existing and existing.status in {PaymentStatus.PAID, PaymentStatus.REFUNDED}:
            raise serializers.ValidationError('This booking has already been settled.')
        payment, created = Payment.objects.get_or_create(
            booking=booking,
            defaults={
                'employer': booking.employer,
                'worker': booking.worker,
                'amount': booking.agreed_amount or 0,
                'method': 'GATEWAY',
                'status': PaymentStatus.PENDING,
                'gateway': Gateway.NONE if status_info['test_mode'] else Gateway.RAZORPAY,
                'mode': PaymentMode.TEST if status_info['test_mode'] else PaymentMode.LIVE,
            },
        )
        result = gateway.create_order(payment)
        payment.gateway_order_id = result.get('provider_order_id') or ''
        payment.gateway = Gateway.NONE if result.get('test_mode') else Gateway.RAZORPAY
        payment.save(update_fields=['gateway_order_id', 'gateway', 'updated_at'])

        Transaction.objects.create(
            payment=payment,
            event='ORDER_CREATED',
            status=PaymentStatus.PENDING,
            mode=payment.mode,
            gateway=payment.gateway,
            gateway_order_id=payment.gateway_order_id,
            amount=payment.amount,
            payload={key: result.get(key) for key in ('status', 'reference', 'message')},
            note=result.get('message', ''),
        )
        self.payment = payment
        return {'payment': PaymentSerializer(payment, context=self.context).data, 'order': result}


class PaymentVerifySerializer(serializers.Serializer):
    payment = serializers.PrimaryKeyRelatedField(queryset=Payment.objects.all())
    razorpay_order_id = serializers.CharField(required=False, allow_blank=True)
    razorpay_payment_id = serializers.CharField(required=False, allow_blank=True)
    razorpay_signature = serializers.CharField(required=False, allow_blank=True)

    def validate_payment(self, value):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if not user or user.id != value.employer_id:
            raise serializers.ValidationError('Only the employer who created this payment can verify it.')
        if value.status in {PaymentStatus.PAID, PaymentStatus.REFUNDED}:
            raise serializers.ValidationError('This payment has already been settled.')
        return value

    def create(self, validated_data):
        payment = validated_data['payment']
        result = gateway.verify_payment(
            payment,
            validated_data.get('razorpay_order_id', ''),
            validated_data.get('razorpay_payment_id', ''),
            validated_data.get('razorpay_signature', ''),
        )

        if result['verified']:
            payment.status = PaymentStatus.PAID
            payment.transaction_id = validated_data.get('razorpay_payment_id', '')
            payment.paid_at = timezone.now()
            payment.failure_reason = ''
        payment.save(update_fields=['status', 'transaction_id', 'paid_at', 'failure_reason', 'updated_at'])

        Transaction.objects.create(
            payment=payment,
            event='VERIFY_ATTEMPT',
            status=result['payment_status'],
            mode=payment.mode,
            gateway=payment.gateway,
            gateway_order_id=validated_data.get('razorpay_order_id', ''),
            gateway_payment_id=validated_data.get('razorpay_payment_id', ''),
            payload={'status': result['status'], 'verified': result['verified']},
            note=result['message'],
        )
        self.payment = payment
        return {
            **result,
            'payment': PaymentSerializer(payment, context=self.context).data,
        }
