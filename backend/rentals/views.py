from django.db import transaction
from django.db.models import Q
from rest_framework import generics
from rest_framework.permissions import AllowAny, IsAuthenticated

from accounts.models import Role
from config.query_params import uuid_param
from jobs.notifications import notify

from .models import RentalListing, RentalRequest, RentalRequestStatus, RentalStatus
from .serializers import RentalListingSerializer, RentalRequestSerializer


def _rental_path(user):
    return '/worker/rentals' if getattr(user, 'role', None) == Role.EMPLOYEE else '/employer/rentals'


class RentalListingListCreateView(generics.ListCreateAPIView):
    serializer_class = RentalListingSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAuthenticated()]

    def get_queryset(self):
        queryset = RentalListing.objects.select_related('owner').prefetch_related('photos')
        if self.request.method == 'GET':
            queryset = queryset.filter(status=RentalStatus.AVAILABLE)
            params = self.request.query_params

            query = (params.get('q') or params.get('search') or '').strip()
            city = (params.get('city') or params.get('location') or '').strip()
            state = (params.get('state') or '').strip()
            area = (params.get('area') or '').strip()
            pincode = (params.get('pin') or params.get('pincode') or '').strip()
            category = (params.get('category') or '').strip()
            availability = (params.get('availability') or '').strip()
            mine = str(params.get('mine', '')).lower() in {'1', 'true', 'yes'}

            if query:
                queryset = queryset.filter(
                    Q(title__icontains=query) | Q(description__icontains=query)
                )
            if city:
                queryset = queryset.filter(city__icontains=city)
            if state:
                queryset = queryset.filter(state__icontains=state)
            if area:
                queryset = queryset.filter(area__icontains=area)
            if pincode:
                queryset = queryset.filter(pin_code__startswith=pincode)
            if category:
                queryset = queryset.filter(category__iexact=category)
            if availability:
                queryset = queryset.filter(availability__iexact=availability)
            owner_id = uuid_param(params, 'owner')
            if owner_id:
                queryset = queryset.filter(owner_id=owner_id)
            if mine:
                if not self.request.user.is_authenticated:
                    queryset = queryset.none()
                else:
                    queryset = queryset.filter(owner=self.request.user)
                    if str(params.get('include_inactive', '')).lower() in {'1', 'true', 'yes'}:
                        queryset = (
                            RentalListing.objects.select_related('owner')
                            .prefetch_related('photos')
                            .filter(owner=self.request.user)
                        )

            try:
                min_price = params.get('min_price')
                if min_price:
                    queryset = queryset.filter(price_per_day__gte=float(min_price))
                max_price = params.get('max_price')
                if max_price:
                    queryset = queryset.filter(price_per_day__lte=float(max_price))
            except (TypeError, ValueError):
                pass

            return queryset.order_by('-created_at')
        return queryset

    def perform_create(self, serializer):
        serializer.save()


class RentalListingDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = RentalListingSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAuthenticated()]

    def get_queryset(self):
        queryset = RentalListing.objects.select_related('owner').prefetch_related('photos')
        if self.request.method == 'GET':
            return queryset.filter(status=RentalStatus.AVAILABLE)
        return queryset.filter(owner=self.request.user)


class RentalRequestListCreateView(generics.ListCreateAPIView):
    serializer_class = RentalRequestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        queryset = RentalRequest.objects.filter(
            Q(customer=user) | Q(owner=user)
        ).select_related('listing', 'customer', 'owner').prefetch_related('listing__photos')
        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status__iexact=status_filter)
        role = self.request.query_params.get('role')
        if role == 'made':
            queryset = queryset.filter(customer=user)
        elif role == 'received':
            queryset = queryset.filter(owner=user)
        return queryset.order_by('-created_at')

    def perform_create(self, serializer):
        rental_request = serializer.save()
        notify(
            rental_request.owner,
            'New rental request',
            f'{rental_request.customer.full_name} requested “{rental_request.listing.title}”.',
            _rental_path(rental_request.owner),
            category='RENTAL',
            metadata={'rental_request_id': rental_request.id},
        )
        notify(
            rental_request.customer,
            'Rental request sent',
            f'Your request for “{rental_request.listing.title}” was sent.',
            _rental_path(rental_request.customer),
            category='RENTAL',
            metadata={'rental_request_id': rental_request.id},
        )


class RentalRequestDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = RentalRequestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return RentalRequest.objects.filter(
            Q(customer=user) | Q(owner=user)
        ).select_related('listing', 'customer', 'owner')

    def perform_update(self, serializer):
        with transaction.atomic():
            previous_status = serializer.instance.status
            rental_request = serializer.save()
            listing = RentalListing.objects.select_for_update().get(
                pk=rental_request.listing_id
            )
            other_accepted = (
                RentalRequest.objects.filter(
                    listing=listing, status=RentalRequestStatus.ACCEPTED
                )
                .exclude(pk=rental_request.pk)
                .exists()
            )

            if previous_status != rental_request.status:
                if rental_request.status == RentalRequestStatus.ACCEPTED:
                    listing.status = RentalStatus.RENTED
                elif rental_request.status in {
                    RentalRequestStatus.COMPLETED,
                    RentalRequestStatus.CANCELLED,
                    RentalRequestStatus.REJECTED,
                } and not other_accepted:
                    listing.status = RentalStatus.AVAILABLE
                listing.save(update_fields=['status', 'updated_at'])

                recipient = (
                    rental_request.customer
                    if rental_request.status
                    in {RentalRequestStatus.ACCEPTED, RentalRequestStatus.REJECTED}
                    else rental_request.owner
                )
                notify(
                    recipient,
                    'Rental request update',
                    f'“{rental_request.listing.title}” is now '
                    f'{rental_request.get_status_display().lower()}.',
                    _rental_path(recipient),
                    category='RENTAL',
                    metadata={'rental_request_id': rental_request.id},
                )

    def perform_destroy(self, instance):
        if instance.customer_id != self.request.user.id or instance.status != RentalRequestStatus.PENDING:
            from rest_framework.exceptions import PermissionDenied

            raise PermissionDenied('Only a pending request can be withdrawn by its customer.')
        instance.delete()
