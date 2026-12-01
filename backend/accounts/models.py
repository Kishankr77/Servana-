import uuid

from django.conf import settings
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.core.validators import RegexValidator
from django.db import models


class Role(models.TextChoices):
    EMPLOYER = 'EMPLOYER', 'Employer'
    EMPLOYEE = 'EMPLOYEE', 'Employee'


class WorkerCategory(models.TextChoices):
    GENERAL = 'Labour / General Workers', 'Labour / General Workers'
    SKILLED = 'Skilled Workers', 'Skilled Workers'
    PROFESSIONAL = 'Professional Services', 'Professional Services'
    VOLUNTEER = 'Volunteers', 'Volunteers'


class BusinessType(models.TextChoices):
    SOLE = 'Sole proprietorship', 'Sole proprietorship'
    SMALL = 'Small business', 'Small business'
    STARTUP = 'Startup', 'Startup'
    ENTERPRISE = 'Enterprise', 'Enterprise'
    NGO = 'NGO / Community organisation', 'NGO / Community organisation'
    OTHER = 'Other', 'Other'


class ExperienceLevel(models.TextChoices):
    ZERO_ONE = '0 - 1 year', '0 - 1 year'
    ONE_THREE = '1 - 3 years', '1 - 3 years'
    THREE_FIVE = '3 - 5 years', '3 - 5 years'
    FIVE_EIGHT = '5 - 8 years', '5 - 8 years'
    EIGHT_PLUS = '8+ years', '8+ years'


class EmploymentType(models.TextChoices):
    FULL_TIME = 'Full Time', 'Full Time'
    PART_TIME = 'Part Time', 'Part Time'
    TEMPORARY = 'Temporary', 'Temporary'
    CONTRACT = 'Contract', 'Contract'
    DAILY_WAGE = 'Daily Wage', 'Daily Wage'
    FREELANCE = 'Freelance', 'Freelance'
    VOLUNTEER = 'Volunteer', 'Volunteer'


class WageType(models.TextChoices):
    HOUR = 'Per hour', 'Per hour'
    DAY = 'Per day', 'Per day'
    MONTH = 'Per month', 'Per month'


class Availability(models.TextChoices):
    NOW = 'Available now', 'Available now'
    WEEK = 'Within a week', 'Within a week'
    WEEKENDS = 'Weekends only', 'Weekends only'
    EVENINGS = 'Evenings only', 'Evenings only'
    FLEXIBLE = 'Flexible', 'Flexible'


phone_validator = RegexValidator(
    regex=r'^[6-9]\d{9}$',
    message='Enter a valid 10-digit Indian mobile number.',
)
pincode_validator = RegexValidator(
    regex=r'^\d{6}$',
    message='Enter a valid 6-digit PIN code.',
)


class UserManager(BaseUserManager):
    use_in_migrations = True

    def _create_user(self, email, password, full_name, phone, role, **extra_fields):
        if not email:
            raise ValueError('An email address is required.')
        if not phone:
            raise ValueError('A mobile number is required.')
        if role not in Role.values:
            raise ValueError('A valid role is required.')

        email = self.normalize_email(email).strip().lower()
        user = self.model(
            email=email,
            full_name=full_name.strip(),
            phone=str(phone).strip(),
            role=role,
            **extra_fields,
        )
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, email, password, full_name, phone, role, **extra_fields):
        extra_fields.setdefault('is_staff', False)
        extra_fields.setdefault('is_superuser', False)
        extra_fields.setdefault('is_active', True)
        return self._create_user(email, password, full_name, phone, role, **extra_fields)

    def create_superuser(self, email, password, full_name, phone, **extra_fields):
        extra_fields.setdefault('role', Role.EMPLOYER)
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('is_active', True)
        extra_fields.setdefault('is_verified', True)
        return self._create_user(email, password, full_name, phone, Role.EMPLOYER, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    full_name = models.CharField(max_length=255)
    email = models.EmailField(max_length=255, unique=True, db_index=True)
    phone = models.CharField(max_length=15, unique=True, validators=[phone_validator])
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.EMPLOYEE)
    is_active = models.BooleanField(default=True)
    is_verified = models.BooleanField(default=False)
    is_staff = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['full_name', 'phone']

    objects = UserManager()

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'User'
        verbose_name_plural = 'Users'

    def __str__(self):
        return self.email

    def save(self, *args, **kwargs):
        self.email = self.__class__.objects.normalize_email(self.email).strip().lower()
        super().save(*args, **kwargs)

    @property
    def is_employer(self):
        return self.role == Role.EMPLOYER

    @property
    def is_employee(self):
        return self.role == Role.EMPLOYEE


class EmployerProfile(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='employer_profile',
    )
    business_name = models.CharField(max_length=255, blank=True)
    business_type = models.CharField(
        max_length=80,
        choices=BusinessType.choices,
        blank=True,
    )
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100)
    area = models.CharField(max_length=150)
    pin_code = models.CharField(max_length=6, validators=[pincode_validator])
    # Reputation is recalculated from reviews written after completed bookings.
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    review_count = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'Employer profile: {self.user.email}'


class EmployeeProfile(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='employee_profile',
    )
    profile_picture = models.ImageField(
        upload_to='employee_profiles/',
        blank=True,
        null=True,
    )
    category = models.CharField(max_length=60, choices=WorkerCategory.choices)
    profession = models.CharField(max_length=255)
    skills = models.TextField(help_text='Comma-separated skills')
    experience = models.CharField(max_length=40, choices=ExperienceLevel.choices, blank=True)
    expected_salary = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        blank=True,
        null=True,
    )
    wage_type = models.CharField(max_length=20, choices=WageType.choices, blank=True)
    employment_type = models.CharField(
        max_length=40,
        choices=EmploymentType.choices,
        blank=True,
    )
    bio = models.TextField(blank=True)
    availability = models.CharField(max_length=40, choices=Availability.choices, blank=True)
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100)
    area = models.CharField(max_length=150)
    pin_code = models.CharField(max_length=6, validators=[pincode_validator])

    # Category-specific preview details from the existing frontend form.
    trade_specialty = models.CharField(max_length=255, blank=True)
    service_specialisation = models.CharField(max_length=255, blank=True)
    certification = models.CharField(max_length=255, blank=True)
    cause_interest = models.CharField(max_length=255, blank=True)
    work_preference = models.CharField(max_length=255, blank=True)

    # Reputation is recalculated from completed-booking reviews.
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    review_count = models.PositiveIntegerField(default=0)
    completed_jobs = models.PositiveIntegerField(default=0)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'Employee profile: {self.user.email}'

    @property
    def is_volunteer(self):
        return self.category == WorkerCategory.VOLUNTEER


class Conversation(models.Model):
    """A private thread between one employer and one employee.

    Threads can only be opened when a real interaction already exists between
    the two accounts (application, hiring request, booking or rental request).
    """

    employer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='conversations_as_employer',
    )
    employee = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='conversations_as_employee',
    )
    subject = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at']
        constraints = [
            models.UniqueConstraint(
                fields=['employer', 'employee'], name='unique_conversation_participants'
            )
        ]

    def __str__(self):
        return f'{self.employer.full_name} ↔ {self.employee.full_name}'

    def is_participant(self, user):
        if not user or not getattr(user, 'is_authenticated', False):
            return False
        return user.id in {self.employer_id, self.employee_id}

    def other_party(self, user):
        if not self.is_participant(user):
            return None
        return self.employee if user.id == self.employer_id else self.employer


class Message(models.Model):
    conversation = models.ForeignKey(
        Conversation, on_delete=models.CASCADE, related_name='messages'
    )
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='sent_messages'
    )
    body = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f'{self.sender.full_name}: {self.body[:48]}'
