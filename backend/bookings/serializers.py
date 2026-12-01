from django.db import IntegrityError, transaction
from rest_framework import serializers

from accounts.models import Role, User
from services.models import ServiceListing

from .models import (
    Booking,
    BookingStatus,
    BookingType,
    Review,
)


EMPLOYER_TRANSITIONS = {
    BookingStatus.PENDING: {BookingStatus.CANCELLED},
    BookingStatus.CONFIRMED: {BookingStatus.CANCELLED},
    BookingStatus.IN_PROGRESS: set(),
    BookingStatus.COMPLETED: set(),
    BookingStatus.CANCELLED: set(),
}

EMPLOYEE_TRANSITIONS = {
    BookingStatus.PENDING: {BookingStatus.CONFIRMED, BookingStatus.CANCELLED},
    BookingStatus.CONFIRMED: {BookingStatus.IN_PROGRESS, BookingStatus.CANCELLED},
    BookingStatus.IN_PROGRESS: {BookingStatus.COMPLETED},
    BookingStatus.COMPLETED: set(),
    BookingStatus.CANCELLED: set(),
}

ALLOWED_TRANSITIONS = {
    Role.EMPLOYER: EMPLOYER_TRANSITIONS,
    Role.EMPLOYEE: EMPLOYEE_TRANSITIONS,
}


class BookingSerializer(serializers.ModelSerializer):
    employer_name = serializers.CharField(source='employer.full_name', read_only=True)
    worker_name = serializers.CharField(source='worker.full_name', read_only=True)
    service_title = serializers.CharField(source='service.title', read_only=True, default=None)
    worker_id = serializers.PrimaryKeyRelatedField(
        source='worker',
        queryset=User.objects.filter(role=Role.EMPLOYEE),
        write_only=True,
    )
    status = serializers.ChoiceField(choices=BookingStatus.choices, required=False, read_only=True)
    booking_type = serializers.ChoiceField(choices=BookingType.choices, required=False)

    class Meta:
        model = Booking
        fields = (
            'id',
            'employer',
            'employer_name',
            'worker',
            'worker_name',
            'worker_id',
            'service',
            'service_title',
            'title',
            'description',
            'scheduled_for',
            'agreed_amount',
            'city',
            'area',
            'pin_code',
            'status',
            'booking_type',
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'employer',
            'employer_name',
            'worker',
            'worker_name',
            'service_title',
            'status',
            'created_at',
            'updated_at',
        )

    def validate_pin_code(self, value):
        if value and (not str(value).isdigit() or len(str(value)) != 6):
            raise serializers.ValidationError('Enter a valid 6-digit PIN code.')
        return value

    def validate(self, attrs):
        request = self.context.get('request')
        worker = attrs.get('worker')
        service = attrs.get('service')

        if request and request.user.is_authenticated and self.instance is None:
            if request.user.role != Role.EMPLOYER:
                raise serializers.ValidationError(
                    {'detail': 'Only employer accounts can create bookings.'}
                )
            if worker and worker.id == request.user.id:
                raise serializers.ValidationError(
                    {'worker_id': 'An employer cannot book themselves.'}
                )
            if service and worker and service.owner_id != worker.id:
                raise serializers.ValidationError(
                    {'service': 'The selected service is not offered by this worker.'}
                )
            attrs.setdefault('booking_type', BookingType.MANUAL)

        if self.instance and request and request.user.is_authenticated:
            if self.instance.employer_id != request.user.id:
                raise serializers.ValidationError(
                    {'detail': 'Only the employer who created this booking can edit its details.'}
                )
            if 'booking_type' in attrs:
                attrs.pop('booking_type')
        return attrs

    def create(self, validated_data):
        validated_data['employer'] = self.context['request'].user
        return super().create(validated_data)


class BookingStatusSerializer(serializers.ModelSerializer):
    status = serializers.ChoiceField(choices=BookingStatus.choices, required=True)

    class Meta:
        model = Booking
        fields = ('id', 'status', 'updated_at')
        read_only_fields = ('id', 'updated_at')

    def validate_status(self, value):
        instance = self.instance
        if not instance:
            return value
        request = self.context.get('request')
        role = getattr(getattr(request, 'user', None), 'role', None)
        allowed = ALLOWED_TRANSITIONS.get(role, {}).get(instance.status, set())
        if value not in allowed:
            raise serializers.ValidationError(
                f'Cannot change a {instance.get_status_display().lower()} booking to '
                f'{dict(BookingStatus.choices)[value].lower()}.'
            )
        return value

    def validate(self, attrs):
        request = self.context.get('request')
        instance = self.instance
        if request and instance and request.user.id not in {instance.employer_id, instance.worker_id}:
            raise serializers.ValidationError(
                {'detail': 'Only booking participants can update booking status.'}
            )
        return attrs


class ServiceBookingRequestSerializer(serializers.ModelSerializer):
    service = serializers.PrimaryKeyRelatedField(
        queryset=ServiceListing.objects.filter(is_active=True)
    )
    status = serializers.CharField(read_only=True)

    class Meta:
        model = Booking
        fields = (
            'id',
            'service',
            'title',
            'description',
            'scheduled_for',
            'agreed_amount',
            'city',
            'area',
            'pin_code',
            'status',
            'booking_type',
            'created_at',
        )
        read_only_fields = ('id', 'title', 'status', 'booking_type', 'created_at')

    def validate(self, attrs):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        service = attrs.get('service')
        if not user or not user.is_authenticated or user.role != Role.EMPLOYER:
            raise serializers.ValidationError(
                {'detail': 'Only employer accounts can request service bookings.'}
            )
        if service.owner_id == user.id:
            raise serializers.ValidationError(
                {'service': 'You cannot book your own service listing.'}
            )
        if service.owner.role != Role.EMPLOYEE:
            raise serializers.ValidationError(
                {'service': 'This service provider is not available for bookings.'}
            )
        return attrs

    def create(self, validated_data):
        service = validated_data.pop('service')
        request = self.context['request']
        agreed_amount = validated_data.get('agreed_amount') or service.price
        return Booking.objects.create(
            employer=request.user,
            worker=service.owner,
            service=service,
            title=validated_data.get('title') or service.title,
            description=validated_data.get('description') or '',
            scheduled_for=validated_data.get('scheduled_for'),
            agreed_amount=agreed_amount,
            city=validated_data.get('city') or service.city,
            area=validated_data.get('area') or service.area,
            pin_code=validated_data.get('pin_code') or service.pin_code,
            status=BookingStatus.PENDING,
            booking_type=BookingType.SERVICE,
        )


class ReviewSerializer(serializers.ModelSerializer):
    reviewer_name = serializers.CharField(source='reviewer.full_name', read_only=True)
    reviewed_user_name = serializers.CharField(source='reviewed_user.full_name', read_only=True)
    booking_title = serializers.CharField(source='booking.title', read_only=True)
    reviewed_user = serializers.PrimaryKeyRelatedField(read_only=True)
    reviewer = serializers.PrimaryKeyRelatedField(read_only=True)
    booking = serializers.PrimaryKeyRelatedField(queryset=Booking.objects.all())

    class Meta:
        model = Review
        fields = (
            'id',
            'booking',
            'booking_title',
            'reviewer',
            'reviewer_name',
            'reviewed_user',
            'reviewed_user_name',
            'rating',
            'review',
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'booking_title',
            'reviewer',
            'reviewer_name',
            'reviewed_user',
            'reviewed_user_name',
            'created_at',
            'updated_at',
        )

    def validate_rating(self, value):
        if not 1 <= value <= 5:
            raise serializers.ValidationError('Rating must be between 1 and 5.')
        return value

    def validate(self, attrs):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        booking = attrs.get('booking') or (self.instance.booking if self.instance else None)

        if not user or not user.is_authenticated:
            raise serializers.ValidationError({'detail': 'Authentication is required.'})
        if not booking:
            raise serializers.ValidationError({'booking': 'Select a completed booking.'})
        if user.id not in {booking.employer_id, booking.worker_id}:
            raise serializers.ValidationError(
                {'detail': 'Only booking participants can write a review.'}
            )
        if booking.status != BookingStatus.COMPLETED:
            raise serializers.ValidationError(
                {'booking': 'Reviews are only allowed after the booking is completed.'}
            )

        other_party = booking.worker if user.id == booking.employer_id else booking.employer
        attrs['reviewed_user'] = other_party

        if self.instance is None:
            if Review.objects.filter(booking=booking, reviewer=user).exists():
                raise serializers.ValidationError(
                    {'detail': 'You have already reviewed this booking.'}
                )
        elif self.instance.reviewer_id != user.id:
            raise serializers.ValidationError(
                {'detail': 'Only the reviewer can edit this review.'}
            )
        return attrs

    def create(self, validated_data):
        validated_data['reviewer'] = self.context['request'].user
        try:
            with transaction.atomic():
                return super().create(validated_data)
        except IntegrityError as exc:
            raise serializers.ValidationError(
                {'detail': 'You have already reviewed this booking.'}
            ) from exc
