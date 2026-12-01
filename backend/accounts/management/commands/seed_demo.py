"""Seed two demo accounts and sample Phase 3–5 workflow data.

Run with: python manage.py seed_demo
"""

from django.conf import settings
from django.core.management.base import BaseCommand
from django.utils import timezone

from accounts.messaging import conversation_for
from accounts.models import Conversation, EmployerProfile, EmployeeProfile, Message, Role, User
from bookings.models import Booking, BookingType
from jobs.models import Application, HiringRequest, JobPost, Notification
from payments.models import Gateway, Payment, PaymentMode, PaymentStatus, Transaction
from rentals.models import RentalCategory, RentalListing, RentalRequest, RentalRequestStatus
from services.models import ServiceCategory, ServiceListing


DEMO_PASSWORD = 'Demo@12345'


class Command(BaseCommand):
    help = 'Create idempotent employer and employee demo accounts with dashboard data.'

    def handle(self, *args, **options):
        employer, _ = User.objects.get_or_create(
            email='demo@servana.in',
            defaults={
                'full_name': 'Aarav Mehta',
                'phone': '9876543219',
                'role': Role.EMPLOYER,
                'is_verified': True,
            },
        )
        employer.set_password(DEMO_PASSWORD)
        employer.role = Role.EMPLOYER
        employer.is_active = True
        employer.is_verified = True
        employer.save()

        employee, _ = User.objects.get_or_create(
            email='worker@servana.in',
            defaults={
                'full_name': 'Ananya Rao',
                'phone': '9876543210',
                'role': Role.EMPLOYEE,
                'is_verified': True,
            },
        )
        employee.set_password(DEMO_PASSWORD)
        employee.role = Role.EMPLOYEE
        employee.is_active = True
        employee.is_verified = True
        employee.save()

        EmployerProfile.objects.update_or_create(
            user=employer,
            defaults={
                'business_name': 'Mehta Home Services',
                'business_type': 'Small business',
                'city': 'Bengaluru',
                'state': 'Karnataka',
                'area': 'Indiranagar',
                'pin_code': '560038',
            },
        )
        EmployeeProfile.objects.update_or_create(
            user=employee,
            defaults={
                'category': 'Skilled Workers',
                'profession': 'Electrician',
                'skills': 'Wiring, Appliance repair, Fans',
                'experience': '3 - 5 years',
                'expected_salary': '700.00',
                'wage_type': 'Per day',
                'employment_type': 'Full Time',
                'bio': 'Reliable electrician handling residential wiring and appliance repairs.',
                'availability': 'Available now',
                'city': 'Bengaluru',
                'state': 'Karnataka',
                'area': 'Jayanagar',
                'pin_code': '560011',
            },
        )

        jobs = []
        for index, title in enumerate(
            [
                'Electrician for apartment wiring',
                'Part-time home cleaning assistant',
                'Cook for small family',
            ]
        ):
            job, _ = JobPost.objects.get_or_create(
                employer=employer,
                title=title,
                defaults={
                    'description': f'Local {title.lower()} work in Indiranagar, Bengaluru.',
                    'category': 'Skilled Workers' if index == 0 else 'Labour / General Workers',
                    'skills': 'Wiring, Fans' if index == 0 else 'Cleaning, Cooking',
                    'city': 'Bengaluru',
                    'state': 'Karnataka',
                    'area': 'Indiranagar',
                    'pin_code': '560038',
                    'pay_amount': '700.00' if index == 0 else '500.00',
                    'pay_unit': 'Per day',
                    'employment_type': 'Contract',
                    'workers_required': 1,
                    'experience_required': '1 - 3 years',
                    'working_hours': '8 hours/day',
                },
            )
            jobs.append(job)

        application, _ = Application.objects.get_or_create(
            job=jobs[0],
            worker=employee,
            defaults={
                'cover_message': 'I can start this week and handle residential wiring.',
                'cover_note': 'I can start this week and handle residential wiring.',
                'experience': '3 - 5 years',
                'status': 'SUBMITTED',
            },
        )
        request_obj, _ = HiringRequest.objects.get_or_create(
            employer=employer,
            worker=employee,
            job=jobs[1],
            work_title=jobs[1].title,
            pin_code='560038',
            defaults={
                'work_description': 'Would you be available for part-time work this weekend?',
                'message': 'Would you be available for part-time work this weekend?',
                'salary': '500.00',
                'payment_type': 'Per day',
                'city': 'Bengaluru',
                'state': 'Karnataka',
                'area': 'Indiranagar',
                'duration': 'Weekend',
                'working_hours': '4 hours/day',
                'status': 'PENDING',
            },
        )

        # Remove temporary listings created during local API smoke checks.
        ServiceListing.objects.filter(title__in=['Debug wiring', 'Debug multipart']).delete()

        category = ServiceCategory.objects.get(name='Electrical')
        listing, _ = ServiceListing.objects.get_or_create(
            owner=employee,
            title='Electrician visit',
            defaults={
                'category': category,
                'description': 'Diagnosis and basic electrical repair.',
                'city': 'Bengaluru',
                'state': 'Karnataka',
                'area': 'Jayanagar',
                'pin_code': '560011',
                'price': '700.00',
                'price_unit': 'Per hour',
                'availability': 'Available now',
                'is_active': True,
            },
        )
        if listing.category_id != category.id or not listing.is_active:
            listing.category = category
            listing.is_active = True
            listing.save(update_fields=['category', 'is_active', 'updated_at'])

        booking, _ = Booking.objects.get_or_create(
            employer=employer,
            worker=employee,
            service=listing,
            title='Fan installation',
            defaults={
                'description': 'Install two ceiling fans in the living room.',
                'scheduled_for': timezone.now() + timezone.timedelta(days=2),
                'agreed_amount': '900.00',
                'city': 'Bengaluru',
                'area': 'Indiranagar',
                'pin_code': '560038',
                'status': 'CONFIRMED',
                'booking_type': BookingType.SERVICE,
            },
        )
        if booking.status == 'ACCEPTED' or not booking.booking_type:
            booking.status = 'CONFIRMED'
            booking.booking_type = BookingType.SERVICE
            booking.save(update_fields=['status', 'booking_type', 'updated_at'])

        rental_listing, _ = RentalListing.objects.get_or_create(
            owner=employee,
            title='Rotary hammer drill',
            defaults={
                'category': RentalCategory.TOOLS,
                'description': 'Heavy-duty drill for concrete and masonry work.',
                'city': 'Bengaluru',
                'state': 'Karnataka',
                'area': 'Jayanagar',
                'pin_code': '560011',
                'price_per_day': '350.00',
                'pricing_period': 'Per day',
                'availability': 'Available now',
                'status': 'AVAILABLE',
            },
        )
        RentalRequest.objects.get_or_create(
            listing=rental_listing,
            customer=employer,
            defaults={
                'owner': employee,
                'start_date': timezone.localdate() + timezone.timedelta(days=3),
                'end_date': timezone.localdate() + timezone.timedelta(days=5),
                'quantity': 1,
                'quoted_amount': '1050.00',
                'message': 'Needed for a weekend renovation.',
                'status': RentalRequestStatus.PENDING,
            },
        )

        payment, _ = Payment.objects.get_or_create(
            booking=booking,
            defaults={
                'employer': employer,
                'worker': employee,
                'amount': booking.agreed_amount or '900.00',
                'currency': settings.RAZORPAY_CURRENCY,
                'method': 'GATEWAY',
                'status': PaymentStatus.PENDING,
                'gateway': Gateway.NONE,
                'mode': PaymentMode.TEST,
            },
        )
        Transaction.objects.get_or_create(
            payment=payment,
            event='ORDER_CREATED',
            defaults={
                'status': PaymentStatus.PENDING,
                'mode': PaymentMode.TEST,
                'gateway': Gateway.NONE,
                'amount': payment.amount,
                'note': 'TEST MODE: no real payment was taken.',
                'payload': {'test_mode': True},
            },
        )

        conversation = conversation_for(employer, employee)
        Message.objects.get_or_create(
            conversation=conversation,
            sender=employer,
            body='Hi Ananya, are you available for the fan installation this week?',
        )

        Notification.objects.get_or_create(
            user=employer,
            title='New job application',
            message=f'{employee.full_name} applied to “{jobs[0].title}”.',
            link='/employer/applications',
            defaults={'category': 'APPLICATION'},
        )
        Notification.objects.get_or_create(
            user=employee,
            title='New hiring request',
            message=f'{employer.full_name} sent you a hiring request.',
            link='/worker/hiring-requests',
            defaults={'category': 'HIRING'},
        )

        self.stdout.write(
            self.style.SUCCESS(
                'Demo data ready. Employer: demo@servana.in / Employee: 9876543210 '
                f'/ Password: {DEMO_PASSWORD}'
            )
        )
        self.stdout.write(f'Jobs: {len(jobs)}, application: {application.id}, request: {request_obj.id}')
        self.stdout.write(
            f'Services: {listing.id}, bookings: {booking.id}, rentals: {rental_listing.id}, '
            f'payments: {payment.id}, conversations: {Conversation.objects.count()}'
        )
        if settings.DEBUG:
            self.stdout.write('DEBUG is enabled; media files are served from /media/.')