from rest_framework.permissions import BasePermission

from .models import Booking


class IsBookingParticipant(BasePermission):
    message = 'You are not a participant of this booking.'

    def has_object_permission(self, request, view, obj):
        return request.user in {obj.employer, obj.worker}
