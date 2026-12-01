import uuid

from django.conf import settings
from django.db import models

from bookings.models import Booking


class PaymentMethod(models.TextChoices):
    UPI = 'UPI', 'UPI'
    CARD = 'CARD', 'Card'
    CASH = 'CASH', 'Cash'
    GATEWAY = 'GATEWAY', 'Payment gateway'
    OTHER = 'OTHER', 'Other'


class PaymentStatus(models.TextChoices):
    PENDING = 'PENDING', 'Pending'
    PAID = 'PAID', 'Paid'
    FAILED = 'FAILED', 'Failed'
    REFUNDED = 'REFUNDED', 'Refunded'


class PaymentMode(models.TextChoices):
    TEST = 'TEST', 'Test mode'
    LIVE = 'LIVE', 'Live mode'


class Gateway(models.TextChoices):
    RAZORPAY = 'RAZORPAY', 'Razorpay'
    NONE = 'NONE', 'Not configured'


def generate_payment_reference():
    return f'PAY-{uuid.uuid4().hex[:12].upper()}'


class Payment(models.Model):
    booking = models.OneToOneField(
        Booking,
        on_delete=models.CASCADE,
        related_name='payment',
    )
    employer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='payments_made',
    )
    worker = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='payments_received',
    )
    reference = models.CharField(
        max_length=40, unique=True, default=generate_payment_reference, editable=False
    )
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=10, default='INR')
    method = models.CharField(max_length=20, choices=PaymentMethod.choices, default=PaymentMethod.GATEWAY)
    status = models.CharField(max_length=20, choices=PaymentStatus.choices, default=PaymentStatus.PENDING)
    gateway = models.CharField(max_length=20, choices=Gateway.choices, default=Gateway.RAZORPAY)
    mode = models.CharField(max_length=10, choices=PaymentMode.choices, default=PaymentMode.TEST)
    transaction_id = models.CharField(max_length=160, blank=True)
    gateway_order_id = models.CharField(max_length=160, blank=True)
    failure_reason = models.TextField(blank=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'Payment {self.reference} · {self.booking.title}'


class Transaction(models.Model):
    """Immutable log of gateway events for a payment."""

    payment = models.ForeignKey(Payment, on_delete=models.CASCADE, related_name='transactions')
    event = models.CharField(max_length=80)
    status = models.CharField(max_length=20, choices=PaymentStatus.choices, default=PaymentStatus.PENDING)
    mode = models.CharField(max_length=10, choices=PaymentMode.choices, default=PaymentMode.TEST)
    gateway = models.CharField(max_length=20, choices=Gateway.choices, default=Gateway.RAZORPAY)
    gateway_order_id = models.CharField(max_length=160, blank=True)
    gateway_payment_id = models.CharField(max_length=160, blank=True)
    amount = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    payload = models.JSONField(default=dict, blank=True)
    note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.event} · {self.payment.reference}'
