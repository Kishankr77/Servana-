from rest_framework.permissions import BasePermission

from accounts.models import Role


class IsJobParticipant(BasePermission):
    """Allow access to an object owned by either side of a hiring workflow."""

    message = 'You do not have access to this hiring record.'

    def has_object_permission(self, request, view, obj):
        user = request.user
        if not user.is_authenticated:
            return False
        if user.role == Role.EMPLOYER:
            if hasattr(obj, 'job') and obj.job_id:
                return obj.job.employer_id == user.id
            return getattr(obj, 'employer_id', None) == user.id
        if user.role == Role.EMPLOYEE:
            return getattr(obj, 'worker_id', None) == user.id
        return False


class IsSavedJobOwner(BasePermission):
    message = 'You can only manage your own saved jobs.'

    def has_object_permission(self, request, view, obj):
        return obj.worker_id == request.user.id
