from datetime import datetime, time

from django.db import transaction
from django.db.models import Case, IntegerField, Q, Value, When
from django.utils import timezone
from rest_framework import generics, serializers, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import Role
from accounts.permissions import IsEmployee, IsEmployer
from config.query_params import bool_value, int_param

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
from .notifications import notify as _notify, unread_count
from .permissions import IsJobParticipant, IsSavedJobOwner
from .serializers import (
    ApplicationSerializer,
    HiringRequestSerializer,
    JobPostSerializer,
    NotificationSerializer,
    SavedJobSerializer,
)


def _apply_location_ranking(queryset, params):
    """Prioritise exact city/PIN/area matches; keeps room for GPS later."""
    conditions = []
    city = (params.get('city') or '').strip()
    pincode = (params.get('pin') or params.get('pincode') or '').strip()
    area = (params.get('area') or '').strip()
    if pincode:
        conditions.append(When(pin_code__startswith=pincode, then=Value(8)))
    if city:
        conditions.append(When(city__icontains=city, then=Value(4)))
    if area:
        conditions.append(When(area__icontains=area, then=Value(2)))
    if conditions:
        queryset = queryset.annotate(
            location_rank=Case(*conditions, default=Value(0), output_field=IntegerField())
        )
        return queryset.order_by('-location_rank', '-created_at')
    return queryset.order_by('-created_at')


def _create_booking_for_request(request_obj):
    """Turn an accepted direct hiring request into a real work record."""
    if request_obj.booking_id:
        return request_obj.booking

    from bookings.models import Booking, BookingStatus, BookingType

    scheduled_for = None
    if request_obj.start_date:
        scheduled_for = timezone.make_aware(
            datetime.combine(request_obj.start_date, time.min)
        )

    title = request_obj.work_title
    if not title and request_obj.job_id:
        title = request_obj.job.title
    title = title or 'Direct hiring work'

    booking = Booking.objects.create(
        employer=request_obj.employer,
        worker=request_obj.worker,
        title=title,
        description=request_obj.work_description or request_obj.message,
        scheduled_for=scheduled_for,
        agreed_amount=request_obj.salary,
        city=request_obj.city,
        area=request_obj.area,
        pin_code=request_obj.pin_code,
        status=BookingStatus.CONFIRMED,
        booking_type=BookingType.DIRECT_HIRING,
    )
    request_obj.booking = booking
    request_obj.save(update_fields=['booking', 'updated_at'])
    return booking


class JobListCreateView(generics.ListCreateAPIView):
    serializer_class = JobPostSerializer
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAuthenticated(), IsEmployer()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        queryset = JobPost.objects.select_related('employer')

        if user.role == Role.EMPLOYER:
            queryset = queryset.filter(employer=user)
        else:
            queryset = queryset.filter(status=JobStatus.OPEN)

        params = self.request.query_params
        skill = (params.get('skill') or '').strip()
        location = (params.get('location') or '').strip()
        pincode = (params.get('pin') or params.get('pincode') or '').strip()
        city = (params.get('city') or '').strip()
        area = (params.get('area') or '').strip()
        category = (params.get('category') or '').strip()
        employment_type = (params.get('employment_type') or params.get('type') or '').strip()
        experience = (params.get('experience') or '').strip()
        job_status = (params.get('status') or '').strip()
        min_salary = (params.get('min_salary') or '').strip()
        max_salary = (params.get('max_salary') or '').strip()

        if skill:
            queryset = queryset.filter(
                Q(title__icontains=skill)
                | Q(skills__icontains=skill)
                | Q(category__icontains=skill)
                | Q(description__icontains=skill)
            )
        if location:
            queryset = queryset.filter(
                Q(city__icontains=location) | Q(area__icontains=location) | Q(state__icontains=location)
            )
        if city:
            queryset = queryset.filter(city__icontains=city)
        if area:
            queryset = queryset.filter(area__icontains=area)
        if pincode:
            queryset = queryset.filter(pin_code__startswith=pincode)
        if category:
            queryset = queryset.filter(category__icontains=category)
        if employment_type:
            queryset = queryset.filter(employment_type__iexact=employment_type)
        if experience:
            queryset = queryset.filter(experience_required__icontains=experience)
        if job_status and user.role == Role.EMPLOYER:
            queryset = queryset.filter(status__iexact=job_status)
        if min_salary:
            try:
                queryset = queryset.filter(pay_amount__gte=float(min_salary))
            except ValueError:
                pass
        if max_salary:
            try:
                queryset = queryset.filter(pay_amount__lte=float(max_salary))
            except ValueError:
                pass

        return _apply_location_ranking(queryset, params)

    def perform_create(self, serializer):
        serializer.save(employer=self.request.user)


class JobDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = JobPostSerializer
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        if self.request.method in {'PUT', 'PATCH', 'DELETE'}:
            return [IsAuthenticated(), IsEmployer()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        queryset = JobPost.objects.select_related('employer')
        if self.request.method in {'PUT', 'PATCH', 'DELETE'} or user.role == Role.EMPLOYER:
            return queryset.filter(employer=user)
        return queryset.filter(status=JobStatus.OPEN)

    def perform_update(self, serializer):
        if serializer.instance.employer_id != self.request.user.id:
            raise PermissionDenied('You can only edit your own job posts.')
        serializer.save()

    def perform_destroy(self, instance):
        if instance.employer_id != self.request.user.id:
            raise PermissionDenied('You can only delete your own job posts.')
        instance.delete()


class JobStatusView(APIView):
    """Explicit pause / reopen / close action for a job the employer owns."""

    permission_classes = [IsAuthenticated, IsEmployer]

    def post(self, request, pk):
        job = generics.get_object_or_404(JobPost, pk=pk, employer=request.user)
        new_status = (request.data.get('status') or '').upper()
        if new_status not in JobStatus.values:
            return Response(
                {'status': 'Select a valid job status.'}, status=status.HTTP_400_BAD_REQUEST
            )
        job.status = new_status
        job.save(update_fields=['status', 'updated_at'])
        return Response(
            JobPostSerializer(job, context={'request': request}).data, status=status.HTTP_200_OK
        )


class ApplicationListCreateView(generics.ListCreateAPIView):
    serializer_class = ApplicationSerializer
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAuthenticated(), IsEmployee()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        queryset = Application.objects.select_related('job', 'worker', 'job__employer')
        if user.role == Role.EMPLOYER:
            queryset = queryset.filter(job__employer=user)
        else:
            queryset = queryset.filter(worker=user)

        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status__iexact=status_filter)
        job_id = int_param(self.request.query_params, 'job')
        if job_id:
            queryset = queryset.filter(job_id=job_id)
        return queryset.order_by('-created_at')

    def perform_create(self, serializer):
        application = serializer.save()
        _notify(
            application.job.employer,
            'New job application',
            f'{application.worker.full_name} applied to “{application.job.title}”.',
            '/employer/applications',
            category='APPLICATION',
        )
        _notify(
            application.worker,
            'Application submitted',
            f'Your application for “{application.job.title}” was sent successfully.',
            '/worker/applications',
            category='APPLICATION',
        )


class ApplicationDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ApplicationSerializer
    permission_classes = [IsAuthenticated, IsJobParticipant]

    def get_queryset(self):
        user = self.request.user
        queryset = Application.objects.select_related('job', 'worker', 'job__employer')
        if user.role == Role.EMPLOYER:
            return queryset.filter(job__employer=user)
        return queryset.filter(worker=user)

    def perform_update(self, serializer):
        if not self.request.user.is_employer or serializer.instance.job.employer_id != self.request.user.id:
            raise PermissionDenied('Only the employer who posted this job can update an application.')
        previous_status = serializer.instance.status
        application = serializer.save()
        if previous_status != application.status:
            _notify(
                application.worker,
                'Application update',
                f'Your application for “{application.job.title}” is now {application.get_status_display().lower()}.',
                '/worker/applications',
                category='APPLICATION',
            )

    def perform_destroy(self, instance):
        """Withdrawal is a soft status change so the employee can still track it."""
        if self.request.user.role != Role.EMPLOYEE or instance.worker_id != self.request.user.id:
            raise PermissionDenied('Only the applicant can withdraw an application.')
        if instance.status not in {
            ApplicationStatus.SUBMITTED,
            ApplicationStatus.UNDER_REVIEW,
            ApplicationStatus.SHORTLISTED,
        }:
            raise PermissionDenied('This application can no longer be withdrawn.')
        instance.status = ApplicationStatus.WITHDRAWN
        instance.save(update_fields=['status', 'updated_at'])
        _notify(
            instance.job.employer,
            'Application withdrawn',
            f'{instance.worker.full_name} withdrew their application for “{instance.job.title}”.',
            '/employer/applications',
            category='APPLICATION',
        )


class HiringRequestListCreateView(generics.ListCreateAPIView):
    serializer_class = HiringRequestSerializer
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAuthenticated(), IsEmployer()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        queryset = HiringRequest.objects.select_related('employer', 'worker', 'job')
        if user.is_employer:
            queryset = queryset.filter(employer=user)
        else:
            queryset = queryset.filter(worker=user)

        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status__iexact=status_filter)
        return queryset.order_by('-created_at')

    def perform_create(self, serializer):
        request_obj = serializer.save()
        title = request_obj.work_title or (
            request_obj.job.title if request_obj.job_id else 'Direct hiring request'
        )
        _notify(
            request_obj.worker,
            'New hiring request',
            f'{request_obj.employer.full_name} sent you a hiring request for {title}.',
            '/worker/hiring-requests',
            category='HIRING',
        )
        _notify(
            request_obj.employer,
            'Hiring request sent',
            f'Your request for {title} was sent to {request_obj.worker.full_name}.',
            '/employer/direct-hiring',
            category='HIRING',
        )


class HiringRequestDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = HiringRequestSerializer
    permission_classes = [IsAuthenticated, IsJobParticipant]

    def get_queryset(self):
        user = self.request.user
        queryset = HiringRequest.objects.select_related('employer', 'worker', 'job')
        if user.is_employer:
            return queryset.filter(employer=user)
        return queryset.filter(worker=user)

    def perform_update(self, serializer):
        # Lock the row so concurrent accept/reject calls cannot create two bookings.
        with transaction.atomic():
            serializer.instance = HiringRequest.objects.select_for_update().get(
                pk=serializer.instance.pk
            )
            previous_status = serializer.instance.status
            request_obj = serializer.save()
            title = request_obj.work_title or (
                request_obj.job.title if request_obj.job_id else 'Direct hiring request'
            )
            if previous_status != request_obj.status and request_obj.status == HiringStatus.ACCEPTED:
                _create_booking_for_request(request_obj)
                request_obj.refresh_from_db()
                _notify(
                    request_obj.employer,
                    'Hiring request accepted',
                    f'{request_obj.worker.full_name} accepted your request for {title}. A work record was created.',
                    '/employer/service-bookings',
                    category='HIRING',
                    metadata={'booking_id': request_obj.booking_id},
                )
                _notify(
                    request_obj.worker,
                    'Hiring request accepted',
                    f'You accepted {request_obj.employer.full_name}’s request for {title}.',
                    '/worker/my-work',
                    category='HIRING',
                    metadata={'booking_id': request_obj.booking_id},
                )
            elif previous_status != request_obj.status:
                _notify(
                    request_obj.employer
                    if request_obj.status in {HiringStatus.REJECTED, HiringStatus.CANCELLED}
                    else request_obj.worker,
                    'Hiring request update',
                    f'{request_obj.get_status_display()} · {title}',
                    '/employer/direct-hiring'
                    if request_obj.status in {HiringStatus.REJECTED, HiringStatus.CANCELLED}
                    else '/worker/hiring-requests',
                    category='HIRING',
                )

    def perform_destroy(self, instance):
        if self.request.user.role != Role.EMPLOYER or instance.employer_id != self.request.user.id:
            raise PermissionDenied('Only the employer who sent this request can cancel it.')
        if instance.status != HiringStatus.PENDING:
            raise PermissionDenied('Only pending requests can be cancelled.')
        instance.status = HiringStatus.CANCELLED
        instance.save(update_fields=['status', 'updated_at'])
        _notify(
            instance.worker,
            'Hiring request cancelled',
            f'{instance.employer.full_name} cancelled the request for {instance.work_title}.',
            '/worker/hiring-requests',
            category='HIRING',
        )


class SavedJobListCreateView(generics.ListCreateAPIView):
    serializer_class = SavedJobSerializer
    permission_classes = [IsAuthenticated, IsEmployee]

    def get_queryset(self):
        return (
            SavedJob.objects.filter(worker=self.request.user)
            .select_related('job', 'job__employer')
            .order_by('-created_at')
        )

    def perform_create(self, serializer):
        serializer.save(worker=self.request.user)


class SavedJobDetailView(generics.DestroyAPIView):
    serializer_class = SavedJobSerializer
    permission_classes = [IsAuthenticated, IsEmployee, IsSavedJobOwner]

    def get_queryset(self):
        return SavedJob.objects.filter(worker=self.request.user).select_related('job')


class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user).select_related('user').order_by('-created_at')


class NotificationDetailView(generics.UpdateAPIView):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user)

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        allowed = set(request.data or {})
        if allowed - {'is_read'}:
            raise serializers.ValidationError({'detail': 'Only the read status can be updated.'})
        serializer = self.get_serializer(
            instance,
            data={'is_read': bool_value(request.data.get('is_read'), default=True)},
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)


class NotificationUnreadCountView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({'unread_count': unread_count(request.user)}, status=status.HTTP_200_OK)


class NotificationReadAllView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        updated = Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return Response({'updated': updated, 'unread_count': 0}, status=status.HTTP_200_OK)
