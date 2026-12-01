from django.conf import settings
from django.core.validators import RegexValidator
from django.db import models

from accounts.models import Availability


class PriceUnit(models.TextChoices):
    HOUR = 'Per hour', 'Per hour'
    DAY = 'Per day', 'Per day'
    PROJECT = 'Project', 'Project'
    MONTH = 'Per month', 'Per month'


SERVICE_CATEGORIES = (
    'Cleaning',
    'Plumbing',
    'Electrical',
    'Painting',
    'Carpentry',
    'AC Repair',
    'Photography',
    'Tutoring',
    'Graphic Design',
    'Other Professional Services',
)

pincode_validator = RegexValidator(regex=r'^\d{6}$', message='Enter a valid 6-digit PIN code.')


class ServiceCategory(models.Model):
    name = models.CharField(max_length=120, unique=True)
    slug = models.SlugField(max_length=140, unique=True)
    description = models.TextField(blank=True)
    icon = models.CharField(max_length=60, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']
        verbose_name_plural = 'Service categories'

    def __str__(self):
        return self.name


class ServiceListing(models.Model):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='service_listings',
    )
    category = models.ForeignKey(
        ServiceCategory,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='listings',
    )
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100, blank=True)
    area = models.CharField(max_length=150, blank=True)
    pin_code = models.CharField(max_length=6, validators=[pincode_validator])
    price = models.DecimalField(max_digits=12, decimal_places=2)
    price_unit = models.CharField(max_length=20, choices=PriceUnit.choices, default=PriceUnit.DAY)
    availability = models.CharField(
        max_length=40, choices=Availability.choices, default=Availability.NOW
    )
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    review_count = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title


class ServiceImage(models.Model):
    listing = models.ForeignKey(ServiceListing, on_delete=models.CASCADE, related_name='photos')
    image = models.ImageField(upload_to='service_images/')
    caption = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f'{self.listing.title} image {self.id}'
