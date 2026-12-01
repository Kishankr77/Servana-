import re
from decimal import Decimal, InvalidOperation

from django.contrib.auth import get_user_model
from django.db import IntegrityError, models, transaction

from config.validators import validate_image_upload
from rest_framework import serializers

from .messaging import authorized_pair, conversation_for
from .models import (
    Availability,
    BusinessType,
    Conversation,
    EmployerProfile,
    EmployeeProfile,
    EmploymentType,
    ExperienceLevel,
    Message,
    Role,
    WageType,
    WorkerCategory,
)
from .utils.profile import get_profile_completion

User = get_user_model()

EMPLOYER_PROFILE_FIELDS = (
    'business_name',
    'business_type',
    'city',
    'state',
    'area',
    'pin_code',
)

EMPLOYEE_PROFILE_FIELDS = (
    'profile_picture',
    'category',
    'profession',
    'skills',
    'experience',
    'expected_salary',
    'wage_type',
    'employment_type',
    'bio',
    'availability',
    'city',
    'state',
    'area',
    'pin_code',
    'trade_specialty',
    'service_specialisation',
    'certification',
    'cause_interest',
    'work_preference',
)


def normalize_phone(value):
    return re.sub(r'[\s-]', '', str(value or ''))


def validate_phone_value(value):
    phone = normalize_phone(value)
    if not re.fullmatch(r'[6-9]\d{9}', phone):
        raise serializers.ValidationError(
            'Enter a valid 10-digit Indian mobile number starting with 6-9.'
        )
    return phone


def validate_password_value(value):
    if len(value) < 8 or not re.search(r'[A-Za-z]', value) or not re.search(r'\d', value):
        raise serializers.ValidationError(
            'Password must be at least 8 characters and include a letter and a number.'
        )
    return value


def validate_pincode_value(value):
    if not re.fullmatch(r'\d{6}', str(value or '')):
        raise serializers.ValidationError('Enter a valid 6-digit PIN code.')
    return str(value)


LEGACY_EMPLOYMENT_TYPES = {
    'Full-time': 'Full Time',
    'Part-time': 'Part Time',
    'Daily wage': 'Daily Wage',
}


def normalize_employment_type(value):
    value = str(value or '').strip()
    return LEGACY_EMPLOYMENT_TYPES.get(value, value)


def validate_employment_type_value(value):
    value = normalize_employment_type(value)
    if value and value not in EmploymentType.values:
        raise serializers.ValidationError('Select a valid employment type.')
    return value


def validate_email_unique(value, exclude=None):
    email = str(value or '').strip().lower()
    queryset = User.objects.filter(email__iexact=email)
    if exclude and exclude.pk:
        queryset = queryset.exclude(pk=exclude.pk)
    if queryset.exists():
        raise serializers.ValidationError('An account with this email already exists.')
    return email


def validate_phone_unique(value, exclude=None):
    phone = validate_phone_value(value)
    queryset = User.objects.filter(phone=phone)
    if exclude and exclude.pk:
        queryset = queryset.exclude(pk=exclude.pk)
    if queryset.exists():
        raise serializers.ValidationError('An account with this mobile number already exists.')
    return phone


def media_url(value, request=None):
    """Return a safe absolute URL for an uploaded file, or None when empty."""
    if not value or not getattr(value, 'name', None):
        return None
    url = value.url
    return request.build_absolute_uri(url) if request else url


def validate_password_pair(attrs):
    password = attrs.get('password')
    confirm_password = attrs.get('confirm_password')
    if password and confirm_password and password != confirm_password:
        raise serializers.ValidationError({'confirm_password': 'Passwords do not match.'})
    if password:
        try:
            validate_password_value(password)
        except serializers.ValidationError as exc:
            raise serializers.ValidationError({'password': exc.detail}) from exc
    attrs.pop('confirm_password', None)
    return attrs


class EmployerRegisterSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=255)
    email = serializers.EmailField(max_length=255)
    phone = serializers.CharField(max_length=15)
    password = serializers.CharField(write_only=True, style={'input_type': 'password'})
    confirm_password = serializers.CharField(write_only=True, style={'input_type': 'password'})
    business_name = serializers.CharField(
        max_length=255, required=False, allow_blank=True, default=''
    )
    business_type = serializers.ChoiceField(
        choices=BusinessType.choices, required=False, allow_blank=True, default=''
    )
    city = serializers.CharField(max_length=100)
    state = serializers.CharField(max_length=100)
    area = serializers.CharField(max_length=150)
    pin_code = serializers.CharField(max_length=6)

    def validate_email(self, value):
        return validate_email_unique(value)

    def validate_phone(self, value):
        return validate_phone_unique(value)

    def validate_pin_code(self, value):
        return validate_pincode_value(value)

    def validate_business_type(self, value):
        if value and value not in BusinessType.values:
            raise serializers.ValidationError('Select a valid business type.')
        return value

    def validate(self, attrs):
        return validate_password_pair(attrs)

    def create(self, validated_data):
        profile_data = {key: validated_data.pop(key, '') for key in EMPLOYER_PROFILE_FIELDS}

        with transaction.atomic():
            user = User.objects.create_user(role=Role.EMPLOYER, **validated_data)
            EmployerProfile.objects.create(user=user, **profile_data)
        return user


class EmployeeRegisterSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=255)
    email = serializers.EmailField(max_length=255)
    phone = serializers.CharField(max_length=15)
    password = serializers.CharField(write_only=True, style={'input_type': 'password'})
    confirm_password = serializers.CharField(write_only=True, style={'input_type': 'password'})
    profile_picture = serializers.ImageField(
        required=False, allow_null=True, validators=[validate_image_upload]
    )
    category = serializers.ChoiceField(choices=WorkerCategory.choices)
    profession = serializers.CharField(max_length=255)
    skills = serializers.CharField()
    experience = serializers.ChoiceField(
        choices=ExperienceLevel.choices, required=False, allow_blank=True, default=''
    )
    expected_salary = serializers.DecimalField(
        max_digits=12, decimal_places=2, required=False, allow_null=True
    )
    wage_type = serializers.ChoiceField(
        choices=WageType.choices, required=False, allow_blank=True, default=''
    )
    employment_type = serializers.CharField(
        max_length=40, required=False, allow_blank=True, default=''
    )
    bio = serializers.CharField(required=False, allow_blank=True, default='')
    availability = serializers.ChoiceField(
        choices=Availability.choices, required=False, allow_blank=True, default=''
    )
    city = serializers.CharField(max_length=100)
    state = serializers.CharField(max_length=100)
    area = serializers.CharField(max_length=150)
    pin_code = serializers.CharField(max_length=6)
    trade_specialty = serializers.CharField(
        max_length=255, required=False, allow_blank=True, default=''
    )
    service_specialisation = serializers.CharField(
        max_length=255, required=False, allow_blank=True, default=''
    )
    certification = serializers.CharField(
        max_length=255, required=False, allow_blank=True, default=''
    )
    cause_interest = serializers.CharField(
        max_length=255, required=False, allow_blank=True, default=''
    )
    work_preference = serializers.CharField(
        max_length=255, required=False, allow_blank=True, default=''
    )

    def validate_email(self, value):
        return validate_email_unique(value)

    def validate_phone(self, value):
        return validate_phone_unique(value)

    def validate_pin_code(self, value):
        return validate_pincode_value(value)

    def validate_skills(self, value):
        if not str(value or '').strip():
            raise serializers.ValidationError('Add at least one skill.')
        return value

    def validate_employment_type(self, value):
        return validate_employment_type_value(value)

    def validate(self, attrs):
        attrs = validate_password_pair(attrs)
        category = attrs.get('category')

        if category == WorkerCategory.VOLUNTEER:
            attrs['expected_salary'] = None
            attrs['wage_type'] = ''
            if not attrs.get('cause_interest'):
                raise serializers.ValidationError(
                    {'cause_interest': 'Choose a cause for volunteer accounts.'}
                )
        else:
            salary = attrs.get('expected_salary')
            if salary is None or Decimal(salary) <= 0:
                raise serializers.ValidationError(
                    {'expected_salary': 'Enter an expected pay greater than zero.'}
                )
            if not attrs.get('wage_type'):
                raise serializers.ValidationError({'wage_type': 'Select a pay basis.'})

        if category == WorkerCategory.SKILLED and not attrs.get('trade_specialty'):
            raise serializers.ValidationError({'trade_specialty': 'Enter your trade speciality.'})
        if category == WorkerCategory.PROFESSIONAL and not attrs.get('service_specialisation'):
            raise serializers.ValidationError(
                {'service_specialisation': 'Select a service specialisation.'}
            )
        if category == WorkerCategory.GENERAL and not attrs.get('work_preference'):
            raise serializers.ValidationError({'work_preference': 'Select a work preference.'})

        return attrs

    def create(self, validated_data):
        profile_data = {key: validated_data.pop(key, None) for key in EMPLOYEE_PROFILE_FIELDS}

        with transaction.atomic():
            user = User.objects.create_user(role=Role.EMPLOYEE, **validated_data)
            EmployeeProfile.objects.create(user=user, **profile_data)
        return user


class LoginSerializer(serializers.Serializer):
    identifier = serializers.CharField(max_length=255)
    password = serializers.CharField(write_only=True, style={'input_type': 'password'})

    def validate(self, attrs):
        identifier = str(attrs.get('identifier') or '').strip()
        password = attrs.get('password') or ''

        user = User.objects.filter(
            models.Q(email__iexact=identifier) | models.Q(phone=identifier)
        ).first()

        if not user or not user.check_password(password) or not user.is_active:
            raise serializers.ValidationError(
                {'detail': 'Invalid email/mobile number or password.'}
            )

        attrs['user'] = user
        return attrs


REPUTATION_FIELDS = ('rating', 'review_count')


class EmployerProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployerProfile
        fields = EMPLOYER_PROFILE_FIELDS + REPUTATION_FIELDS + ('created_at', 'updated_at')
        read_only_fields = REPUTATION_FIELDS + ('created_at', 'updated_at')


class EmployeeProfileSerializer(serializers.ModelSerializer):
    profile_picture = serializers.SerializerMethodField()

    class Meta:
        model = EmployeeProfile
        fields = EMPLOYEE_PROFILE_FIELDS + REPUTATION_FIELDS + ('created_at', 'updated_at')
        read_only_fields = REPUTATION_FIELDS + ('created_at', 'updated_at')

    def get_profile_picture(self, obj):
        return media_url(obj.profile_picture, self.context.get('request'))


class UserProfileSerializer(serializers.ModelSerializer):
    profile = serializers.SerializerMethodField()
    profile_completion = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            'id',
            'full_name',
            'email',
            'phone',
            'role',
            'is_verified',
            'created_at',
            'updated_at',
            'profile',
            'profile_completion',
        )
        read_only_fields = fields

    def get_profile_completion(self, user):
        return get_profile_completion(user)

    def get_profile(self, user):
        if user.is_employer:
            profile = getattr(user, 'employer_profile', None)
            if profile:
                return EmployerProfileSerializer(
                    profile, context=self.context
                ).data
        if user.is_employee:
            profile = getattr(user, 'employee_profile', None)
            if profile:
                return EmployeeProfileSerializer(
                    profile, context=self.context
                ).data
        return None


class ProfileUpdateSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=255, required=False)
    phone = serializers.CharField(max_length=15, required=False)
    profile = serializers.JSONField(required=False, write_only=True)
    profile_picture = serializers.ImageField(
        required=False, allow_null=True, validators=[validate_image_upload]
    )

    business_name = serializers.CharField(max_length=255, required=False, allow_blank=True)
    business_type = serializers.CharField(max_length=80, required=False, allow_blank=True)
    category = serializers.CharField(max_length=60, required=False)
    profession = serializers.CharField(max_length=255, required=False)
    skills = serializers.CharField(required=False)
    experience = serializers.CharField(max_length=40, required=False, allow_blank=True)
    expected_salary = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        required=False,
        allow_null=True,
    )
    wage_type = serializers.CharField(max_length=20, required=False, allow_blank=True)
    employment_type = serializers.CharField(max_length=40, required=False, allow_blank=True)
    bio = serializers.CharField(required=False, allow_blank=True)
    availability = serializers.CharField(max_length=40, required=False, allow_blank=True)
    trade_specialty = serializers.CharField(max_length=255, required=False, allow_blank=True)
    service_specialisation = serializers.CharField(max_length=255, required=False, allow_blank=True)
    certification = serializers.CharField(max_length=255, required=False, allow_blank=True)
    cause_interest = serializers.CharField(max_length=255, required=False, allow_blank=True)
    work_preference = serializers.CharField(max_length=255, required=False, allow_blank=True)
    city = serializers.CharField(max_length=100, required=False)
    state = serializers.CharField(max_length=100, required=False)
    area = serializers.CharField(max_length=150, required=False)
    pin_code = serializers.CharField(max_length=6, required=False)

    allowed_fields = set(
        [
            'full_name',
            'phone',
            'profile_picture',
            'business_name',
            'business_type',
            'category',
            'profession',
            'skills',
            'experience',
            'expected_salary',
            'wage_type',
            'employment_type',
            'bio',
            'availability',
            'city',
            'state',
            'area',
            'pin_code',
            'trade_specialty',
            'service_specialisation',
            'certification',
            'cause_interest',
            'work_preference',
        ]
    )

    def validate(self, attrs):
        user = self.instance

        nested = attrs.pop('profile', None)
        if isinstance(nested, dict):
            for key, value in nested.items():
                if key in self.allowed_fields and key not in attrs:
                    attrs[key] = value

        unknown = set(attrs) - self.allowed_fields
        if unknown:
            raise serializers.ValidationError(
                {'detail': f'Unsupported profile fields: {", ".join(sorted(unknown))}.'}
            )

        if 'phone' in attrs:
            attrs['phone'] = validate_phone_unique(attrs['phone'], exclude=user)
        if 'pin_code' in attrs:
            attrs['pin_code'] = validate_pincode_value(attrs['pin_code'])
        if 'employment_type' in attrs:
            attrs['employment_type'] = validate_employment_type_value(attrs['employment_type'])
        if 'expected_salary' in attrs and attrs['expected_salary'] is not None:
            try:
                if Decimal(attrs['expected_salary']) <= 0:
                    raise serializers.ValidationError(
                        {'expected_salary': 'Expected pay must be greater than zero.'}
                    )
            except (InvalidOperation, TypeError):
                raise serializers.ValidationError(
                    {'expected_salary': 'Enter a valid amount.'}
                )

        profile_field_names = self.allowed_fields - {'full_name', 'phone'}
        supplied_profile_fields = profile_field_names.intersection(attrs)

        employer_only = set(EMPLOYER_PROFILE_FIELDS) - set(EMPLOYEE_PROFILE_FIELDS)
        employee_only = set(EMPLOYEE_PROFILE_FIELDS) - set(EMPLOYER_PROFILE_FIELDS)

        if user.is_employer:
            invalid = supplied_profile_fields.intersection(employee_only)
            if invalid:
                raise serializers.ValidationError(
                    {'detail': 'Employee fields cannot be updated on an employer account.'}
                )
        elif user.is_employee:
            invalid = supplied_profile_fields.intersection(employer_only)
            if invalid:
                raise serializers.ValidationError(
                    {'detail': 'Employer fields cannot be updated on an employee account.'}
                )

        attrs['_profile_fields'] = supplied_profile_fields
        return attrs

    def update(self, instance, validated_data):
        profile_fields = validated_data.pop('_profile_fields', set())

        with transaction.atomic():
            if 'full_name' in validated_data:
                instance.full_name = validated_data['full_name'].strip()
            if 'phone' in validated_data:
                instance.phone = validated_data['phone']
            instance.save()

            if profile_fields:
                if instance.is_employer:
                    profile, _ = EmployerProfile.objects.get_or_create(user=instance)
                    field_names = EMPLOYER_PROFILE_FIELDS
                else:
                    profile, _ = EmployeeProfile.objects.get_or_create(user=instance)
                    field_names = EMPLOYEE_PROFILE_FIELDS

                for field_name in field_names:
                    if field_name in profile_fields and field_name in validated_data:
                        setattr(profile, field_name, validated_data[field_name])
                profile.save()

        return instance


class WorkerSerializer(serializers.ModelSerializer):
    category = serializers.SerializerMethodField()
    profession = serializers.SerializerMethodField()
    skills = serializers.SerializerMethodField()
    experience = serializers.SerializerMethodField()
    expected_salary = serializers.SerializerMethodField()
    wage_type = serializers.SerializerMethodField()
    employment_type = serializers.SerializerMethodField()
    bio = serializers.SerializerMethodField()
    availability = serializers.SerializerMethodField()
    city = serializers.SerializerMethodField()
    state = serializers.SerializerMethodField()
    area = serializers.SerializerMethodField()
    pin_code = serializers.SerializerMethodField()
    profile_picture = serializers.SerializerMethodField()
    rating = serializers.SerializerMethodField()
    completed_jobs = serializers.SerializerMethodField()
    verification_status = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            'id',
            'full_name',
            'phone',
            'is_verified',
            'verification_status',
            'rating',
            'completed_jobs',
            'created_at',
            'category',
            'profession',
            'skills',
            'experience',
            'expected_salary',
            'wage_type',
            'employment_type',
            'bio',
            'availability',
            'city',
            'state',
            'area',
            'pin_code',
            'profile_picture',
        )
        read_only_fields = fields

    def _profile_value(self, user, field_name):
        profile = getattr(user, 'employee_profile', None)
        if not profile:
            return None
        value = getattr(profile, field_name, None)
        if field_name == 'profile_picture':
            return media_url(value, self.context.get('request'))
        return value

    def get_category(self, user):
        return self._profile_value(user, 'category')

    def get_profession(self, user):
        return self._profile_value(user, 'profession')

    def get_skills(self, user):
        return self._profile_value(user, 'skills')

    def get_experience(self, user):
        return self._profile_value(user, 'experience')

    def get_expected_salary(self, user):
        value = self._profile_value(user, 'expected_salary')
        return str(value) if value is not None else None

    def get_wage_type(self, user):
        return self._profile_value(user, 'wage_type')

    def get_employment_type(self, user):
        return self._profile_value(user, 'employment_type')

    def get_bio(self, user):
        return self._profile_value(user, 'bio')

    def get_availability(self, user):
        return self._profile_value(user, 'availability')

    def get_city(self, user):
        return self._profile_value(user, 'city')

    def get_state(self, user):
        return self._profile_value(user, 'state')

    def get_area(self, user):
        return self._profile_value(user, 'area')

    def get_pin_code(self, user):
        return self._profile_value(user, 'pin_code')

    def get_profile_picture(self, user):
        return self._profile_value(user, 'profile_picture')

    def get_rating(self, user):
        value = self._profile_value(user, 'rating')
        return str(value) if value is not None else '0.00'

    def get_completed_jobs(self, user):
        return self._profile_value(user, 'completed_jobs') or 0

    def get_verification_status(self, user):
        return 'Verified' if user.is_verified else 'Not verified'


class MessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source='sender.full_name', read_only=True)

    class Meta:
        model = Message
        fields = (
            'id',
            'conversation',
            'sender',
            'sender_name',
            'body',
            'is_read',
            'created_at',
        )
        read_only_fields = (
            'id',
            'conversation',
            'sender',
            'sender_name',
            'is_read',
            'created_at',
        )

    def validate_body(self, value):
        body = str(value or '').strip()
        if not body:
            raise serializers.ValidationError('Write a message before sending.')
        if len(body) > 4000:
            raise serializers.ValidationError('Messages must be 4000 characters or fewer.')
        return body


class ConversationSerializer(serializers.ModelSerializer):
    user_id = serializers.UUIDField(write_only=True, required=False)
    employer = serializers.PrimaryKeyRelatedField(read_only=True)
    employee = serializers.PrimaryKeyRelatedField(read_only=True)
    other_user = serializers.SerializerMethodField()
    other_user_id = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()
    subject = serializers.CharField(required=False, allow_blank=True, default='')

    class Meta:
        model = Conversation
        fields = (
            'id',
            'employer',
            'employee',
            'user_id',
            'other_user',
            'other_user_id',
            'subject',
            'last_message',
            'unread_count',
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'employer',
            'employee',
            'other_user',
            'other_user_id',
            'last_message',
            'unread_count',
            'created_at',
            'updated_at',
        )

    def get_other_user(self, conversation):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        other = conversation.other_party(user)
        if not other:
            return None
        return {
            'id': str(other.id),
            'full_name': other.full_name,
            'role': other.role,
            'is_verified': other.is_verified,
            'phone': other.phone if other.role == Role.EMPLOYEE else None,
        }

    def get_other_user_id(self, conversation):
        request = self.context.get('request')
        other = conversation.other_party(getattr(request, 'user', None))
        return str(other.id) if other else None

    def get_last_message(self, conversation):
        message = conversation.messages.last()
        if not message:
            return None
        return MessageSerializer(message, context=self.context).data

    def get_unread_count(self, conversation):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if not user:
            return 0
        return conversation.messages.filter(is_read=False).exclude(sender=user).count()

    def validate(self, attrs):
        if self.instance is not None:
            return attrs

        request = self.context.get('request')
        user = getattr(request, 'user', None)
        other_id = attrs.pop('user_id', None)
        if not user or not user.is_authenticated:
            raise serializers.ValidationError({'detail': 'Authentication is required.'})
        if not other_id:
            raise serializers.ValidationError({'user_id': 'Choose the person to message.'})
        try:
            other = User.objects.get(id=other_id)
        except (User.DoesNotExist, ValueError, TypeError):
            raise serializers.ValidationError({'user_id': 'That account was not found.'})
        if other.id == user.id:
            raise serializers.ValidationError({'user_id': 'You cannot message yourself.'})
        if other.role == user.role:
            raise serializers.ValidationError(
                {'user_id': 'Messaging is only available between employers and workers.'}
            )
        if not user.is_verified or not other.is_verified:
            raise serializers.ValidationError(
                {'detail': 'Both accounts must be verified before messaging.'}
            )
        employer, employee = (
            (user, other) if user.role == Role.EMPLOYER else (other, user)
        )
        if not authorized_pair(employer, employee):
            raise serializers.ValidationError(
                {'detail': 'You can message someone only after a real job, booking or rental interaction.'}
            )
        attrs['_other_user'] = other
        return attrs

    def create(self, validated_data):
        other = validated_data.pop('_other_user')
        user = self.context['request'].user
        try:
            return conversation_for(user, other)
        except IntegrityError:
            employer, employee = (user, other) if user.role == Role.EMPLOYER else (other, user)
            return Conversation.objects.filter(employer=employer, employee=employee).get()
