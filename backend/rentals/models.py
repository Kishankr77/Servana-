from django.conf import settings
from django.core.validators import RegexValidator
from django.db import models

from accounts.models import Availability


class RentalCategory(models.TextChoices):
    CONSTRUCTION = 'Construction Equipment', 'Construction Equipment'
    TOOLS = 'Tools', 'Tools'
    MACHINERY = 'Machinery', 'Machinery'
    EVENT = 'Event Equipment', 'Event Equipment'
    OTHER = 'Other Rental Items', 'Other Rental Items'


class PricingPeriod(models.TextChoices):
    HOUR = 'Per hour', 'Per hour'
    DAY = 'Per day', 'Per day'
    WEEK = 'Per week', 'Per week'
    MONTH = 'Per month', 'Per month'
    PROJECT = 'Project', 'Project'


class RentalStatus(models.TextChoices):
    AVAILABLE = 'AVAILABLE', 'Available'
    RENTED = 'RENTED', 'Rented'
    INACTIVE = 'INACTIVE', 'Inactive'


class RentalRequestStatus(models.TextChoices):
    PENDING = 'PENDING', 'Pending'
    ACCEPTED = 'ACCEPTED', 'Accepted'
    REJECTED = 'REJECTED', 'Rejected'
    CANCELLED = 'CANCELLED', 'Cancelled'
    COMPLETED = 'COMPLETED', 'Completed'


pincode_validator = RegexValidator(regex=r'^\d{6}$', message='Enter a valid 6-digit PIN code.')


class RentalListing(models.Model):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='rental_listings',
    )
    title = models.CharField(max_length=255)
    category = models.CharField(max_length=120, choices=RentalCategory.choices)
    description = models.TextField(blank=True)
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100, blank=True)
    area = models.CharField(max_length=150, blank=True)
    pin_code = models.CharField(max_length=6, validators=[pincode_validator])
    price_per_day = models.DecimalField(max_digits=12, decimal_places=2)
    pricing_period = models.CharField(
        max_length=20, choices=PricingPeriod.choices, default=PricingPeriod.DAY
    )
    availability = models.CharField(
        max_length=40, choices=Availability.choices, default=Availability.NOW
    )
    available_from = models.DateField(null=True, blank=True)
    available_to = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=RentalStatus.choices, default=RentalStatus.AVAILABLE)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title


class RentalImage(models.Model):
    listing = models.ForeignKey(RentalListing, on_delete=models.CASCADE, related_name='photos')
    image = models.ImageField(upload_to='rental_images/')
    caption = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f'{self.listing.title} image {self.id}'


class RentalRequest(models.Model):
    listing = models.ForeignKey(RentalListing, on_delete=models.CASCADE, related_name='requests')
    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='rental_requests_made'
    )
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='rental_requests_received'
    )
    start_date = models.DateField()
    end_date = models.DateField()
    quantity = models.PositiveIntegerField(default=1)
    quoted_amount = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    message = models.TextField(blank=True)
    status = models.CharField(
        max_length=20,
        choices=RentalRequestStatus.choices,
        default=RentalRequestStatus.PENDING,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['listing', 'customer'],
                condition=models.Q(
                    status__in=[
                        RentalRequestStatus.PENDING,
                        RentalRequestStatus.ACCEPTED,
                    ]
                ),
                name='unique_active_rental_request',
            )
        ]

    def __str__(self):
        return f'{self.customer.full_name} → {self.listing.title}'
