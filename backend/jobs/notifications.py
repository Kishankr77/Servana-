"""Shared notification helpers used by every Phase 5 module."""

from .models import Notification


NOTIFICATION_CATEGORIES = {
    'GENERAL': 'General',
    'APPLICATION': 'Application',
    'HIRING': 'Hiring request',
    'BOOKING': 'Booking update',
    'PAYMENT': 'Payment update',
    'RENTAL': 'Rental update',
    'REVIEW': 'Review',
    'MESSAGE': 'Message',
}


def notify(user, title, message, link='', category='GENERAL', metadata=None):
    """Create a database notification when a real interaction changes."""
    if not user or not getattr(user, 'is_authenticated', False):
        return None
    return Notification.objects.create(
        user=user,
        title=title,
        message=message,
        link=link or '',
        category=category,
        metadata=metadata or {},
    )


def unread_count(user):
    if not user or not getattr(user, 'is_authenticated', False):
        return 0
    return Notification.objects.filter(user=user, is_read=False).count()
