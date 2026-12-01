from django.conf import settings
from django.db.models import Case, IntegerField, Q, Value, When
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

from config.query_params import bool_value

from bookings.models import Booking
from jobs.models import (
    Application,
    ApplicationStatus,
    HiringRequest,
    HiringStatus,
    JobPost,
    JobStatus,
    Notification,
)
from jobs.notifications import notify
from jobs.serializers import (
    ApplicationSerializer,
    HiringRequestSerializer,
    JobPostSerializer,
    NotificationSerializer,
)

from .messaging import is_participant
from .models import Conversation, Message, Role, User
from .permissions import IsEmployee, IsEmployer, IsEmployerOnly
from .serializers import (
    ConversationSerializer,
    EmployerRegisterSerializer,
    EmployeeRegisterSerializer,
    LoginSerializer,
    MessageSerializer,
    ProfileUpdateSerializer,
    UserProfileSerializer,
    WorkerSerializer,
)
from .utils.profile import get_profile_completion


def set_refresh_cookie(response, refresh_token):
    max_age = int(api_settings.REFRESH_TOKEN_LIFETIME.total_seconds())
    response.set_cookie(
        settings.REFRESH_COOKIE_NAME,
        str(refresh_token),
        max_age=max_age,
        httponly=True,
        secure=settings.REFRESH_COOKIE_SECURE,
        samesite=settings.REFRESH_COOKIE_SAMESITE,
        path='/api/accounts/',
    )
    return response


def build_auth_response(request, user, message, response_status=status.HTTP_200_OK):
    refresh = RefreshToken.for_user(user)
    profile = UserProfileSerializer(user, context={'request': request}).data
    response = Response(
        {
            'message': message,
            'user': profile,
            'access': str(refresh.access_token),
        },
        status=response_status,
    )
    return set_refresh_cookie(response, refresh)


class EmployerRegisterView(generics.CreateAPIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    serializer_class = EmployerRegisterSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return build_auth_response(
            request,
            user,
            'Employer account created successfully.',
            status.HTTP_201_CREATED,
        )


class EmployeeRegisterView(generics.CreateAPIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    serializer_class = EmployeeRegisterSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return build_auth_response(
            request,
            user,
            'Employee account created successfully.',
            status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        return build_auth_response(request, user, 'Logged in successfully.')


class CookieTokenRefreshView(APIView):
    """Refresh JWT access tokens using the httpOnly refresh cookie."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        refresh_token = request.COOKIES.get(settings.REFRESH_COOKIE_NAME)

        if not refresh_token:
            raise ValidationError({'detail': 'Refresh cookie was not provided.'})

        try:
            refresh = RefreshToken(refresh_token)
        except TokenError:
            raise ValidationError({'detail': 'Refresh token is invalid or expired.'})

        response = Response({'access': str(refresh.access_token)})

        if api_settings.ROTATE_REFRESH_TOKENS:
            if api_settings.BLACKLIST_AFTER_ROTATION:
                try:
                    refresh.blacklist()
                except AttributeError:
                    pass

            refresh.set_jti()
            refresh.set_exp(lifetime=api_settings.REFRESH_TOKEN_LIFETIME)
            set_refresh_cookie(response, refresh)

        return response


class LogoutView(APIView):
    """Clear the refresh cookie even when the access token has expired."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        refresh_token = (
            request.COOKIES.get(settings.REFRESH_COOKIE_NAME)
            or request.data.get('refresh')
        )
        if refresh_token:
            try:
                RefreshToken(refresh_token).blacklist()
            except (TokenError, AttributeError):
                pass

        authorization = request.META.get('HTTP_AUTHORIZATION', '')
        if authorization.startswith('Bearer '):
            try:
                AccessToken(authorization.split(' ', 1)[1]).blacklist()
            except (TokenError, AttributeError):
                pass

        response = Response({'message': 'Logged out successfully.'}, status=status.HTTP_200_OK)
        response.delete_cookie(
            settings.REFRESH_COOKIE_NAME,
            path='/api/accounts/',
            samesite=settings.REFRESH_COOKIE_SAMESITE,
        )
        return response


class ProfileView(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = UserProfileSerializer

    def get_object(self):
        return self.request.user


class ProfileUpdateView(generics.UpdateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = ProfileUpdateSerializer

    def get_object(self):
        return self.request.user

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        if getattr(instance, '_prefetched_objects_cache', None):
            instance._prefetched_objects_cache = {}

        return Response(
            UserProfileSerializer(user, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )

    def partial_update(self, request, *args, **kwargs):
        kwargs['partial'] = True
        return self.update(request, *args, **kwargs)


class WorkerListView(generics.ListAPIView):
    permission_classes = [IsEmployerOnly]
    serializer_class = WorkerSerializer

    def get_queryset(self):
        queryset = User.objects.filter(role=Role.EMPLOYEE).select_related(
            'employee_profile'
        ).order_by('-created_at')
        request = self.request

        skill = (request.query_params.get('skill') or '').strip()
        profession = (request.query_params.get('profession') or '').strip()
        location = (request.query_params.get('location') or '').strip()
        pincode = (request.query_params.get('pin') or request.query_params.get('pincode') or '').strip()
        city = (request.query_params.get('city') or '').strip()
        area = (request.query_params.get('area') or '').strip()
        category = (request.query_params.get('category') or '').strip()
        experience = (request.query_params.get('experience') or '').strip()
        availability = (request.query_params.get('availability') or '').strip()
        min_salary = (request.query_params.get('min_salary') or '').strip()
        max_salary = (request.query_params.get('max_salary') or '').strip()

        if profession:
            queryset = queryset.filter(employee_profile__profession__icontains=profession)
        if city:
            queryset = queryset.filter(employee_profile__city__icontains=city)
        if area:
            queryset = queryset.filter(employee_profile__area__icontains=area)
        if min_salary:
            try:
                queryset = queryset.filter(employee_profile__expected_salary__gte=float(min_salary))
            except ValueError:
                pass
        if max_salary:
            try:
                queryset = queryset.filter(employee_profile__expected_salary__lte=float(max_salary))
            except ValueError:
                pass

        if skill:
            queryset = queryset.filter(
                Q(full_name__icontains=skill)
                | Q(employee_profile__profession__icontains=skill)
                | Q(employee_profile__skills__icontains=skill)
            )
        if location:
            queryset = queryset.filter(
                Q(employee_profile__city__icontains=location)
                | Q(employee_profile__area__icontains=location)
                | Q(employee_profile__state__icontains=location)
            )
        if pincode:
            queryset = queryset.filter(employee_profile__pin_code__startswith=pincode)
        if category:
            queryset = queryset.filter(employee_profile__category__iexact=category)
        if experience:
            queryset = queryset.filter(employee_profile__experience__icontains=experience)
        if availability:
            queryset = queryset.filter(employee_profile__availability__icontains=availability)

        conditions = []
        if pincode:
            conditions.append(When(employee_profile__pin_code__startswith=pincode, then=Value(8)))
        if city:
            conditions.append(When(employee_profile__city__icontains=city, then=Value(4)))
        if area:
            conditions.append(When(employee_profile__area__icontains=area, then=Value(2)))
        if conditions:
            queryset = queryset.annotate(
                location_rank=Case(*conditions, default=Value(0), output_field=IntegerField())
            ).order_by('-location_rank', '-created_at')

        return queryset


class WorkerDetailView(generics.RetrieveAPIView):
    permission_classes = [IsEmployerOnly]
    serializer_class = WorkerSerializer
    lookup_field = 'pk'

    def get_queryset(self):
        return User.objects.filter(role=Role.EMPLOYEE).select_related('employee_profile')


class ConversationListCreateView(generics.ListCreateAPIView):
    """Private threads, only opened after an authorized platform interaction."""

    serializer_class = ConversationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return Conversation.objects.filter(Q(employer=user) | Q(employee=user)).select_related(
            'employer', 'employee'
        ).order_by('-updated_at')

    def perform_create(self, serializer):
        conversation = serializer.save()
        other = conversation.other_party(self.request.user)
        if other:
            notify(
                other,
                'New conversation',
                f'{self.request.user.full_name} started a conversation with you.',
                '/employer/messages' if other.role == Role.EMPLOYER else '/worker/messages',
                category='MESSAGE',
                metadata={'conversation_id': str(conversation.id)},
            )


class ConversationMessagesView(generics.ListCreateAPIView):
    serializer_class = MessageSerializer
    permission_classes = [IsAuthenticated]

    def get_conversation(self):
        conversation = get_object_or_404(Conversation, pk=self.kwargs['conversation_pk'])
        if not is_participant(conversation, self.request.user):
            raise PermissionDenied('You are not a participant of this conversation.')
        return conversation

    def get_queryset(self):
        return self.get_conversation().messages.select_related('sender').order_by('created_at')

    def perform_create(self, serializer):
        conversation = self.get_conversation()
        message = serializer.save(conversation=conversation, sender=self.request.user)
        conversation.save(update_fields=['updated_at'])

        recipient = conversation.other_party(self.request.user)
        unread = conversation.messages.filter(is_read=False).exclude(sender=self.request.user).count()
        if recipient:
            notify(
                recipient,
                'New message',
                f'{self.request.user.full_name}: {message.body[:80]}',
                '/employer/messages' if recipient.role == Role.EMPLOYER else '/worker/messages',
                category='MESSAGE',
                metadata={
                    'conversation_id': str(conversation.id),
                    'message_id': message.id,
                    'unread_count': unread,
                },
            )


class MessageDetailView(generics.UpdateAPIView):
    serializer_class = MessageSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return Message.objects.filter(
            Q(conversation__employer=user) | Q(conversation__employee=user)
        ).select_related('conversation', 'sender')

    def update(self, request, *args, **kwargs):
        allowed = set(request.data or {})
        if allowed - {'is_read'}:
            raise ValidationError({'detail': 'Only the read status can be updated.'})
        message = self.get_object()
        message.is_read = bool_value(request.data.get('is_read'), default=True)
        message.save(update_fields=['is_read'])
        return Response(
            MessageSerializer(message, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )


class MessageUnreadCountView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        count = Message.objects.filter(
            Q(conversation__employer=request.user) | Q(conversation__employee=request.user),
            is_read=False,
        ).exclude(sender=request.user).count()
        return Response({'unread_count': count}, status=status.HTTP_200_OK)


def _serialize_timestamp(value):
    return value.isoformat() if value else None


class EmployerDashboardView(APIView):
    """Role-protected, database-backed overview for employer accounts."""

    permission_classes = [IsAuthenticated, IsEmployer]

    def get(self, request):
        user = request.user
        applications = Application.objects.filter(job__employer=user).select_related(
            'job', 'worker', 'job__employer'
        )
        job_posts = JobPost.objects.filter(employer=user)
        sent_requests = HiringRequest.objects.filter(employer=user).select_related(
            'employer', 'worker', 'job'
        )

        hired_worker_ids = set(
            applications.filter(status=ApplicationStatus.ACCEPTED).values_list('worker_id', flat=True)
        )
        hired_worker_ids.update(
            sent_requests.filter(status=HiringStatus.ACCEPTED).values_list('worker_id', flat=True)
        )

        notifications = Notification.objects.filter(user=user).order_by('-created_at')
        workers = (
            User.objects.filter(role=Role.EMPLOYEE)
            .select_related('employee_profile')
            .exclude(employee_profile__isnull=True)
            .order_by('-created_at')[:4]
        )

        activity = [
            {
                'id': f'application-{item.id}',
                'type': 'application',
                'title': f'{item.worker.full_name} applied to {item.job.title}',
                'description': f'Application · {item.get_status_display()}',
                'status': item.status,
                'timestamp': _serialize_timestamp(item.created_at),
                'link': '/employer/applications',
            }
            for item in applications.order_by('-created_at')[:8]
        ]
        activity += [
            {
                'id': f'hiring-{item.id}',
                'type': 'hiring_request',
                'title': f'Hiring request sent to {item.worker.full_name}',
                'description': f'Direct hiring · {item.get_status_display()}',
                'status': item.status,
                'timestamp': _serialize_timestamp(item.created_at),
                'link': '/employer/direct-hiring',
            }
            for item in sent_requests.order_by('-created_at')[:8]
        ]
        activity = sorted(activity, key=lambda item: item['timestamp'] or '', reverse=True)[:8]

        return Response(
            {
                'role': 'EMPLOYER',
                'user': UserProfileSerializer(user, context={'request': request}).data,
                'stats': {
                    'active_job_posts': job_posts.filter(status=JobStatus.OPEN).count(),
                    'total_applications': applications.count(),
                    'hired_workers': len(hired_worker_ids),
                    'pending_requests': sent_requests.filter(status=HiringStatus.PENDING).count(),
                },
                'recent_applications': ApplicationSerializer(
                    applications.order_by('-created_at')[:5], many=True, context={'request': request}
                ).data,
                'recommended_workers': WorkerSerializer(
                    workers, many=True, context={'request': request}
                ).data,
                'recent_job_posts': JobPostSerializer(
                    job_posts.order_by('-created_at')[:5], many=True, context={'request': request}
                ).data,
                'hiring_activity': activity,
                'quick_actions': [
                    {
                        'label': 'Post a job',
                        'description': 'Publish a new local opportunity.',
                        'icon': 'plus',
                        'link': '/employer/post-job',
                    },
                    {
                        'label': 'Find workers',
                        'description': 'Search by skill or location.',
                        'icon': 'search',
                        'link': '/employer/find-workers',
                    },
                    {
                        'label': 'Direct hiring',
                        'description': 'Invite a worker directly.',
                        'icon': 'users',
                        'link': '/employer/direct-hiring',
                    },
                    {
                        'label': 'Review applications',
                        'description': 'Respond to recent applicants.',
                        'icon': 'clipboard',
                        'link': '/employer/applications',
                    },
                    {
                        'label': 'Browse services',
                        'description': 'Request a local service booking.',
                        'icon': 'sparkles',
                        'link': '/employer/services',
                    },
                    {
                        'label': 'Equipment rentals',
                        'description': 'Find tools and equipment nearby.',
                        'icon': 'calendar',
                        'link': '/employer/rentals',
                    },
                    {
                        'label': 'Payment history',
                        'description': 'Review booking payment records.',
                        'icon': 'briefcase',
                        'link': '/employer/payments',
                    },
                ],
                'profile_completion': get_profile_completion(user),
                'notifications': NotificationSerializer(
                    notifications[:5], many=True, context={'request': request}
                ).data,
                'unread_notifications': notifications.filter(is_read=False).count(),
            }
        )


class EmployeeDashboardView(APIView):
    """Role-protected, database-backed overview for employee accounts."""

    permission_classes = [IsAuthenticated, IsEmployee]

    def get(self, request):
        user = request.user
        applications = Application.objects.filter(worker=user).select_related(
            'job', 'job__employer'
        )
        received_requests = HiringRequest.objects.filter(worker=user).select_related(
            'employer', 'job'
        )
        bookings = Booking.objects.filter(worker=user)
        open_jobs = JobPost.objects.filter(status=JobStatus.OPEN).select_related('employer')

        profile = getattr(user, 'employee_profile', None)
        skill_terms = []
        if profile and profile.skills:
            skill_terms = [term.strip() for term in profile.skills.split(',') if term.strip()][:5]

        recommended_jobs = open_jobs.order_by('-created_at')
        if skill_terms:
            query = Q()
            for term in skill_terms:
                query |= (
                    Q(skills__icontains=term)
                    | Q(title__icontains=term)
                    | Q(category__icontains=term)
                    | Q(description__icontains=term)
                )
            matched = recommended_jobs.filter(query)
            if matched.exists():
                recommended_jobs = matched

        nearby_jobs = open_jobs.order_by('-created_at')
        if profile and (profile.city or profile.area or profile.pin_code):
            location_query = Q()
            if profile.city:
                location_query |= Q(city__icontains=profile.city)
            if profile.area:
                location_query |= Q(area__icontains=profile.area)
            if profile.pin_code:
                location_query |= Q(pin_code__startswith=profile.pin_code[:3])
            nearby_jobs = nearby_jobs.filter(location_query)

        # Accepted applications and accepted direct requests both represent accepted work.
        accepted_keys = {
            f'job-{job_id}'
            for job_id in applications.filter(
                status=ApplicationStatus.ACCEPTED
            ).values_list('job_id', flat=True)
        }
        for request_obj in received_requests.filter(status=HiringStatus.ACCEPTED):
            key = f'job-{request_obj.job_id}' if request_obj.job_id else f'request-{request_obj.id}'
            accepted_keys.add(key)

        status_counts = {value: 0 for value in ApplicationStatus.values}
        for item in applications.values_list('status', flat=True):
            if item in status_counts:
                status_counts[item] += 1

        notifications = Notification.objects.filter(user=user).order_by('-created_at')

        activity = [
            {
                'id': f'application-{item.id}',
                'type': 'application',
                'title': f'Application sent to {item.job.title}',
                'description': f'{item.job.employer.full_name} · {item.get_status_display()}',
                'status': item.status,
                'timestamp': _serialize_timestamp(item.created_at),
                'link': '/worker/applications',
            }
            for item in applications.order_by('-created_at')[:8]
        ]
        activity += [
            {
                'id': f'hiring-{item.id}',
                'type': 'hiring_request',
                'title': f'Hiring request from {item.employer.full_name}',
                'description': f'Direct hiring · {item.get_status_display()}',
                'status': item.status,
                'timestamp': _serialize_timestamp(item.created_at),
                'link': '/worker/hiring-requests',
            }
            for item in received_requests.order_by('-created_at')[:8]
        ]
        activity += [
            {
                'id': f'booking-{item.id}',
                'type': 'booking',
                'title': f'Service booking: {item.title}',
                'description': f'Bookings · {item.get_status_display()}',
                'status': item.status,
                'timestamp': _serialize_timestamp(item.created_at),
                'link': '/worker/my-work',
            }
            for item in bookings.order_by('-created_at')[:8]
        ]
        activity = sorted(activity, key=lambda item: item['timestamp'] or '', reverse=True)[:8]

        return Response(
            {
                'role': 'EMPLOYEE',
                'user': UserProfileSerializer(user, context={'request': request}).data,
                'stats': {
                    'available_jobs': open_jobs.count(),
                    'applied_jobs': applications.count(),
                    'pending_hiring_requests': received_requests.filter(
                        status=HiringStatus.PENDING
                    ).count(),
                    'accepted_jobs': len(accepted_keys),
                    'completed_work': (
                        applications.filter(status=ApplicationStatus.COMPLETED).count()
                        + bookings.filter(status='COMPLETED').count()
                    ),
                },
                'recommended_jobs': JobPostSerializer(
                    recommended_jobs[:4], many=True, context={'request': request}
                ).data,
                'nearby_opportunities': JobPostSerializer(
                    nearby_jobs[:4], many=True, context={'request': request}
                ).data,
                'recent_hiring_requests': HiringRequestSerializer(
                    received_requests.order_by('-created_at')[:5],
                    many=True,
                    context={'request': request},
                ).data,
                'application_status': [
                    {'status': value, 'label': label, 'count': status_counts[value]}
                    for value, label in ApplicationStatus.choices
                ],
                'profile_completion': get_profile_completion(user),
                'work_activity': activity,
                'quick_actions': [
                    {
                        'label': 'Find work',
                        'description': 'Browse fresh local jobs.',
                        'icon': 'search',
                        'link': '/worker/find-work',
                    },
                    {
                        'label': 'Complete profile',
                        'description': 'Improve your job matches.',
                        'icon': 'user',
                        'link': '/worker/profile',
                    },
                    {
                        'label': 'Set availability',
                        'description': 'Tell employers when you can work.',
                        'icon': 'calendar',
                        'link': '/worker/availability',
                    },
                    {
                        'label': 'View applications',
                        'description': 'Track your application status.',
                        'icon': 'clipboard',
                        'link': '/worker/applications',
                    },
                    {
                        'label': 'Publish a service',
                        'description': 'Offer a professional service.',
                        'icon': 'sparkles',
                        'link': '/worker/services',
                    },
                    {
                        'label': 'List rental items',
                        'description': 'Rent out tools and equipment.',
                        'icon': 'calendar',
                        'link': '/worker/rentals',
                    },
                    {
                        'label': 'Payment history',
                        'description': 'Review your payment records.',
                        'icon': 'briefcase',
                        'link': '/worker/payments',
                    },
                ],
                'notifications': NotificationSerializer(
                    notifications[:5], many=True, context={'request': request}
                ).data,
                'unread_notifications': notifications.filter(is_read=False).count(),
            }
        )
