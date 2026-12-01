from rest_framework.permissions import BasePermission

from accounts.models import Role


class IsEmployer(BasePermission):
    """Allow access only to authenticated employer accounts."""

    message = 'This action is available to employer accounts only.'

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and user.role == Role.EMPLOYER
        )


class IsEmployee(BasePermission):
    """Allow access only to authenticated employee accounts."""

    message = 'This action is available to employee accounts only.'

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and user.role == Role.EMPLOYEE
        )


class IsEmployerOnly(IsEmployer):
    """Alias used by worker discovery endpoints."""


class IsEmployeeOnly(IsEmployee):
    """Alias used by employee-only endpoints."""


class IsProfileOwner(BasePermission):
    """Allow an object only to the user who owns it."""

    message = 'You do not have permission to modify this resource.'

    def has_object_permission(self, request, view, obj):
        owner = getattr(obj, 'user', obj)
        return owner == request.user
