from django.http import JsonResponse
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


def health(request):
    """Lightweight liveness probe for local checks and deployment smoke tests."""
    return JsonResponse({'status': 'ok'})


@api_view(['GET'])
@permission_classes([AllowAny])
def api_root(request):
    """Discoverable entry point for the Servana API."""
    sections = (
        'health',
        'accounts',
        'jobs',
        'services',
        'bookings',
        'rentals',
        'payments',
    )
    return Response(
        {section: request.build_absolute_uri(f'/api/{section}/') for section in sections}
    )
