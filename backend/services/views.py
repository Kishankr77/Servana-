from django.db.models import Q
from rest_framework import generics
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny, IsAuthenticated

from accounts.models import Role
from accounts.permissions import IsEmployee
from config.query_params import uuid_param

from .models import ServiceCategory, ServiceListing
from .serializers import ServiceCategorySerializer, ServiceListingSerializer


class ServiceCategoryListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = ServiceCategorySerializer
    queryset = ServiceCategory.objects.filter(is_active=True)


class ServiceListingListCreateView(generics.ListCreateAPIView):
    serializer_class = ServiceListingSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAuthenticated(), IsEmployee()]

    def get_queryset(self):
        queryset = ServiceListing.objects.select_related('owner', 'category').prefetch_related('photos')
        if self.request.method == 'GET':
            queryset = queryset.filter(is_active=True)
            params = self.request.query_params

            query = (params.get('q') or params.get('search') or '').strip()
            city = (params.get('city') or params.get('location') or '').strip()
            area = (params.get('area') or '').strip()
            state = (params.get('state') or '').strip()
            pincode = (params.get('pin') or params.get('pincode') or '').strip()
            category = (params.get('category') or '').strip()
            availability = (params.get('availability') or '').strip()
            pricing_type = (params.get('pricing_type') or params.get('price_unit') or '').strip()
            provider_id = uuid_param(params, 'provider')
            mine = str(params.get('mine', '')).lower() in {'1', 'true', 'yes'}

            if query:
                queryset = queryset.filter(
                    Q(title__icontains=query)
                    | Q(description__icontains=query)
                    | Q(category__name__icontains=query)
                )
            if city:
                queryset = queryset.filter(city__icontains=city)
            if area:
                queryset = queryset.filter(area__icontains=area)
            if state:
                queryset = queryset.filter(state__icontains=state)
            if pincode:
                queryset = queryset.filter(pin_code__startswith=pincode)
            if category:
                queryset = queryset.filter(category__name__iexact=category)
            if availability:
                queryset = queryset.filter(availability__iexact=availability)
            if pricing_type:
                queryset = queryset.filter(price_unit__iexact=pricing_type)
            if provider_id:
                queryset = queryset.filter(owner_id=provider_id)
            if mine:
                if not self.request.user.is_authenticated:
                    queryset = queryset.none()
                else:
                    queryset = queryset.filter(owner=self.request.user)

            try:
                min_price = params.get('min_price')
                if min_price:
                    queryset = queryset.filter(price__gte=float(min_price))
                max_price = params.get('max_price')
                if max_price:
                    queryset = queryset.filter(price__lte=float(max_price))
            except (TypeError, ValueError):
                pass

            return queryset.order_by('-created_at')
        return queryset

    def perform_create(self, serializer):
        serializer.save()


class ServiceListingDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ServiceListingSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAuthenticated(), IsEmployee()]

    def get_queryset(self):
        queryset = ServiceListing.objects.select_related('owner', 'category').prefetch_related('photos')
        if self.request.method == 'GET':
            return queryset.filter(is_active=True)
        return queryset.filter(owner=self.request.user)

    def perform_update(self, serializer):
        if serializer.instance.owner_id != self.request.user.id:
            raise PermissionDenied('You can only edit your own service listings.')
        serializer.save()

    def perform_destroy(self, instance):
        if instance.owner_id != self.request.user.id:
            raise PermissionDenied('You can only delete your own service listings.')
        instance.is_active = False
        instance.save(update_fields=['is_active', 'updated_at'])
