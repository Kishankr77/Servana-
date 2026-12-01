"""End-to-end API verification for Phase 2 authentication and RBAC."""

import io

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import connection
from django.test import TestCase
from PIL import Image
from rest_framework import status
from rest_framework.test import APIClient

from accounts.models import Conversation, EmployerProfile, EmployeeProfile, Message, Role
from bookings.models import Booking, BookingStatus, Review
from jobs.models import (
    Application,
    ApplicationStatus,
    HiringRequest,
    HiringStatus,
    JobPost,
    JobStatus,
    Notification,
    SavedJob,
)
from payments.models import Payment, PaymentStatus, Transaction
from rentals.models import RentalCategory, RentalListing, RentalRequest, RentalRequestStatus
from services.models import ServiceCategory, ServiceListing

User = get_user_model()

EMPLOYER_PAYLOAD = {
    'full_name': 'Aarav Mehta',
    'email': 'aarav@example.com',
    'phone': '9876543210',
    'password': 'StrongPass123',
    'confirm_password': 'StrongPass123',
    'business_name': 'Mehta Services',
    'business_type': 'Small business',
    'city': 'Bengaluru',
    'state': 'Karnataka',
    'area': 'Indiranagar',
    'pin_code': '560038',
}

EMPLOYEE_PAYLOAD = {
    'full_name': 'Rohit Sharma',
    'email': 'rohit@example.com',
    'phone': '9876543211',
    'password': 'StrongPass123',
    'confirm_password': 'StrongPass123',
    'category': 'Skilled Workers',
    'profession': 'Electrician',
    'skills': 'Wiring, Appliance repair',
    'experience': '3 - 5 years',
    'expected_salary': '650.00',
    'wage_type': 'Per day',
    'employment_type': 'Full-time',
    'bio': 'Experienced electrician handling residential and small commercial wiring projects.',
    'availability': 'Available now',
    'trade_specialty': 'Residential electrical work',
    'city': 'Bengaluru',
    'state': 'Karnataka',
    'area': 'Jayanagar',
    'pin_code': '560011',
}


class AuthFlowTests(TestCase):
    """Registration, login, JWT refresh, profile and password behaviour."""

    def setUp(self):
        self.client = APIClient()

    def authenticate(self, user):
        response = self.client.post(
            '/api/accounts/login/',
            {'identifier': user.email, 'password': 'StrongPass123'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        access = response.data['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')
        return response

    def test_employer_registration_creates_user_profile_and_tokens(self):
        response = self.client.post(
            '/api/accounts/register/employer/', EMPLOYER_PAYLOAD, format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        self.assertTrue(response.data['access'])
        self.assertEqual(response.data['user']['role'], Role.EMPLOYER)
        self.assertIn('servana_refresh_token', self.client.cookies)

        user = User.objects.get(email='aarav@example.com')
        self.assertEqual(user.role, Role.EMPLOYER)
        self.assertTrue(user.check_password('StrongPass123'))
        self.assertEqual(user.employer_profile.business_name, 'Mehta Services')
        self.assertEqual(user.employer_profile.pin_code, '560038')
        self.assertFalse(hasattr(user, 'employee_profile'))

    def test_employee_registration_with_image_creates_profile(self):
        image = Image.new('RGB', (40, 40), color='teal')
        buffer = io.BytesIO()
        image.save(buffer, format='PNG')
        buffer.seek(0)

        payload = dict(EMPLOYEE_PAYLOAD)
        payload['profile_picture'] = SimpleUploadedFile(
            'photo.png', buffer.read(), content_type='image/png'
        )
        response = self.client.post(
            '/api/accounts/register/employee/', payload, format='multipart'
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        self.assertEqual(response.data['user']['role'], Role.EMPLOYEE)

        user = User.objects.get(email='rohit@example.com')
        self.assertEqual(user.employee_profile.profession, 'Electrician')
        self.assertTrue(user.employee_profile.profile_picture)
        self.assertFalse(hasattr(user, 'employer_profile'))

    def test_volunteer_registration_does_not_require_salary(self):
        payload = dict(EMPLOYEE_PAYLOAD)
        payload.update(
            {
                'email': 'volunteer@example.com',
                'phone': '9876543212',
                'category': 'Volunteers',
                'cause_interest': 'Education',
            }
        )
        payload.pop('expected_salary')
        payload.pop('wage_type')
        payload.pop('trade_specialty')

        response = self.client.post(
            '/api/accounts/register/employee/', payload, format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        profile = EmployeeProfile.objects.get(user__email='volunteer@example.com')
        self.assertIsNone(profile.expected_salary)
        self.assertTrue(profile.is_volunteer)

    def test_duplicate_email_and_phone_are_rejected(self):
        self.client.post('/api/accounts/register/employer/', EMPLOYER_PAYLOAD, format='json')

        duplicate = dict(EMPLOYER_PAYLOAD, email='aarav@example.com', phone='9876543215')
        response = self.client.post(
            '/api/accounts/register/employer/', duplicate, format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('email', response.data)

        duplicate = dict(EMPLOYER_PAYLOAD, email='other@example.com', phone='9876543210')
        response = self.client.post(
            '/api/accounts/register/employer/', duplicate, format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('phone', response.data)

    def test_password_validation_and_mismatch(self):
        payload = dict(EMPLOYER_PAYLOAD, confirm_password='DifferentPass123')
        response = self.client.post(
            '/api/accounts/register/employer/', payload, format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('confirm_password', response.data)

        payload = dict(EMPLOYER_PAYLOAD, password='short', confirm_password='short')
        response = self.client.post(
            '/api/accounts/register/employer/', payload, format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('password', response.data)

    def test_login_by_email_and_phone(self):
        self.client.post('/api/accounts/register/employer/', EMPLOYER_PAYLOAD, format='json')
        self.client.credentials()

        by_email = self.client.post(
            '/api/accounts/login/',
            {'identifier': 'AARAV@example.com', 'password': 'StrongPass123'},
            format='json',
        )
        self.assertEqual(by_email.status_code, status.HTTP_200_OK, by_email.data)
        self.assertEqual(by_email.data['user']['role'], Role.EMPLOYER)

        by_phone = self.client.post(
            '/api/accounts/login/',
            {'identifier': '9876543210', 'password': 'StrongPass123'},
            format='json',
        )
        self.assertEqual(by_phone.status_code, status.HTTP_200_OK, by_phone.data)

        bad = self.client.post(
            '/api/accounts/login/',
            {'identifier': 'aarav@example.com', 'password': 'WrongPass123'},
            format='json',
        )
        self.assertEqual(bad.status_code, status.HTTP_400_BAD_REQUEST)

    def test_jwt_refresh_uses_cookie_and_logout_blacklists_it(self):
        login = self.client.post(
            '/api/accounts/register/employer/', EMPLOYER_PAYLOAD, format='json'
        )
        self.assertIn('servana_refresh_token', self.client.cookies)

        refresh = self.client.post('/api/accounts/token/refresh/', {}, format='json')
        self.assertEqual(refresh.status_code, status.HTTP_200_OK, refresh.data)
        self.assertTrue(refresh.data['access'])

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {login.data['access']}"
        )
        logout = self.client.post('/api/accounts/logout/', {}, format='json')
        self.assertEqual(logout.status_code, status.HTTP_200_OK, logout.data)

        after_logout = self.client.post(
            '/api/accounts/token/refresh/', {}, format='json'
        )
        self.assertEqual(after_logout.status_code, status.HTTP_400_BAD_REQUEST)

    def test_profile_retrieval_and_update(self):
        self.client.post('/api/accounts/register/employer/', EMPLOYER_PAYLOAD, format='json')
        user = User.objects.get(email='aarav@example.com')
        self.authenticate(user)

        profile = self.client.get('/api/accounts/profile/')
        self.assertEqual(profile.status_code, status.HTTP_200_OK, profile.data)
        self.assertEqual(profile.data['full_name'], 'Aarav Mehta')
        self.assertEqual(profile.data['profile']['business_name'], 'Mehta Services')
        self.assertNotIn('password', profile.data)

        updated = self.client.put(
            '/api/accounts/profile/update/',
            {
                'full_name': 'Aarav Mehta Jr',
                'phone': '9876543219',
                'profile': {'business_name': 'Mehta Consulting', 'city': 'Mysuru'},
            },
            format='json',
        )
        self.assertEqual(updated.status_code, status.HTTP_200_OK, updated.data)
        self.assertEqual(updated.data['full_name'], 'Aarav Mehta Jr')
        self.assertEqual(updated.data['phone'], '9876543219')
        self.assertEqual(updated.data['profile']['business_name'], 'Mehta Consulting')
        self.assertEqual(updated.data['profile']['city'], 'Mysuru')

        user.refresh_from_db()
        self.assertEqual(user.full_name, 'Aarav Mehta Jr')
        self.assertEqual(user.employer_profile.city, 'Mysuru')

    def test_role_fields_cannot_be_spoofed_during_registration(self):
        payload = dict(EMPLOYER_PAYLOAD, role=Role.EMPLOYEE, is_staff=True, is_superuser=True)
        response = self.client.post(
            '/api/accounts/register/employer/', payload, format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        user = User.objects.get(email='aarav@example.com')
        self.assertEqual(user.role, Role.EMPLOYER)
        self.assertFalse(user.is_staff)
        self.assertFalse(user.is_superuser)

    def test_database_engine_is_postgresql(self):
        self.assertEqual(connection.vendor, 'postgresql')
        self.assertEqual(EmployerProfile.objects.count(), 0)


class RolePermissionTests(TestCase):
    """Employer-only and employee-only endpoints are protected by role."""

    def setUp(self):
        self.client = APIClient()
        self.employer = User.objects.create_user(
            email='boss@example.com',
            phone='9000000001',
            password='StrongPass123',
            full_name='Boss',
            role=Role.EMPLOYER,
        )
        EmployerProfile.objects.create(
            user=self.employer,
            city='Bengaluru',
            state='Karnataka',
            area='MG Road',
            pin_code='560001',
        )
        self.employee = User.objects.create_user(
            email='worker@example.com',
            phone='9000000002',
            password='StrongPass123',
            full_name='Worker',
            role=Role.EMPLOYEE,
        )
        EmployeeProfile.objects.create(
            user=self.employee,
            category='Skilled Workers',
            profession='Plumber',
            skills='Pipes, Leaks',
            city='Bengaluru',
            state='Karnataka',
            area='Indiranagar',
            pin_code='560038',
        )

    def login(self, email):
        response = self.client.post(
            '/api/accounts/login/',
            {'identifier': email, 'password': 'StrongPass123'},
            format='json',
        )
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {response.data['access']}"
        )

    def test_worker_directory_requires_employer_role(self):
        response = self.client.get('/api/accounts/workers/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

        self.login(self.employee.email)
        response = self.client.get('/api/accounts/workers/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

        self.login(self.employer.email)
        response = self.client.get('/api/accounts/workers/')
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        self.assertEqual(len(response.data['results']), 1)
        self.assertEqual(response.data['results'][0]['profession'], 'Plumber')

    def test_worker_directory_filters(self):
        self.login(self.employer.email)

        response = self.client.get(
            '/api/accounts/workers/',
            {'skill': 'plumber', 'location': 'Indiranagar', 'pin': '560038'},
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        self.assertEqual(len(response.data['results']), 1)

        response = self.client.get('/api/accounts/workers/', {'skill': 'astronaut'})
        self.assertEqual(len(response.data['results']), 0)

    def test_worker_detail_is_employer_only(self):
        self.login(self.employer.email)
        response = self.client.get(f'/api/accounts/workers/{self.employee.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        self.assertEqual(response.data['full_name'], 'Worker')

        self.login(self.employee.email)
        response = self.client.get(f'/api/accounts/workers/{self.employee.id}/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_profile_update_rejects_cross_role_fields(self):
        self.login(self.employer.email)
        response = self.client.put(
            '/api/accounts/profile/update/',
            {'profession': 'Hacker'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        self.login(self.employee.email)
        response = self.client.put(
            '/api/accounts/profile/update/',
            {'business_name': 'Fake Ltd'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class PhaseThreeWorkflowTests(TestCase):
    """Job, application, hiring and dashboard API verification."""

    def setUp(self):
        self.client = APIClient()
        self.employer = User.objects.create_user(
            email='owner@example.com',
            password='StrongPass123',
            full_name='Employer Owner',
            phone='9876543220',
            role=Role.EMPLOYER,
        )
        EmployerProfile.objects.create(
            user=self.employer,
            business_name='Owner Services',
            business_type='Small business',
            city='Bengaluru',
            state='Karnataka',
            area='Indiranagar',
            pin_code='560038',
        )
        self.employee = User.objects.create_user(
            email='candidate@example.com',
            password='StrongPass123',
            full_name='Candidate Worker',
            phone='9876543221',
            role=Role.EMPLOYEE,
        )
        EmployeeProfile.objects.create(
            user=self.employee,
            category='Skilled Workers',
            profession='Electrician',
            skills='Wiring, Repair',
            experience='3 - 5 years',
            expected_salary='600.00',
            wage_type='Per day',
            employment_type='Full Time',
            city='Bengaluru',
            state='Karnataka',
            area='Jayanagar',
            pin_code='560011',
        )

    def login(self, user):
        response = self.client.post(
            '/api/accounts/login/',
            {'identifier': user.email, 'password': 'StrongPass123'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")

    def create_job(self):
        return self.client.post(
            '/api/jobs/jobs/',
            {
                'title': 'Electrician for residence',
                'description': 'Need wiring and fan installation.',
                'category': 'Skilled Workers',
                'skills': 'Wiring, Fan installation',
                'city': 'Bengaluru',
                'state': 'Karnataka',
                'area': 'Indiranagar',
                'pin_code': '560038',
                'pay_amount': '700.00',
                'pay_unit': 'Per day',
                'employment_type': 'Contract',
            },
            format='json',
        )

    def test_dashboard_endpoints_are_role_protected(self):
        response = self.client.get('/api/accounts/employer-dashboard/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

        self.login(self.employee)
        response = self.client.get('/api/accounts/employer-dashboard/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(
            self.client.get('/api/accounts/employee-dashboard/').status_code,
            status.HTTP_200_OK,
        )

        self.login(self.employer)
        response = self.client.get('/api/accounts/employee-dashboard/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(
            self.client.get('/api/accounts/employer-dashboard/').status_code,
            status.HTTP_200_OK,
        )

    def test_job_application_and_hiring_workflow_updates_dashboards(self):
        self.login(self.employer)
        job_response = self.create_job()
        self.assertEqual(job_response.status_code, status.HTTP_201_CREATED, job_response.data)
        job_id = job_response.data['id']

        employer_dashboard = self.client.get('/api/accounts/employer-dashboard/').data
        self.assertEqual(employer_dashboard['stats']['active_job_posts'], 1)
        self.assertEqual(employer_dashboard['stats']['total_applications'], 0)

        self.login(self.employee)
        application_response = self.client.post(
            '/api/jobs/applications/',
            {'job': job_id, 'cover_note': 'I can start today.'},
            format='json',
        )
        self.assertEqual(
            application_response.status_code, status.HTTP_201_CREATED, application_response.data
        )
        application_id = application_response.data['id']
        self.assertEqual(Notification.objects.filter(user=self.employer).count(), 1)

        self.login(self.employer)
        employer_dashboard = self.client.get('/api/accounts/employer-dashboard/').data
        self.assertEqual(employer_dashboard['stats']['total_applications'], 1)
        self.assertEqual(employer_dashboard['stats']['pending_requests'], 0)

        request_response = self.client.post(
            '/api/jobs/hiring-requests/',
            {
                'worker': str(self.employee.id),
                'job': job_id,
                'work_title': 'Part-time home cleaning assistant',
                'work_description': 'Please confirm your availability.',
                'message': 'Please confirm your availability.',
                'salary': '500.00',
                'payment_type': 'Per day',
                'city': 'Bengaluru',
                'area': 'Indiranagar',
                'pin_code': '560038',
            },
            format='json',
        )
        self.assertEqual(
            request_response.status_code, status.HTTP_201_CREATED, request_response.data
        )
        request_id = request_response.data['id']
        employer_dashboard = self.client.get('/api/accounts/employer-dashboard/').data
        self.assertEqual(employer_dashboard['stats']['pending_requests'], 1)

        update_response = self.client.patch(
            f'/api/jobs/applications/{application_id}/',
            {'status': 'ACCEPTED'},
            format='json',
        )
        self.assertEqual(update_response.status_code, status.HTTP_200_OK, update_response.data)

        self.login(self.employee)
        response = self.client.patch(
            f'/api/jobs/hiring-requests/{request_id}/',
            {'status': 'ACCEPTED'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)

        employee_dashboard = self.client.get('/api/accounts/employee-dashboard/').data
        self.assertEqual(employee_dashboard['stats']['applied_jobs'], 1)
        self.assertEqual(employee_dashboard['stats']['accepted_jobs'], 1)
        accepted_status = next(
            item for item in employee_dashboard['application_status'] if item['status'] == 'ACCEPTED'
        )
        self.assertEqual(accepted_status['count'], 1)

        self.login(self.employer)
        employer_dashboard = self.client.get('/api/accounts/employer-dashboard/').data
        self.assertEqual(employer_dashboard['stats']['hired_workers'], 1)

    def test_only_employers_can_post_jobs(self):
        self.login(self.employee)
        response = self.create_job()
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(JobPost.objects.count(), 0)

    def test_saved_jobs_are_employee_only_and_owner_scoped(self):
        self.login(self.employer)
        self.assertEqual(self.create_job().status_code, status.HTTP_201_CREATED)
        job = JobPost.objects.first()

        response = self.client.post(
            '/api/jobs/saved-jobs/', {'job_id': job.id}, format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

        self.login(self.employee)
        response = self.client.post(
            '/api/jobs/saved-jobs/', {'job_id': job.id}, format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        saved_id = response.data['id']
        self.assertEqual(len(self.client.get('/api/jobs/saved-jobs/').data['results']), 1)

        response = self.client.delete(f'/api/jobs/saved-jobs/{saved_id}/')
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(SavedJob.objects.count(), 0)

    def test_profile_completion_and_picture_upload(self):
        self.login(self.employee)
        before = self.client.get('/api/accounts/profile/').data['profile_completion']
        self.assertLess(before['percent'], 100)
        self.assertTrue(any(item['field'] == 'profile_picture' for item in before['missing']))

        image = Image.new('RGB', (30, 30), color='teal')
        buffer = io.BytesIO()
        image.save(buffer, format='PNG')
        buffer.seek(0)
        response = self.client.patch(
            '/api/accounts/profile/update/',
            {
                'bio': 'Reliable electrician for residential projects.',
                'profile_picture': SimpleUploadedFile(
                    'updated.png', buffer.read(), content_type='image/png'
                ),
            },
            format='multipart',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        self.assertTrue(response.data['profile']['profile_picture'])

        after = response.data['profile_completion']
        self.assertGreater(after['percent'], before['percent'])
        self.assertFalse(any(item['field'] == 'profile_picture' for item in after['missing']))

        self.login(self.employer)
        response = self.client.patch(
            '/api/accounts/profile/update/',
            {'profile_picture': 'not-a-file'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_complete_job_marketplace_workflow(self):
        self.login(self.employer)
        job_response = self.create_job()
        self.assertEqual(job_response.status_code, status.HTTP_201_CREATED, job_response.data)
        job_id = job_response.data['id']

        self.login(self.employee)
        discovered = self.client.get(
            '/api/jobs/jobs/?skill=electrician&city=Bengaluru&min_salary=600'
        )
        self.assertEqual(discovered.status_code, status.HTTP_200_OK)
        self.assertTrue(
            any(item['id'] == job_id for item in discovered.data['results']),
            discovered.data,
        )

        application = self.client.post(
            '/api/jobs/applications/',
            {
                'job': job_id,
                'cover_message': 'I have five years of wiring experience.',
                'experience': '5 - 8 years',
            },
            format='json',
        )
        self.assertEqual(application.status_code, status.HTTP_201_CREATED, application.data)
        self.assertEqual(application.data['status'], ApplicationStatus.SUBMITTED)
        self.assertEqual(application.data['job_id'], job_id)

        duplicate = self.client.post(
            '/api/jobs/applications/', {'job': job_id}, format='json'
        )
        self.assertEqual(duplicate.status_code, status.HTTP_400_BAD_REQUEST)

        self.login(self.employer)
        received = self.client.get('/api/jobs/applications/?status=SUBMITTED')
        self.assertEqual(received.status_code, status.HTTP_200_OK)
        self.assertTrue(any(item['job_id'] == job_id for item in received.data['results']))

        application_id = application.data['id']
        for next_status in ('UNDER_REVIEW', 'SHORTLISTED', 'ACCEPTED'):
            response = self.client.patch(
                f'/api/jobs/applications/{application_id}/',
                {'status': next_status},
                format='json',
            )
            self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
            self.assertEqual(response.data['status'], next_status)

        self.assertEqual(
            Application.objects.get(pk=application_id).status, ApplicationStatus.ACCEPTED
        )
        self.assertTrue(
            Notification.objects.filter(
                user=self.employee, title='Application update'
            ).exists()
        )

    def test_direct_hiring_acceptance_creates_booking_and_notifications(self):
        self.login(self.employer)
        request_response = self.client.post(
            '/api/jobs/hiring-requests/',
            {
                'worker': str(self.employee.id),
                'work_title': 'Ceiling fan installation',
                'work_description': 'Install three ceiling fans this weekend.',
                'salary': '1200.00',
                'payment_type': 'Per day',
                'city': 'Bengaluru',
                'state': 'Karnataka',
                'area': 'Indiranagar',
                'pin_code': '560038',
                'duration': '2 days',
                'working_hours': '4 hours/day',
            },
            format='json',
        )
        self.assertEqual(
            request_response.status_code, status.HTTP_201_CREATED, request_response.data
        )
        request_id = request_response.data['id']
        self.assertEqual(request_response.data['status'], HiringStatus.PENDING)

        duplicate = self.client.post(
            '/api/jobs/hiring-requests/',
            {
                'worker': str(self.employee.id),
                'work_title': 'Ceiling fan installation',
                'pin_code': '560038',
            },
            format='json',
        )
        self.assertEqual(duplicate.status_code, status.HTTP_400_BAD_REQUEST)

        self.login(self.employee)
        received = self.client.get('/api/jobs/hiring-requests/')
        self.assertTrue(any(item['id'] == request_id for item in received.data['results']))

        accepted = self.client.patch(
            f'/api/jobs/hiring-requests/{request_id}/',
            {'status': HiringStatus.ACCEPTED},
            format='json',
        )
        self.assertEqual(accepted.status_code, status.HTTP_200_OK, accepted.data)
        self.assertTrue(accepted.data['booking'])

        request_obj = HiringRequest.objects.get(pk=request_id)
        self.assertEqual(request_obj.status, HiringStatus.ACCEPTED)
        self.assertIsNotNone(request_obj.booking_id)
        booking = Booking.objects.get(pk=request_obj.booking_id)
        self.assertEqual(booking.employer_id, self.employer.id)
        self.assertEqual(booking.worker_id, self.employee.id)
        self.assertEqual(booking.status, 'CONFIRMED')
        self.assertEqual(str(booking.agreed_amount), '1200.00')

        self.assertTrue(
            Notification.objects.filter(
                user=self.employer, title='Hiring request accepted'
            ).exists()
        )
        self.assertTrue(
            Notification.objects.filter(
                user=self.employee, title='Hiring request accepted'
            ).exists()
        )

        self.login(self.employer)
        completed = self.client.patch(
            f'/api/jobs/hiring-requests/{request_id}/',
            {'status': HiringStatus.COMPLETED},
            format='json',
        )
        self.assertEqual(completed.status_code, status.HTTP_200_OK, completed.data)

    def test_job_status_actions_and_owner_scoping(self):
        self.login(self.employer)
        job_response = self.create_job()
        job_id = job_response.data['id']

        paused = self.client.post(
            f'/api/jobs/jobs/{job_id}/status/', {'status': JobStatus.PAUSED}, format='json'
        )
        self.assertEqual(paused.status_code, status.HTTP_200_OK, paused.data)
        self.assertEqual(paused.data['status'], JobStatus.PAUSED)

        invalid = self.client.post(
            f'/api/jobs/jobs/{job_id}/status/', {'status': 'UNKNOWN'}, format='json'
        )
        self.assertEqual(invalid.status_code, status.HTTP_400_BAD_REQUEST)

        self.login(self.employee)
        visible = self.client.get('/api/jobs/jobs/')
        self.assertFalse(any(item['id'] == job_id for item in visible.data['results']))

        denied = self.client.post(
            f'/api/jobs/jobs/{job_id}/status/', {'status': JobStatus.OPEN}, format='json'
        )
        self.assertEqual(denied.status_code, status.HTTP_403_FORBIDDEN)

        self.login(self.employer)
        reopened = self.client.post(
            f'/api/jobs/jobs/{job_id}/status/', {'status': JobStatus.OPEN}, format='json'
        )
        self.assertEqual(reopened.status_code, status.HTTP_200_OK, reopened.data)
        self.login(self.employee)
        visible = self.client.get('/api/jobs/jobs/')
        self.assertTrue(any(item['id'] == job_id for item in visible.data['results']))

    def test_application_resume_upload_and_soft_withdrawal(self):
        self.login(self.employer)
        job_id = self.create_job().data['id']

        self.login(self.employee)
        resume = SimpleUploadedFile(
            'resume.txt', b'Candidate resume details', content_type='text/plain'
        )
        application = self.client.post(
            '/api/jobs/applications/',
            {
                'job': job_id,
                'cover_message': 'Please consider my application.',
                'experience': '3 - 5 years',
                'resume': resume,
            },
            format='multipart',
        )
        self.assertEqual(application.status_code, status.HTTP_201_CREATED, application.data)
        self.assertTrue(application.data['resume'])
        application_id = application.data['id']

        withdrawn = self.client.delete(f'/api/jobs/applications/{application_id}/')
        self.assertEqual(withdrawn.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(
            Application.objects.get(pk=application_id).status, ApplicationStatus.WITHDRAWN
        )
        tracked = self.client.get('/api/jobs/applications/?status=WITHDRAWN')
        self.assertTrue(any(item['id'] == application_id for item in tracked.data['results']))

    def test_worker_directory_filters_and_location_priority(self):
        local = User.objects.create_user(
            email='second@example.com',
            password='StrongPass123',
            full_name='Second Worker',
            phone='9876543222',
            role=Role.EMPLOYEE,
        )
        EmployeeProfile.objects.create(
            user=local,
            category='Skilled Workers',
            profession='Plumber',
            skills='Pipe fitting',
            experience='1 - 3 years',
            expected_salary='400.00',
            wage_type='Per day',
            employment_type='Full Time',
            city='Mumbai',
            state='Maharashtra',
            area='Andheri',
            pin_code='400001',
        )

        self.login(self.employer)
        response = self.client.get('/api/accounts/workers/?city=Bengaluru&min_salary=500')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        ids = [item['id'] for item in response.data['results']]
        self.assertIn(str(self.employee.id), ids)
        self.assertNotIn(str(local.id), ids)

        worker = response.data['results'][0]
        self.assertEqual(
            worker['verification_status'],
            'Verified' if self.employee.is_verified else 'Not verified',
        )
        self.assertIn('rating', worker)
        self.assertIn('completed_jobs', worker)

        profession = self.client.get('/api/accounts/workers/?profession=Electrician')
        self.assertEqual(len(profession.data['results']), 1)
        self.assertEqual(profession.data['results'][0]['id'], str(self.employee.id))


class PhaseFiveWorkflowTests(TestCase):
    """Services, bookings, rentals, payments, reviews, alerts and messaging."""

    def setUp(self):
        self.client = APIClient()
        self.employer = User.objects.create_user(
            email='phase5-employer@example.com',
            password='StrongPass123',
            full_name='Phase Five Employer',
            phone='9876543230',
            role=Role.EMPLOYER,
            is_verified=True,
        )
        EmployerProfile.objects.create(
            user=self.employer,
            business_name='Phase Five Services',
            business_type='Small business',
            city='Bengaluru',
            state='Karnataka',
            area='Indiranagar',
            pin_code='560038',
        )
        self.employee = User.objects.create_user(
            email='phase5-worker@example.com',
            password='StrongPass123',
            full_name='Phase Five Worker',
            phone='9876543231',
            role=Role.EMPLOYEE,
            is_verified=True,
        )
        EmployeeProfile.objects.create(
            user=self.employee,
            category='Skilled Workers',
            profession='Electrician',
            skills='Wiring, Repair',
            experience='3 - 5 years',
            expected_salary='600.00',
            wage_type='Per day',
            employment_type='Full Time',
            city='Bengaluru',
            state='Karnataka',
            area='Jayanagar',
            pin_code='560011',
        )
        self.outsider = User.objects.create_user(
            email='phase5-outsider@example.com',
            password='StrongPass123',
            full_name='Outside User',
            phone='9876543232',
            role=Role.EMPLOYER,
            is_verified=True,
        )
        EmployerProfile.objects.create(
            user=self.outsider,
            business_name='Outside Services',
            business_type='Other',
            city='Bengaluru',
            state='Karnataka',
            area='Koramangala',
            pin_code='560034',
        )

    def login(self, user):
        response = self.client.post(
            '/api/accounts/login/',
            {'identifier': user.email, 'password': 'StrongPass123'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")

    def image_upload(self, name):
        output = io.BytesIO()
        Image.new('RGB', (12, 12), color='teal').save(output, format='PNG')
        output.seek(0)
        return SimpleUploadedFile(name, output.getvalue(), content_type='image/png')

    def create_service_listing(self):
        self.login(self.employee)
        category = ServiceCategory.objects.get(name='Electrical')
        response = self.client.post(
            '/api/services/listings/',
            {
                'category': category.id,
                'title': 'Residential wiring',
                'description': 'Fan and switchboard installation.',
                'city': 'Bengaluru',
                'state': 'Karnataka',
                'area': 'Jayanagar',
                'pin_code': '560011',
                'price': '750.00',
                'pricing_type': 'Per day',
                'availability': 'Available now',
                'images': [self.image_upload('service.png')],
            },
            format='multipart',
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        return response.data

    def create_service_booking(self):
        listing = self.create_service_listing()
        self.login(self.employer)
        response = self.client.post(
            '/api/bookings/service-requests/',
            {
                'service': listing['id'],
                'scheduled_for': '2026-12-10T09:00:00Z',
                'city': 'Bengaluru',
                'area': 'Indiranagar',
                'pin_code': '560038',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        return response.data

    def test_service_categories_are_exact_and_listings_are_role_scoped(self):
        self.assertEqual(
            list(ServiceCategory.objects.filter(is_active=True).values_list('name', flat=True)),
            [
                'AC Repair',
                'Carpentry',
                'Cleaning',
                'Electrical',
                'Graphic Design',
                'Other Professional Services',
                'Painting',
                'Photography',
                'Plumbing',
                'Tutoring',
            ],
        )

        listing = self.create_service_listing()
        self.assertEqual(listing['pricing_type'], 'Per day')
        self.assertEqual(listing['availability'], 'Available now')
        self.assertEqual(len(listing['image_urls']), 1)
        self.assertEqual(ServiceListing.objects.get(pk=listing['id']).owner_id, self.employee.id)

        self.login(self.employer)
        denied = self.client.post(
            '/api/services/listings/',
            {
                'category': ServiceCategory.objects.get(name='Cleaning').id,
                'title': 'Not allowed',
                'city': 'Bengaluru',
                'pin_code': '560038',
                'price': '100.00',
            },
            format='json',
        )
        self.assertEqual(denied.status_code, status.HTTP_403_FORBIDDEN)

        browse = self.client.get('/api/services/listings/?q=wiring&category=Electrical')
        self.assertEqual(browse.status_code, status.HTTP_200_OK)
        self.assertTrue(any(item['id'] == listing['id'] for item in browse.data['results']))

    def test_service_booking_lifecycle_reviews_and_ratings(self):
        booking_data = self.create_service_booking()
        booking_id = booking_data['id']
        booking = Booking.objects.get(pk=booking_id)
        self.assertEqual(booking.status, BookingStatus.PENDING)
        self.assertEqual(booking.booking_type, 'SERVICE')
        self.assertEqual(str(booking.agreed_amount), '750.00')

        self.login(self.employer)
        early_review = self.client.post(
            '/api/bookings/reviews/',
            {'booking': booking_id, 'rating': 5, 'review': 'Too early'},
            format='json',
        )
        self.assertEqual(early_review.status_code, status.HTTP_400_BAD_REQUEST)

        employer_confirm = self.client.post(
            f'/api/bookings/{booking_id}/status/', {'status': BookingStatus.CONFIRMED}, format='json'
        )
        self.assertEqual(employer_confirm.status_code, status.HTTP_400_BAD_REQUEST)

        self.login(self.employee)
        confirmed = self.client.post(
            f'/api/bookings/{booking_id}/status/', {'status': BookingStatus.CONFIRMED}, format='json'
        )
        self.assertEqual(confirmed.status_code, status.HTTP_200_OK, confirmed.data)
        started = self.client.post(
            f'/api/bookings/{booking_id}/status/',
            {'status': BookingStatus.IN_PROGRESS},
            format='json',
        )
        self.assertEqual(started.status_code, status.HTTP_200_OK, started.data)
        completed = self.client.post(
            f'/api/bookings/{booking_id}/status/', {'status': BookingStatus.COMPLETED}, format='json'
        )
        self.assertEqual(completed.status_code, status.HTTP_200_OK, completed.data)

        self.login(self.employer)
        review = self.client.post(
            '/api/bookings/reviews/',
            {'booking': booking_id, 'rating': 5, 'review': 'Excellent work.'},
            format='json',
        )
        self.assertEqual(review.status_code, status.HTTP_201_CREATED, review.data)
        self.assertEqual(str(review.data['reviewed_user']), str(self.employee.id))

        self.employee.refresh_from_db()
        self.assertEqual(str(self.employee.employee_profile.rating), '5.00')
        self.assertEqual(self.employee.employee_profile.review_count, 1)
        self.assertEqual(self.employee.employee_profile.completed_jobs, 1)
        service = ServiceListing.objects.get(owner=self.employee)
        self.assertEqual(str(service.rating), '5.00')

        duplicate = self.client.post(
            '/api/bookings/reviews/',
            {'booking': booking_id, 'rating': 4, 'review': 'Again'},
            format='json',
        )
        self.assertEqual(duplicate.status_code, status.HTTP_400_BAD_REQUEST)

        history = self.client.get('/api/bookings/?history=1')
        self.assertTrue(any(item['id'] == booking_id for item in history.data['results']))

    def test_rental_listing_request_and_status_flow(self):
        self.login(self.employee)
        response = self.client.post(
            '/api/rentals/',
            {
                'title': 'Rotary hammer',
                'category': RentalCategory.TOOLS,
                'description': 'Heavy duty drill for concrete work.',
                'city': 'Bengaluru',
                'state': 'Karnataka',
                'area': 'Jayanagar',
                'pin_code': '560011',
                'price': '350.00',
                'pricing_period': 'Per day',
                'availability': 'Available now',
                'images': [self.image_upload('rental.png')],
            },
            format='multipart',
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        listing = response.data
        self.assertEqual(RentalListing.objects.get(pk=listing['id']).category, RentalCategory.TOOLS)

        self.login(self.employer)
        requested = self.client.post(
            '/api/rentals/requests/',
            {
                'listing': listing['id'],
                'start_date': '2026-12-01',
                'end_date': '2026-12-03',
                'quantity': 1,
                'message': 'Need it for a renovation.',
            },
            format='json',
        )
        self.assertEqual(requested.status_code, status.HTTP_201_CREATED, requested.data)
        self.assertEqual(str(requested.data['quoted_amount']), '1050.00')
        request_id = requested.data['id']

        duplicate = self.client.post(
            '/api/rentals/requests/',
            {
                'listing': listing['id'],
                'start_date': '2026-12-05',
                'end_date': '2026-12-07',
                'quantity': 1,
                'message': 'Second request for the same item.',
            },
            format='json',
        )
        self.assertEqual(duplicate.status_code, status.HTTP_400_BAD_REQUEST, duplicate.data)
        self.assertIn('already have an active request', str(duplicate.data).lower())

        forbidden = self.client.patch(
            f'/api/rentals/requests/{request_id}/',
            {'status': RentalRequestStatus.ACCEPTED},
            format='json',
        )
        self.assertEqual(forbidden.status_code, status.HTTP_400_BAD_REQUEST)

        self.login(self.employee)
        accepted = self.client.patch(
            f'/api/rentals/requests/{request_id}/',
            {'status': RentalRequestStatus.ACCEPTED},
            format='json',
        )
        self.assertEqual(accepted.status_code, status.HTTP_200_OK, accepted.data)
        rental = RentalRequest.objects.get(pk=request_id)
        self.assertEqual(rental.status, RentalRequestStatus.ACCEPTED)
        rental.listing.refresh_from_db()
        self.assertEqual(rental.listing.status, 'RENTED')

    def test_payments_stay_in_test_mode_without_credentials(self):
        booking_data = self.create_service_booking()
        self.login(self.employer)

        gateway_status = self.client.get('/api/payments/gateway-status/')
        self.assertEqual(gateway_status.status_code, status.HTTP_200_OK)
        self.assertTrue(gateway_status.data['test_mode'])
        self.assertEqual(gateway_status.data['mode'], 'TEST')

        order = self.client.post(
            '/api/payments/orders/', {'booking': booking_data['id']}, format='json'
        )
        self.assertEqual(order.status_code, status.HTTP_201_CREATED, order.data)
        self.assertEqual(order.data['order']['status'], 'TEST_MODE')
        self.assertEqual(order.data['payment']['mode'], 'TEST')
        self.assertEqual(order.data['payment']['status'], PaymentStatus.PENDING)

        payment_id = order.data['payment']['id']
        verified = self.client.post(
            '/api/payments/verify/',
            {
                'payment': payment_id,
                'razorpay_order_id': 'order_test',
                'razorpay_payment_id': 'pay_test',
                'razorpay_signature': 'not-a-real-signature',
            },
            format='json',
        )
        self.assertEqual(verified.status_code, status.HTTP_200_OK, verified.data)
        self.assertFalse(verified.data['verified'])
        self.assertEqual(verified.data['status'], 'TEST_MODE')

        paid = self.client.post(
            f'/api/payments/{payment_id}/status/', {'status': PaymentStatus.PAID}, format='json'
        )
        self.assertEqual(paid.status_code, status.HTTP_400_BAD_REQUEST)
        payment = Payment.objects.get(pk=payment_id)
        self.assertEqual(payment.status, PaymentStatus.PENDING)
        self.assertGreaterEqual(Transaction.objects.filter(payment=payment).count(), 2)

    def test_private_messaging_requires_authorized_interaction(self):
        self.login(self.employer)
        denied = self.client.post(
            '/api/accounts/conversations/', {'user_id': str(self.employee.id)}, format='json'
        )
        self.assertEqual(denied.status_code, status.HTTP_400_BAD_REQUEST)

        job = self.client.post(
            '/api/jobs/jobs/',
            {
                'title': 'Wire a workshop',
                'description': 'Three fans and lighting.',
                'category': 'Skilled Workers',
                'skills': 'Wiring',
                'city': 'Bengaluru',
                'state': 'Karnataka',
                'area': 'Indiranagar',
                'pin_code': '560038',
                'pay_amount': '800.00',
                'pay_unit': 'Per day',
                'employment_type': 'Contract',
            },
            format='json',
        )
        self.assertEqual(job.status_code, status.HTTP_201_CREATED, job.data)
        self.login(self.employee)
        application = self.client.post(
            '/api/jobs/applications/',
            {'job': job.data['id'], 'cover_message': 'I can do this.'},
            format='json',
        )
        self.assertEqual(application.status_code, status.HTTP_201_CREATED, application.data)

        self.login(self.employer)
        conversation = self.client.post(
            '/api/accounts/conversations/', {'user_id': str(self.employee.id)}, format='json'
        )
        self.assertEqual(conversation.status_code, status.HTTP_201_CREATED, conversation.data)
        conversation_id = conversation.data['id']

        message = self.client.post(
            f'/api/accounts/conversations/{conversation_id}/messages/',
            {'body': 'Are you available on Saturday?'},
            format='json',
        )
        self.assertEqual(message.status_code, status.HTTP_201_CREATED, message.data)

        self.login(self.outsider)
        blocked = self.client.get(
            f'/api/accounts/conversations/{conversation_id}/messages/'
        )
        self.assertEqual(blocked.status_code, status.HTTP_403_FORBIDDEN)

        self.login(self.employee)
        unread = self.client.get('/api/accounts/messages/unread-count/')
        self.assertEqual(unread.status_code, status.HTTP_200_OK)
        self.assertEqual(unread.data['unread_count'], 1)

        marked = self.client.patch(
            f"/api/accounts/messages/{message.data['id']}/",
            {'is_read': True},
            format='json',
        )
        self.assertEqual(marked.status_code, status.HTTP_200_OK, marked.data)
        self.assertEqual(
            self.client.get('/api/accounts/messages/unread-count/').data['unread_count'], 0
        )
        self.assertTrue(Message.objects.filter(pk=message.data['id'], is_read=True).exists())
        self.assertTrue(Conversation.objects.filter(pk=conversation_id).exists())

    def test_notification_unread_count_and_read_all(self):
        self.create_service_booking()
        self.login(self.employer)
        count = self.client.get('/api/jobs/notifications/unread-count/')
        self.assertEqual(count.status_code, status.HTTP_200_OK)
        self.assertGreater(count.data['unread_count'], 0)

        read_all = self.client.post('/api/jobs/notifications/read-all/', {}, format='json')
        self.assertEqual(read_all.status_code, status.HTTP_200_OK)
        self.assertEqual(read_all.data['unread_count'], 0)
        self.assertFalse(Notification.objects.filter(user=self.employer, is_read=False).exists())


class PhaseSixWorkflowTests(TestCase):
    """Six complete marketplace journeys, each starting from a fresh registration."""

    def setUp(self):
        self.client = APIClient()

    def register(self, role, email, phone, full_name):
        payload = dict(EMPLOYER_PAYLOAD if role == 'employer' else EMPLOYEE_PAYLOAD)
        payload.update(email=email, phone=phone, full_name=full_name)
        response = self.client.post(
            f'/api/accounts/register/{role}/', payload, format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        return payload

    def login(self, identifier):
        response = self.client.post(
            '/api/accounts/login/',
            {'identifier': identifier, 'password': 'StrongPass123'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")
        return response.data

    def test_workflow_1_employer_registration_login_dashboard(self):
        employer = self.register(
            'employer', 'phase6-employer@example.com', '9876543301', 'Phase Six Employer'
        )
        session = self.login(employer['email'])
        self.assertEqual(session['user']['role'], Role.EMPLOYER)

        dashboard = self.client.get('/api/accounts/employer-dashboard/')
        self.assertEqual(dashboard.status_code, status.HTTP_200_OK, dashboard.data)
        self.assertEqual(
            set(dashboard.data['stats'].keys()),
            {'active_job_posts', 'total_applications', 'hired_workers', 'pending_requests'},
        )

    def test_workflow_2_employee_registration_login_dashboard(self):
        employee = self.register(
            'employee', 'phase6-worker@example.com', '9876543302', 'Phase Six Worker'
        )
        session = self.login(employee['email'])
        self.assertEqual(session['user']['role'], Role.EMPLOYEE)

        dashboard = self.client.get('/api/accounts/employee-dashboard/')
        self.assertEqual(dashboard.status_code, status.HTTP_200_OK, dashboard.data)
        self.assertEqual(
            set(dashboard.data['stats'].keys()),
            {
                'available_jobs',
                'applied_jobs',
                'pending_hiring_requests',
                'accepted_jobs',
                'completed_work',
            },
        )

    def test_workflow_3_job_post_application_and_employer_review(self):
        employer = self.register(
            'employer', 'phase6-job-employer@example.com', '9876543303', 'Job Employer'
        )
        worker = self.register(
            'employee', 'phase6-job-worker@example.com', '9876543304', 'Job Worker'
        )

        self.login(employer['email'])
        job = self.client.post(
            '/api/jobs/jobs/',
            {
                'title': 'Wire a workshop',
                'description': 'Three fans and lighting.',
                'category': 'Skilled Workers',
                'skills': 'Electrician, Wiring',
                'city': 'Bengaluru',
                'state': 'Karnataka',
                'area': 'Indiranagar',
                'pin_code': '560038',
                'pay_amount': '800.00',
                'pay_unit': 'Per day',
                'employment_type': 'Contract',
            },
            format='json',
        )
        self.assertEqual(job.status_code, status.HTTP_201_CREATED, job.data)

        self.login(worker['email'])
        discovered = self.client.get('/api/jobs/jobs/?skill=electrician&city=Bengaluru')
        self.assertEqual(discovered.status_code, status.HTTP_200_OK)
        self.assertTrue(
            any(item['id'] == job.data['id'] for item in discovered.data['results']),
            discovered.data,
        )
        application = self.client.post(
            '/api/jobs/applications/',
            {'job': job.data['id'], 'cover_message': 'I can do this job.'},
            format='json',
        )
        self.assertEqual(application.status_code, status.HTTP_201_CREATED, application.data)

        self.login(employer['email'])
        received = self.client.get('/api/jobs/applications/?status=SUBMITTED')
        self.assertTrue(
            any(item['id'] == application.data['id'] for item in received.data['results'])
        )
        reviewed = self.client.patch(
            f"/api/jobs/applications/{application.data['id']}/",
            {'status': ApplicationStatus.UNDER_REVIEW},
            format='json',
        )
        self.assertEqual(reviewed.status_code, status.HTTP_200_OK, reviewed.data)
        self.assertEqual(
            Application.objects.get(pk=application.data['id']).status,
            ApplicationStatus.UNDER_REVIEW,
        )

    def test_workflow_4_worker_search_direct_hiring_and_booking_creation(self):
        employer = self.register(
            'employer', 'phase6-hire-employer@example.com', '9876543305', 'Hiring Employer'
        )
        worker = self.register(
            'employee', 'phase6-hire-worker@example.com', '9876543306', 'Hired Worker'
        )
        worker_id = User.objects.get(email=worker['email']).id

        self.login(employer['email'])
        workers = self.client.get('/api/accounts/workers/?skill=electrician&city=Bengaluru')
        self.assertEqual(workers.status_code, status.HTTP_200_OK)
        self.assertTrue(any(item['id'] == str(worker_id) for item in workers.data['results']))

        hiring = self.client.post(
            '/api/jobs/hiring-requests/',
            {
                'worker': str(worker_id),
                'work_title': 'Ceiling fan installation',
                'work_description': 'Install three ceiling fans this weekend.',
                'salary': '1200.00',
                'payment_type': 'Per day',
                'city': 'Bengaluru',
                'state': 'Karnataka',
                'area': 'Indiranagar',
                'pin_code': '560038',
                'duration': '2 days',
                'working_hours': '4 hours/day',
            },
            format='json',
        )
        self.assertEqual(hiring.status_code, status.HTTP_201_CREATED, hiring.data)
        self.assertEqual(hiring.data['status'], HiringStatus.PENDING)

        self.login(worker['email'])
        accepted = self.client.patch(
            f"/api/jobs/hiring-requests/{hiring.data['id']}/",
            {'status': HiringStatus.ACCEPTED},
            format='json',
        )
        self.assertEqual(accepted.status_code, status.HTTP_200_OK, accepted.data)
        request_obj = HiringRequest.objects.get(pk=hiring.data['id'])
        self.assertEqual(request_obj.status, HiringStatus.ACCEPTED)
        self.assertTrue(request_obj.booking_id)
        self.assertEqual(Booking.objects.get(pk=request_obj.booking_id).worker_id, worker_id)

    def test_workflow_5_service_request_provider_response_and_completion(self):
        customer = self.register(
            'employer', 'phase6-service-customer@example.com', '9876543307', 'Service Customer'
        )
        provider = self.register(
            'employee', 'phase6-service-provider@example.com', '9876543308', 'Service Provider'
        )

        self.login(provider['email'])
        category = ServiceCategory.objects.get(name='Electrical')
        listing = self.client.post(
            '/api/services/listings/',
            {
                'category': category.id,
                'title': 'Residential wiring',
                'description': 'Fan and switchboard installation.',
                'city': 'Bengaluru',
                'state': 'Karnataka',
                'area': 'Jayanagar',
                'pin_code': '560011',
                'price': '750.00',
                'pricing_type': 'Per day',
                'availability': 'Available now',
            },
            format='json',
        )
        self.assertEqual(listing.status_code, status.HTTP_201_CREATED, listing.data)

        self.login(customer['email'])
        browsed = self.client.get('/api/services/listings/?category=Electrical')
        self.assertTrue(
            any(item['id'] == listing.data['id'] for item in browsed.data['results'])
        )
        booking = self.client.post(
            '/api/bookings/service-requests/',
            {
                'service': listing.data['id'],
                'scheduled_for': '2026-12-10T09:00:00Z',
                'city': 'Bengaluru',
                'area': 'Indiranagar',
                'pin_code': '560038',
            },
            format='json',
        )
        self.assertEqual(booking.status_code, status.HTTP_201_CREATED, booking.data)

        self.login(provider['email'])
        for next_status in (
            BookingStatus.CONFIRMED,
            BookingStatus.IN_PROGRESS,
            BookingStatus.COMPLETED,
        ):
            response = self.client.post(
                f"/api/bookings/{booking.data['id']}/status/",
                {'status': next_status},
                format='json',
            )
            self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        self.assertEqual(
            Booking.objects.get(pk=booking.data['id']).status, BookingStatus.COMPLETED
        )

    def test_workflow_6_rental_listing_and_another_user_request(self):
        owner = self.register(
            'employee', 'phase6-rental-owner@example.com', '9876543309', 'Rental Owner'
        )
        customer = self.register(
            'employer', 'phase6-rental-customer@example.com', '9876543310', 'Rental Customer'
        )

        self.login(owner['email'])
        listing = self.client.post(
            '/api/rentals/',
            {
                'title': 'Rotary hammer drill',
                'category': RentalCategory.TOOLS,
                'description': 'Heavy duty drill for concrete work.',
                'city': 'Bengaluru',
                'state': 'Karnataka',
                'area': 'Jayanagar',
                'pin_code': '560011',
                'price': '350.00',
                'pricing_period': 'Per day',
                'availability': 'Available now',
            },
            format='json',
        )
        self.assertEqual(listing.status_code, status.HTTP_201_CREATED, listing.data)

        self.login(customer['email'])
        requested = self.client.post(
            '/api/rentals/requests/',
            {
                'listing': listing.data['id'],
                'start_date': '2026-12-01',
                'end_date': '2026-12-03',
                'quantity': 1,
                'message': 'Needed for a renovation.',
            },
            format='json',
        )
        self.assertEqual(requested.status_code, status.HTTP_201_CREATED, requested.data)
        rental = RentalRequest.objects.get(pk=requested.data['id'])
        self.assertEqual(rental.status, RentalRequestStatus.PENDING)
        self.assertEqual(str(rental.customer.email), customer['email'])
        self.assertEqual(str(rental.owner.email), owner['email'])


class PhaseSixSecurityTests(TestCase):
    """Regression tests for the Phase 6 security hardening."""

    def setUp(self):
        self.client = APIClient()
        self.employer_payload = dict(EMPLOYER_PAYLOAD)
        self.employer_payload.update(
            email='phase6-sec-employer@example.com', phone='9876543401'
        )
        self.employee_payload = dict(EMPLOYEE_PAYLOAD)
        self.employee_payload.update(
            email='phase6-sec-worker@example.com', phone='9876543402'
        )
        for role, payload in (
            ('employer', self.employer_payload),
            ('employee', self.employee_payload),
        ):
            response = self.client.post(
                f'/api/accounts/register/{role}/', payload, format='json'
            )
            self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)

    def login(self, identifier):
        response = self.client.post(
            '/api/accounts/login/',
            {'identifier': identifier, 'password': 'StrongPass123'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")
        return response.data

    def create_service_booking(self):
        self.login(self.employee_payload['email'])
        category = ServiceCategory.objects.get(name='Electrical')
        listing = self.client.post(
            '/api/services/listings/',
            {
                'category': category.id,
                'title': 'Security test wiring',
                'description': 'Fan installation for regression tests.',
                'city': 'Bengaluru',
                'state': 'Karnataka',
                'area': 'Jayanagar',
                'pin_code': '560011',
                'price': '750.00',
                'pricing_type': 'Per day',
                'availability': 'Available now',
            },
            format='json',
        )
        self.assertEqual(listing.status_code, status.HTTP_201_CREATED, listing.data)

        self.login(self.employer_payload['email'])
        booking = self.client.post(
            '/api/bookings/service-requests/',
            {
                'service': listing.data['id'],
                'scheduled_for': '2026-12-12T09:00:00Z',
                'city': 'Bengaluru',
                'area': 'Jayanagar',
                'pin_code': '560011',
            },
            format='json',
        )
        self.assertEqual(booking.status_code, status.HTTP_201_CREATED, booking.data)
        order = self.client.post(
            '/api/payments/orders/', {'booking': booking.data['id']}, format='json'
        )
        self.assertEqual(order.status_code, status.HTTP_201_CREATED, order.data)
        return booking.data['id'], order.data['payment']['id']

    def test_booking_status_transitions_are_role_separated(self):
        booking_id, _ = self.create_service_booking()

        self.login(self.employer_payload['email'])
        employer_confirm = self.client.post(
            f'/api/bookings/{booking_id}/status/',
            {'status': BookingStatus.CONFIRMED},
            format='json',
        )
        self.assertEqual(employer_confirm.status_code, status.HTTP_400_BAD_REQUEST)

        self.login(self.employee_payload['email'])
        provider_confirm = self.client.post(
            f'/api/bookings/{booking_id}/status/',
            {'status': BookingStatus.CONFIRMED},
            format='json',
        )
        self.assertEqual(provider_confirm.status_code, status.HTTP_200_OK, provider_confirm.data)

    def test_payment_state_changes_are_gateway_and_employer_only(self):
        _, payment_id = self.create_service_booking()

        self.login(self.employee_payload['email'])
        worker_verify = self.client.post(
            '/api/payments/verify/',
            {
                'payment': payment_id,
                'razorpay_order_id': 'order_test',
                'razorpay_payment_id': 'pay_test',
                'razorpay_signature': 'bad-signature',
            },
            format='json',
        )
        self.assertEqual(worker_verify.status_code, status.HTTP_400_BAD_REQUEST)
        worker_status = self.client.post(
            f'/api/payments/{payment_id}/status/',
            {'status': PaymentStatus.FAILED},
            format='json',
        )
        self.assertEqual(worker_status.status_code, status.HTTP_403_FORBIDDEN)

        self.login(self.employer_payload['email'])
        manual_paid = self.client.post(
            f'/api/payments/{payment_id}/status/',
            {'status': PaymentStatus.PAID},
            format='json',
        )
        self.assertEqual(manual_paid.status_code, status.HTTP_400_BAD_REQUEST)
        failed = self.client.post(
            f'/api/payments/{payment_id}/status/',
            {'status': PaymentStatus.FAILED},
            format='json',
        )
        self.assertEqual(failed.status_code, status.HTTP_200_OK, failed.data)
        self.assertEqual(Payment.objects.get(pk=payment_id).status, PaymentStatus.FAILED)

    def test_refresh_token_is_cookie_only(self):
        login = self.login(self.employer_payload['email'])
        self.assertNotIn('refresh', login)
        refreshed = self.client.post('/api/accounts/token/refresh/', {}, format='json')
        self.assertEqual(refreshed.status_code, status.HTTP_200_OK, refreshed.data)
        self.assertNotIn('refresh', refreshed.data)
        self.assertIn('servana_refresh_token', self.client.cookies)

        legacy = self.client.post('/api/accounts/token/refresh-legacy/', {}, format='json')
        self.assertEqual(legacy.status_code, status.HTTP_404_NOT_FOUND)

    def test_query_parameter_validation_returns_400(self):
        self.login(self.employer_payload['email'])
        endpoints = (
            '/api/payments/history/?booking=not-a-number',
            '/api/bookings/reviews/?booking=not-a-number',
            '/api/jobs/applications/?job=not-a-number',
        )
        for endpoint in endpoints:
            response = self.client.get(endpoint)
            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST, endpoint)

    def test_optional_profile_fields_can_be_cleared(self):
        self.login(self.employee_payload['email'])
        response = self.client.patch(
            '/api/accounts/profile/update/',
            {
                'bio': '',
                'availability': '',
                'expected_salary': '',
                'trade_specialty': '',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        profile = EmployeeProfile.objects.get(user__email=self.employee_payload['email'])
        self.assertEqual(profile.bio, '')
        self.assertEqual(profile.availability, '')
        self.assertEqual(profile.trade_specialty, '')
        self.assertIsNone(profile.expected_salary)

    def test_public_api_root_and_health_endpoint(self):
        health = self.client.get('/api/health/')
        self.assertEqual(health.status_code, status.HTTP_200_OK)
        self.assertEqual(health.json(), {'status': 'ok'})

        root = self.client.get('/api/')
        self.assertEqual(root.status_code, status.HTTP_200_OK)
        for section in ('health', 'accounts', 'jobs', 'services', 'bookings', 'rentals', 'payments'):
            self.assertIn(section, root.data)
