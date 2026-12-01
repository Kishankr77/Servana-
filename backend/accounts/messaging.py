"""Rules for opening a private conversation.

A thread is only allowed when the two accounts have already interacted on the
platform. This prevents cold messaging and keeps conversations scoped to a
real job, booking or rental context.
"""

from .models import Conversation, Role


def other_role(user):
    return Role.EMPLOYEE if user.role == Role.EMPLOYER else Role.EMPLOYER


def authorized_pair(employer, employee):
    """Return True when a real interaction exists between an employer/worker pair."""
    if not employer or not employee:
        return False
    if employer.role != Role.EMPLOYER or employee.role != Role.EMPLOYEE:
        return False
    if employer.id == employee.id:
        return False

    from bookings.models import Booking
    from jobs.models import Application, HiringRequest
    from rentals.models import RentalRequest

    if Application.objects.filter(job__employer=employer, worker=employee).exists():
        return True
    if HiringRequest.objects.filter(employer=employer, worker=employee).exists():
        return True
    if Booking.objects.filter(employer=employer, worker=employee).exists():
        return True
    if RentalRequest.objects.filter(owner=employer, customer=employee).exists():
        return True
    if RentalRequest.objects.filter(owner=employee, customer=employer).exists():
        return True
    return False


def conversation_for(user, other_user):
    """Return the canonical conversation for an employer/employee pair."""
    if user.role == Role.EMPLOYER:
        employer, employee = user, other_user
    else:
        employer, employee = other_user, user
    conversation, _ = Conversation.objects.get_or_create(
        employer=employer, employee=employee
    )
    return conversation


def is_participant(conversation, user):
    return bool(user and user.id in {conversation.employer_id, conversation.employee_id})
