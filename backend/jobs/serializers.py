from django.db import IntegrityError, transaction
from django.db.models import Q
from rest_framework import serializers

from accounts.models import EmploymentType, Role, WageType
from config.validators import validate_resume_upload

from .models import (
    Application,
    ApplicationStatus,
    HiringRequest,
    HiringStatus,
    JobPost,
    JobStatus,
    Notification,
    SavedJob,
)


LEGACY_EMPLOYMENT_TYPES = {
    'Full-time': 'Full Time',
    'Part-time': 'Part Time',
    'Daily wage': 'Daily Wage',
}


def validate_pin(value):
    if value and (not str(value).isdigit() or len(str(value)) != 6):
        raise serializers.ValidationError('Enter a valid 6-digit PIN code.')
    return value


def normalize_employment_type(value):
    if not value:
        return value
    return LEGACY_EMPLOYMENT_TYPES.get(value, value)


class JobPostSerializer(serializers.ModelSerializer):
    employer_name = serializers.CharField(source='employer.full_name', read_only=True)
    applicant_count = serializers.IntegerField(read_only=True)
    is_saved = serializers.SerializerMethodField()
    salary = serializers.DecimalField(
        source='pay_amount', read_only=True, max_digits=12, decimal_places=2
    )
    payment_frequency = serializers.CharField(source='pay_unit', read_only=True)
    employment_type = serializers.CharField(max_length=40, required=False, allow_blank=True)
    status = serializers.ChoiceField(choices=JobStatus.choices, required=False)

    class Meta:
        model = JobPost
        fields = (
            'id',
            'employer',
            'employer_name',
            'title',
            'description',
            'category',
            'skills',
            'workers_required',
            'city',
            'state',
            'area',
            'pin_code',
            'pay_amount',
            'pay_unit',
            'salary',
            'payment_frequency',
            'employment_type',
            'experience_required',
            'start_date',
            'working_hours',
            'additional_instructions',
            'status',
            'applicant_count',
            'is_saved',
            'latitude',
            'longitude',
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'employer',
            'employer_name',
            'salary',
            'payment_frequency',
            'applicant_count',
            'is_saved',
            'created_at',
            'updated_at',
        )

    def get_is_saved(self, obj):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if not user or not user.is_authenticated or user.role != Role.EMPLOYEE:
            return False
        return SavedJob.objects.filter(worker=user, job=obj).exists()

    def validate_pin_code(self, value):
        return validate_pin(value)

    def validate_employment_type(self, value):
        value = normalize_employment_type(value)
        if value and value not in EmploymentType.values:
            raise serializers.ValidationError('Select a valid employment type.')
        return value

    def validate_pay_unit(self, value):
        if value and value not in WageType.values:
            raise serializers.ValidationError('Select a valid payment frequency.')
        return value

    def validate_workers_required(self, value):
        if value is not None and value < 1:
            raise serializers.ValidationError('At least one worker is required.')
        return value

    def validate(self, attrs):
        request = self.context.get('request')
        if request and getattr(request.user, 'role', None) != Role.EMPLOYER:
            raise serializers.ValidationError(
                {'detail': 'Only employer accounts can publish or edit job posts.'}
            )
        if 'status' in attrs and attrs['status'] not in JobStatus.values:
            raise serializers.ValidationError({'status': 'Select a valid job status.'})
        return attrs


class ApplicationSerializer(serializers.ModelSerializer):
    job_title = serializers.CharField(source='job.title', read_only=True)
    job_city = serializers.CharField(source='job.city', read_only=True)
    worker_name = serializers.CharField(source='worker.full_name', read_only=True)
    employer_name = serializers.CharField(source='job.employer.full_name', read_only=True)
    worker_id = serializers.CharField(source='worker.id', read_only=True)
    employee_id = serializers.CharField(source='worker.id', read_only=True)
    employer_id = serializers.CharField(source='job.employer.id', read_only=True)
    job_id = serializers.IntegerField(source='job.id', read_only=True)
    status = serializers.ChoiceField(choices=ApplicationStatus.choices, required=False)
    resume = serializers.FileField(
        required=False, allow_null=True, validators=[validate_resume_upload]
    )

    class Meta:
        model = Application
        fields = (
            'id',
            'job',
            'job_id',
            'job_title',
            'job_city',
            'worker',
            'worker_id',
            'employee_id',
            'worker_name',
            'employer_id',
            'employer_name',
            'cover_message',
            'cover_note',
            'resume',
            'experience',
            'status',
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'job_id',
            'job_title',
            'job_city',
            'worker',
            'worker_id',
            'employee_id',
            'worker_name',
            'employer_id',
            'employer_name',
            'created_at',
            'updated_at',
        )

    def to_internal_value(self, data):
        values = data.copy()
        if 'cover_message' not in values and 'cover_note' in values:
            values['cover_message'] = values.get('cover_note')
        return super().to_internal_value(values)

    def validate(self, attrs):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if not user or not user.is_authenticated:
            raise serializers.ValidationError({'detail': 'Authentication is required.'})

        if self.instance is None:
            job = attrs.get('job')
            if user.role != Role.EMPLOYEE:
                raise serializers.ValidationError(
                    {'detail': 'Only employee accounts can submit applications.'}
                )
            if not job:
                raise serializers.ValidationError({'job': 'Select a job to apply for.'})
            if job.status != JobStatus.OPEN:
                raise serializers.ValidationError(
                    {'job': 'This job is not accepting applications.'}
                )
            if Application.objects.filter(job=job, worker=user).exists():
                raise serializers.ValidationError(
                    {'job': 'You have already applied to this job.'}
                )
            return attrs

        allowed_statuses = set()
        allowed_fields = {'status'}
        if user.role == Role.EMPLOYEE and self.instance.worker_id == user.id:
            allowed_statuses = {ApplicationStatus.WITHDRAWN}
            if self.instance.status not in {
                ApplicationStatus.SUBMITTED,
                ApplicationStatus.UNDER_REVIEW,
                ApplicationStatus.SHORTLISTED,
            }:
                raise serializers.ValidationError(
                    {'detail': 'This application can no longer be withdrawn.'}
                )
        elif user.role == Role.EMPLOYER and self.instance.job.employer_id == user.id:
            allowed_statuses = {
                ApplicationStatus.UNDER_REVIEW,
                ApplicationStatus.SHORTLISTED,
                ApplicationStatus.ACCEPTED,
                ApplicationStatus.REJECTED,
                ApplicationStatus.COMPLETED,
            }
        else:
            raise serializers.ValidationError(
                {'detail': 'You do not have permission to update this application.'}
            )

        unknown = set(attrs) - allowed_fields
        if unknown:
            raise serializers.ValidationError(
                {'detail': 'Only the application status can be changed after submission.'}
            )
        status = attrs.get('status')
        if status and status not in allowed_statuses:
            raise serializers.ValidationError(
                {'status': 'That status change is not allowed for your role.'}
            )
        return attrs

    def create(self, validated_data):
        validated_data['worker'] = self.context['request'].user
        if not validated_data.get('cover_message'):
            validated_data['cover_message'] = validated_data.get('cover_note', '')
        try:
            with transaction.atomic():
                return super().create(validated_data)
        except IntegrityError as exc:
            raise serializers.ValidationError(
                {'job': 'You have already applied to this job.'}
            ) from exc


class HiringRequestSerializer(serializers.ModelSerializer):
    employer_name = serializers.CharField(source='employer.full_name', read_only=True)
    worker_name = serializers.CharField(source='worker.full_name', read_only=True)
    worker_id = serializers.CharField(source='worker.id', read_only=True)
    employee_id = serializers.CharField(source='worker.id', read_only=True)
    job_title = serializers.CharField(source='job.title', read_only=True, default=None)
    status = serializers.ChoiceField(choices=HiringStatus.choices, required=False)
    work_title = serializers.CharField(max_length=255)
    pin_code = serializers.CharField(max_length=6, required=False, allow_blank=True)
    start_date = serializers.DateField(required=False, allow_null=True)
    payment_type = serializers.ChoiceField(
        choices=WageType.choices, required=False, allow_blank=True
    )

    class Meta:
        model = HiringRequest
        fields = (
            'id',
            'employer',
            'employer_name',
            'worker',
            'worker_id',
            'employee_id',
            'worker_name',
            'job',
            'job_title',
            'work_title',
            'work_description',
            'message',
            'salary',
            'payment_type',
            'city',
            'state',
            'area',
            'pin_code',
            'start_date',
            'duration',
            'working_hours',
            'status',
            'booking',
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'employer',
            'employer_name',
            'worker_id',
            'employee_id',
            'worker_name',
            'job_title',
            'booking',
            'created_at',
            'updated_at',
        )

    def validate_pin_code(self, value):
        return validate_pin(value)

    def validate(self, attrs):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if not user or not user.is_authenticated:
            raise serializers.ValidationError({'detail': 'Authentication is required.'})

        if self.instance is None:
            worker = attrs.get('worker')
            if user.role != Role.EMPLOYER:
                raise serializers.ValidationError(
                    {'detail': 'Only employer accounts can send hiring requests.'}
                )
            if not worker:
                raise serializers.ValidationError({'worker': 'Select a worker to hire.'})
            if worker.role != Role.EMPLOYEE:
                raise serializers.ValidationError(
                    {'worker': 'Hiring requests can only be sent to employee accounts.'}
                )
            if worker.id == user.id:
                raise serializers.ValidationError(
                    {'worker': 'You cannot send a hiring request to yourself.'}
                )
            active = HiringRequest.objects.filter(
                employer=user,
                worker=worker,
                work_title__iexact=(attrs.get('work_title') or '').strip(),
                pin_code=(attrs.get('pin_code') or ''),
                status__in=[HiringStatus.PENDING, HiringStatus.ACCEPTED],
            )
            if active.exists():
                raise serializers.ValidationError(
                    {'detail': 'An active hiring request already exists for this opportunity.'}
                )
            return attrs

        allowed_fields = {'status'}
        if user.role == Role.EMPLOYEE and self.instance.worker_id == user.id:
            allowed_statuses = {HiringStatus.ACCEPTED, HiringStatus.REJECTED}
            if self.instance.status != HiringStatus.PENDING:
                raise serializers.ValidationError(
                    {'detail': 'Only pending requests can be accepted or rejected.'}
                )
        elif user.role == Role.EMPLOYER and self.instance.employer_id == user.id:
            allowed_statuses = {HiringStatus.CANCELLED, HiringStatus.COMPLETED}
            if self.instance.status == HiringStatus.PENDING:
                allowed_statuses.discard(HiringStatus.COMPLETED)
            if self.instance.status != HiringStatus.ACCEPTED:
                allowed_statuses.discard(HiringStatus.COMPLETED)
        else:
            raise serializers.ValidationError(
                {'detail': 'You do not have permission to update this request.'}
            )

        unknown = set(attrs) - allowed_fields
        if unknown:
            raise serializers.ValidationError(
                {'detail': 'Only the request status can be changed after it is sent.'}
            )
        status = attrs.get('status')
        if status and status not in allowed_statuses:
            raise serializers.ValidationError(
                {'status': 'That status change is not allowed for your role.'}
            )
        return attrs

    def create(self, validated_data):
        validated_data['employer'] = self.context['request'].user
        if not validated_data.get('work_description'):
            validated_data['work_description'] = validated_data.get('message', '')
        if not validated_data.get('message'):
            validated_data['message'] = validated_data.get('work_description', '')
        try:
            with transaction.atomic():
                return super().create(validated_data)
        except IntegrityError as exc:
            raise serializers.ValidationError(
                {'detail': 'An active hiring request already exists for this opportunity.'}
            ) from exc


class SavedJobSerializer(serializers.ModelSerializer):
    job_id = serializers.PrimaryKeyRelatedField(
        source='job', queryset=JobPost.objects.all(), write_only=True
    )
    job_title = serializers.CharField(source='job.title', read_only=True)
    job_city = serializers.CharField(source='job.city', read_only=True)
    job_pay_amount = serializers.DecimalField(
        source='job.pay_amount', read_only=True, max_digits=12, decimal_places=2
    )
    job = JobPostSerializer(read_only=True)

    class Meta:
        model = SavedJob
        fields = ('id', 'job', 'job_id', 'job_title', 'job_city', 'job_pay_amount', 'created_at')
        read_only_fields = ('id', 'job', 'job_title', 'job_city', 'job_pay_amount', 'created_at')

    def validate(self, attrs):
        request = self.context.get('request')
        if not request or request.user.role != Role.EMPLOYEE:
            raise serializers.ValidationError(
                {'detail': 'Only employee accounts can save jobs.'}
            )
        if self.instance is None:
            job = attrs.get('job')
            if job and SavedJob.objects.filter(worker=request.user, job=job).exists():
                raise serializers.ValidationError({'job': 'This job is already in your saved list.'})
        return attrs

    def create(self, validated_data):
        validated_data['worker'] = self.context['request'].user
        try:
            with transaction.atomic():
                return super().create(validated_data)
        except IntegrityError as exc:
            raise serializers.ValidationError(
                {'job': 'This job is already in your saved list.'}
            ) from exc


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = (
            'id',
            'title',
            'message',
            'link',
            'category',
            'metadata',
            'is_read',
            'created_at',
        )
        read_only_fields = ('id', 'title', 'message', 'link', 'category', 'metadata', 'created_at')
