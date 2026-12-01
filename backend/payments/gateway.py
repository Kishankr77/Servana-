"""Razorpay integration boundary.

The rest of the project never talks to Razorpay directly. Everything goes
through these helpers so that live credentials can be added later without
touching payment views. In TEST mode (the default, and also the fallback when
credentials are missing) nothing is submitted to a real gateway and no payment
is ever reported as successful.
"""

import hashlib
import hmac

from django.conf import settings

from .models import Gateway, PaymentMode, PaymentStatus

PROVIDER = 'Razorpay'


def gateway_status():
    mode = settings.RAZORPAY_MODE
    configured = bool(settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET)
    live_ready = mode == PaymentMode.LIVE and configured
    return {
        'provider': PROVIDER,
        'mode': mode,
        'configured': configured,
        'live_ready': live_ready,
        'test_mode': not live_ready,
        'key_id': settings.RAZORPAY_KEY_ID if live_ready else '',
        'currency': settings.RAZORPAY_CURRENCY,
        'message': (
            'TEST MODE: no real payment is submitted and no transaction is marked paid.'
            if not live_ready
            else 'Live gateway credentials are configured.'
        ),
    }


def create_order(payment):
    """Create a gateway order in LIVE mode, or a labelled test payload otherwise."""
    status = gateway_status()
    receipt = f'{payment.reference}-{payment.id}'
    amount_paise = int(payment.amount * 100)

    if not status['live_ready']:
        return {
            'status': 'TEST_MODE',
            'payment_id': payment.id,
            'reference': payment.reference,
            'amount': str(payment.amount),
            'currency': payment.currency,
            'provider': PROVIDER,
            'provider_order_id': None,
            'key_id': '',
            'test_mode': True,
            'message': status['message'],
        }

    try:
        import razorpay  # Optional dependency; only needed for live payments.

        client = razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))
        order = client.order.create(
            {
                'amount': amount_paise,
                'currency': payment.currency,
                'receipt': receipt,
                'notes': {'payment_reference': payment.reference, 'booking_id': payment.booking_id},
            }
        )
        return {
            'status': 'CREATED',
            'payment_id': payment.id,
            'reference': payment.reference,
            'amount': str(payment.amount),
            'currency': payment.currency,
            'provider': PROVIDER,
            'provider_order_id': order.get('id'),
            'key_id': settings.RAZORPAY_KEY_ID,
            'test_mode': False,
            'message': 'Gateway order created. Awaiting real payment confirmation.',
        }
    except Exception as error:  # Never turn a gateway failure into a success.
        return {
            'status': 'GATEWAY_ERROR',
            'payment_id': payment.id,
            'reference': payment.reference,
            'amount': str(payment.amount),
            'currency': payment.currency,
            'provider': PROVIDER,
            'provider_order_id': None,
            'key_id': '',
            'test_mode': False,
            'error': str(error),
            'message': 'The payment gateway could not create an order. No payment was taken.',
        }


def verify_payment(payment, order_id, payment_id, signature):
    """Verify a gateway callback. TEST mode can never verify a real payment."""
    status = gateway_status()
    if not status['live_ready']:
        return {
            'verified': False,
            'status': 'TEST_MODE',
            'payment_status': PaymentStatus.PENDING,
            'message': 'TEST MODE: verification is disabled; no payment was marked successful.',
        }

    if payment.status in {PaymentStatus.PAID, PaymentStatus.REFUNDED}:
        return {
            'verified': False,
            'status': 'ALREADY_SETTLED',
            'payment_status': payment.status,
            'message': 'This payment has already been settled.',
        }

    payload = f'{order_id}|{payment_id}'.encode()
    expected = hmac.new(
        settings.RAZORPAY_KEY_SECRET.encode(), payload, hashlib.sha256
    ).hexdigest()
    if not hmac.compare_digest(expected, signature or ''):
        return {
            'verified': False,
            'status': 'SIGNATURE_MISMATCH',
            'payment_status': PaymentStatus.FAILED,
            'message': 'Gateway signature did not match. Payment was not confirmed.',
        }

    if not payment.gateway_order_id or order_id != payment.gateway_order_id:
        return {
            'verified': False,
            'status': 'ORDER_MISMATCH',
            'payment_status': PaymentStatus.PENDING,
            'message': 'The gateway order does not match this payment.',
        }

    if (
        payment_id
        and payment.__class__.objects.filter(
            transaction_id=payment_id, status=PaymentStatus.PAID
        ).exclude(pk=payment.pk).exists()
    ):
        return {
            'verified': False,
            'status': 'REPLAY_DETECTED',
            'payment_status': payment.status,
            'message': 'This gateway payment has already been applied to another order.',
        }

    return {
        'verified': True,
        'status': 'VERIFIED',
        'payment_status': PaymentStatus.PAID,
        'message': 'Real payment verified by the gateway.',
    }


def is_test_mode():
    return gateway_status()['test_mode']


def gateway_choices():
    return Gateway.choices


def payment_modes():
    return PaymentMode.choices
