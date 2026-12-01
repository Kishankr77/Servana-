from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import RegexValidator
from django.db import models

from accounts.models import Role
from services.models import ServiceListing


class BookingStatus(models.TextChoices):
    PENDING = 'PENDING', 'Pending'
    CONFIRMED = 'CONFIRMED', 'Confirmed'
    IN_PROGRESS = 'IN_PROGRESS', 'In progress'
    COMPLETED = 'COMPLETED', 'Completed'
    CANCELLED = 'CANCELLED', 'Cancelled'


class BookingType(models.TextChoices):
    DIRECT_HIRING = 'DIRECT_HIRING', 'Direct hiring'
    SERVICE = 'SERVICE', 'Service booking'
    MANUAL = 'MANUAL', 'Manual booking'


pincode_validator = RegexValidator(regex=r'^\d{6}$', message='Enter a valid 6-digit PIN code.')


class Booking(models.Model):
    employer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='bookings_as_employer',
    )
    worker = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='bookings_as_worker',
    )
    service = models.ForeignKey(
        ServiceListing,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='bookings',
    )
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    scheduled_for = models.DateTimeField(null=True, blank=True)
    agreed_amount = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    city = models.CharField(max_length=100, blank=True)
    area = models.CharField(max_length=150, blank=True)
    pin_code = models.CharField(max_length=6, validators=[pincode_validator], blank=True)
    status = models.CharField(
        max_length=20, choices=BookingStatus.choices, default=BookingStatus.PENDING
    )
    booking_type = models.CharField(
        max_length=20, choices=BookingType.choices, default=BookingType.DIRECT_HIRING
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.title} ({self.get_status_display()})'

    def clean(self):
        if self.employer_id and self.employer.role != Role.EMPLOYER:
            raise ValidationError({'employer': 'Bookings must be created by an employer account.'})
        if self.worker_id and self.worker.role != Role.EMPLOYEE:
            raise ValidationError({'worker': 'Bookings must target an employee account.'})
        if self.employer_id and self.worker_id and self.employer_id == self.worker_id:
            raise ValidationError({'worker': 'An employer cannot book themselves.'})


class Review(models.Model):
    """A written review that is only valid for a completed shared booking."""

    reviewer = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='reviews_written'
    )
    reviewed_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='reviews_received'
    )
    booking = models.ForeignKey(Booking, on_delete=models.CASCADE, related_name='reviews')
    rating = models.PositiveSmallIntegerField()
    review = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['booking', 'reviewer'], name='unique_review_per_booking_reviewer'
            )
        ]

    def __str__(self):
        return f'{self.reviewer.full_name} → {self.reviewed_user.full_name}: {self.rating}/5'
