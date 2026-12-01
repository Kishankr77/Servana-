"""Dynamic reputation totals derived from completed-booking reviews."""

from decimal import Decimal

from django.db.models import Avg, Count

from services.models import ServiceListing

from .models import Booking, Review


def refresh_reputation(user):
    """Recalculate a user's average rating from real reviews."""
    if not user:
        return None
    aggregate = Review.objects.filter(reviewed_user=user).aggregate(
        average=Avg('rating'), total=Count('id')
    )
    rating = Decimal(str(aggregate['average'] or 0)).quantize(Decimal('0.01'))
    count = aggregate['total'] or 0

    profile = getattr(user, 'employee_profile', None) or getattr(user, 'employer_profile', None)
    if profile:
        profile.rating = rating
        profile.review_count = count
        profile.save(update_fields=['rating', 'review_count', 'updated_at'])

    ServiceListing.objects.filter(owner=user).update(rating=rating, review_count=count)
    return {'rating': str(rating), 'review_count': count}


def refresh_completed_jobs(user):
    """Keep the completed-work counter in sync with real booking history."""
    profile = getattr(user, 'employee_profile', None)
    if not profile:
        return 0
    completed = Booking.objects.filter(worker=user, status='COMPLETED').count()
    profile.completed_jobs = completed
    profile.save(update_fields=['completed_jobs', 'updated_at'])
    return completed
