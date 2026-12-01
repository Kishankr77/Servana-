from django.conf import settings
from django.core.validators import RegexValidator
from django.db import models

from accounts.models import EmploymentType, WageType

pincode_validator = RegexValidator(regex=r'^\d{6}$', message='Enter a valid 6-digit PIN code.')


class JobStatus(models.TextChoices):
    OPEN = 'OPEN', 'Open'
    PAUSED = 'PAUSED', 'Paused'
    CLOSED = 'CLOSED', 'Closed'
    COMPLETED = 'COMPLETED', 'Completed'


class ApplicationStatus(models.TextChoices):
    SUBMITTED = 'SUBMITTED', 'Submitted'
    UNDER_REVIEW = 'UNDER_REVIEW', 'Under Review'
    SHORTLISTED = 'SHORTLISTED', 'Shortlisted'
    ACCEPTED = 'ACCEPTED', 'Accepted'
    REJECTED = 'REJECTED', 'Rejected'
    WITHDRAWN = 'WITHDRAWN', 'Withdrawn'
    COMPLETED = 'COMPLETED', 'Completed'


class HiringStatus(models.TextChoices):
    PENDING = 'PENDING', 'Pending'
    ACCEPTED = 'ACCEPTED', 'Accepted'
    REJECTED = 'REJECTED', 'Rejected'
    CANCELLED = 'CANCELLED', 'Cancelled'
    COMPLETED = 'COMPLETED', 'Completed'


class JobPost(models.Model):
    employer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='job_posts',
    )
    title = models.CharField(max_length=255)
    description = models.TextField()
    category = models.CharField(max_length=80, blank=True)
    skills = models.TextField(blank=True, help_text='Comma-separated skills')
    workers_required = models.PositiveIntegerField(default=1)
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100, blank=True)
    area = models.CharField(max_length=150, blank=True)
    pin_code = models.CharField(max_length=6, validators=[pincode_validator])
    pay_amount = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    pay_unit = models.CharField(max_length=20, choices=WageType.choices, blank=True)
    employment_type = models.CharField(max_length=40, choices=EmploymentType.choices, blank=True)
    experience_required = models.CharField(max_length=80, blank=True)
    start_date = models.DateField(null=True, blank=True)
    working_hours = models.CharField(max_length=100, blank=True)
    additional_instructions = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=JobStatus.choices, default=JobStatus.OPEN)

    # Latitude/longitude are optional now so GPS distance search can be added later.
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title

    @property
    def applicant_count(self):
        return self.applications.count()


class Application(models.Model):
    job = models.ForeignKey(JobPost, on_delete=models.CASCADE, related_name='applications')
    worker = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='applications'
    )
    cover_message = models.TextField(blank=True)
    cover_note = models.TextField(blank=True)
    resume = models.FileField(upload_to='application_resumes/', null=True, blank=True)
    experience = models.TextField(blank=True)
    status = models.CharField(
        max_length=20, choices=ApplicationStatus.choices, default=ApplicationStatus.SUBMITTED
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(fields=['job', 'worker'], name='unique_job_application')
        ]

    def __str__(self):
        return f'{self.worker.full_name} → {self.job.title}'


class HiringRequest(models.Model):
    employer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='hiring_requests_sent',
    )
    worker = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='hiring_requests_received',
    )
    job = models.ForeignKey(
        JobPost,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='hiring_requests',
    )
    work_title = models.CharField(max_length=255, blank=True)
    work_description = models.TextField(blank=True)
    message = models.TextField(blank=True)
    salary = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    payment_type = models.CharField(max_length=20, choices=WageType.choices, blank=True)
    city = models.CharField(max_length=100, blank=True)
    state = models.CharField(max_length=100, blank=True)
    area = models.CharField(max_length=150, blank=True)
    pin_code = models.CharField(max_length=6, validators=[pincode_validator], blank=True)
    start_date = models.DateField(null=True, blank=True)
    duration = models.CharField(max_length=100, blank=True)
    working_hours = models.CharField(max_length=100, blank=True)
    status = models.CharField(
        max_length=20, choices=HiringStatus.choices, default=HiringStatus.PENDING
    )
    booking = models.OneToOneField(
        'bookings.Booking',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='hiring_request',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['employer', 'worker', 'work_title', 'pin_code'],
                condition=models.Q(status__in=[HiringStatus.PENDING, HiringStatus.ACCEPTED]),
                name='unique_active_hiring_request',
            )
        ]

    def __str__(self):
        return f'{self.employer.full_name} → {self.worker.full_name}: {self.work_title}'


class SavedJob(models.Model):
    worker = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='saved_jobs'
    )
    job = models.ForeignKey(JobPost, on_delete=models.CASCADE, related_name='saved_by')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [models.UniqueConstraint(fields=['worker', 'job'], name='unique_saved_job')]

    def __str__(self):
        return f'{self.worker.full_name} saved {self.job.title}'


class Notification(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='notifications'
    )
    title = models.CharField(max_length=255)
    message = models.TextField(blank=True)
    link = models.CharField(max_length=255, blank=True)
    category = models.CharField(max_length=40, default='GENERAL')
    metadata = models.JSONField(default=dict, blank=True)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title
