from django.db.models import Q
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import Role
from accounts.permissions import IsEmployer
from config.query_params import int_param, uuid_param
from jobs.models import HiringStatus
from jobs.notifications import notify

from .models import Booking, BookingStatus, Review
from .permissions import IsBookingParticipant
from .reputation import refresh_completed_jobs, refresh_reputation
from .serializers import (
    BookingSerializer,
    BookingStatusSerializer,
    ReviewSerializer,
    ServiceBookingRequestSerializer,
)


def _booking_link(booking):
    return '/employer/service-bookings'


def _linked_hiring_request(booking):
    try:
        return booking.hiring_request
    except Exception:
        return None


def _notify_status_change(booking, previous_status, actor):
    if previous_status == booking.status:
        return
    recipient = booking.worker if actor.id == booking.employer_id else booking.employer
    notify(
        recipient,
        'Booking update',
        f'“{booking.title}” is now {booking.get_status_display().lower()}.',
        '/worker/my-work' if recipient.id == booking.worker_id else _booking_link(booking),
        category='BOOKING',
        metadata={'booking_id': booking.id, 'status': booking.status},
    )
    if booking.status == BookingStatus.COMPLETED:
        refresh_completed_jobs(booking.worker)
        request_obj = _linked_hiring_request(booking)
        if request_obj and request_obj.status != HiringStatus.COMPLETED:
            request_obj.status = HiringStatus.COMPLETED
            request_obj.save(update_fields=['status', 'updated_at'])


class BookingListCreateView(generics.ListCreateAPIView):
    serializer_class = BookingSerializer
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAuthenticated(), IsEmployer()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        queryset = Booking.objects.filter(Q(employer=user) | Q(worker=user))
        queryset = queryset.select_related(
            'employer', 'worker', 'service', 'hiring_request'
        ).order_by('-created_at')

        params = self.request.query_params
        status_filter = (params.get('status') or '').strip()
        if status_filter:
            queryset = queryset.filter(status__iexact=status_filter)
        booking_type = (params.get('booking_type') or params.get('type') or '').strip()
        if booking_type:
            queryset = queryset.filter(booking_type__iexact=booking_type)
        if str(params.get('history', '')).lower() in {'1', 'true', 'yes'}:
            queryset = queryset.filter(
                status__in=[BookingStatus.COMPLETED, BookingStatus.CANCELLED]
            )
        if str(params.get('upcoming', '')).lower() in {'1', 'true', 'yes'}:
            queryset = queryset.filter(
                status__in=[BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.IN_PROGRESS]
            )
        return queryset

    def perform_create(self, serializer):
        booking = serializer.save()
        notify(
            booking.worker,
            'New booking request',
            f'{booking.employer.full_name} requested “{booking.title}”.',
            '/worker/my-work',
            category='BOOKING',
            metadata={'booking_id': booking.id},
        )


class BookingDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = BookingSerializer
    permission_classes = [IsAuthenticated, IsBookingParticipant]

    def get_queryset(self):
        user = self.request.user
        return Booking.objects.filter(Q(employer=user) | Q(worker=user)).select_related(
            'employer', 'worker', 'service', 'hiring_request'
        )

    def get_serializer_class(self):
        if self.request.method in {'PUT', 'PATCH'}:
            payload = self.request.data or {}
            if set(payload.keys()) == {'status'}:
                return BookingStatusSerializer
        return BookingSerializer

    def perform_update(self, serializer):
        previous_status = serializer.instance.status
        booking = serializer.save()
        _notify_status_change(booking, previous_status, self.request.user)


class BookingStatusView(APIView):
    """Explicit confirm / start / complete / cancel action for participants."""

    permission_classes = [IsAuthenticated, IsBookingParticipant]

    def get_object(self, pk):
        booking = generics.get_object_or_404(Booking, pk=pk)
        self.check_object_permissions(self.request, booking)
        return booking

    def post(self, request, pk):
        booking = self.get_object(pk)
        serializer = BookingStatusSerializer(
            booking, data=request.data, partial=True, context={'request': request}
        )
        serializer.is_valid(raise_exception=True)
        previous_status = booking.status
        booking = serializer.save()
        _notify_status_change(booking, previous_status, request.user)
        return Response(
            BookingSerializer(booking, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )


class BookingCancelView(APIView):
    permission_classes = [IsAuthenticated, IsBookingParticipant]

    def post(self, request, pk):
        booking = generics.get_object_or_404(Booking, pk=pk)
        if request.user.id not in {booking.employer_id, booking.worker_id}:
            raise PermissionDenied('Only booking participants can cancel a booking.')
        if booking.status in {BookingStatus.COMPLETED, BookingStatus.CANCELLED}:
            return Response(
                {'detail': 'This booking can no longer be cancelled.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        previous_status = booking.status
        booking.status = BookingStatus.CANCELLED
        booking.save(update_fields=['status', 'updated_at'])
        _notify_status_change(booking, previous_status, request.user)
        return Response(BookingSerializer(booking, context={'request': request}).data)


class ServiceBookingRequestView(generics.CreateAPIView):
    """Employers turn a service listing into a pending booking."""

    serializer_class = ServiceBookingRequestSerializer
    permission_classes = [IsAuthenticated, IsEmployer]

    def perform_create(self, serializer):
        booking = serializer.save()
        notify(
            booking.worker,
            'New service booking request',
            f'{booking.employer.full_name} requested “{booking.title}”.',
            '/worker/my-work',
            category='BOOKING',
            metadata={'booking_id': booking.id, 'service_id': booking.service_id},
        )
        notify(
            booking.employer,
            'Service request sent',
            f'Your request for “{booking.title}” was sent to {booking.worker.full_name}.',
            '/employer/service-bookings',
            category='BOOKING',
            metadata={'booking_id': booking.id},
        )


class ReviewListCreateView(generics.ListCreateAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        queryset = Review.objects.select_related(
            'reviewer', 'reviewed_user', 'booking'
        ).filter(Q(reviewer=user) | Q(reviewed_user=user))
        params = self.request.query_params
        reviewed_user_value = params.get('user') or params.get('reviewed_user')
        reviewed_user = uuid_param({**params.dict(), 'reviewed_user': reviewed_user_value}, 'reviewed_user')
        booking_id = int_param(params, 'booking')
        if reviewed_user:
            queryset = queryset.filter(reviewed_user_id=reviewed_user)
        if booking_id:
            queryset = queryset.filter(booking_id=booking_id)
        return queryset.order_by('-created_at')

    def perform_create(self, serializer):
        review = serializer.save()
        refresh_reputation(review.reviewed_user)
        notify(
            review.reviewed_user,
            'New review received',
            f'{review.reviewer.full_name} rated your work {review.rating}/5.',
            '/worker/reviews' if getattr(review.reviewed_user, 'role', None) == Role.EMPLOYEE else '/employer/dashboard',
            category='REVIEW',
            metadata={'review_id': review.id, 'booking_id': review.booking_id},
        )


class ReviewDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return Review.objects.filter(Q(reviewer=user) | Q(reviewed_user=user)).select_related(
            'reviewer', 'reviewed_user', 'booking'
        )

    def perform_update(self, serializer):
        review = serializer.save()
        refresh_reputation(review.reviewed_user)

    def perform_destroy(self, instance):
        if instance.reviewer_id != self.request.user.id:
            raise PermissionDenied('Only the reviewer can delete a review.')
        reviewed_user = instance.reviewed_user
        instance.delete()
        refresh_reputation(reviewed_user)
