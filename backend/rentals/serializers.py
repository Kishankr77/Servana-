from django.db import IntegrityError, transaction
from rest_framework import serializers

from accounts.models import Availability
from accounts.serializers import media_url
from config.validators import validate_image_upload

from .models import (
    PricingPeriod,
    RentalCategory,
    RentalImage,
    RentalListing,
    RentalRequest,
    RentalRequestStatus,
    RentalStatus,
)


class RentalListingSerializer(serializers.ModelSerializer):
    owner_name = serializers.CharField(source='owner.full_name', read_only=True)
    provider = serializers.CharField(source='owner_id', read_only=True)
    item_name = serializers.CharField(source='title', read_only=True)
    price = serializers.DecimalField(
        source='price_per_day', max_digits=12, decimal_places=2, required=False
    )
    image_urls = serializers.SerializerMethodField()
    images = serializers.ListField(
        child=serializers.ImageField(validators=[validate_image_upload]),
        write_only=True,
        required=False,
        allow_empty=True,
    )

    def validate_images(self, value):
        if len(value) > 6:
            raise serializers.ValidationError('Upload at most 6 images.')
        return value

    class Meta:
        model = RentalListing
        fields = (
            'id',
            'owner',
            'owner_name',
            'provider',
            'title',
            'item_name',
            'category',
            'description',
            'city',
            'state',
            'area',
            'pin_code',
            'price',
            'price_per_day',
            'pricing_period',
            'availability',
            'available_from',
            'available_to',
            'status',
            'image_urls',
            'images',
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'owner',
            'owner_name',
            'provider',
            'item_name',
            'image_urls',
            'created_at',
            'updated_at',
        )

    def to_internal_value(self, data):
        values = data.copy()
        if 'price' in values and 'price_per_day' not in values:
            values['price_per_day'] = values.get('price')
        if 'item_name' in values and 'title' not in values:
            values['title'] = values.get('item_name')
        if values.get('status') == '':
            values.pop('status')
        return super().to_internal_value(values)

    def get_image_urls(self, listing):
        request = self.context.get('request')
        return [
            media_url(photo.image, request)
            for photo in listing.photos.all()
            if photo.image
        ]

    def validate_pin_code(self, value):
        if not str(value or '').isdigit() or len(str(value)) != 6:
            raise serializers.ValidationError('Enter a valid 6-digit PIN code.')
        return value

    def validate_category(self, value):
        if value not in RentalCategory.values:
            raise serializers.ValidationError('Select a valid rental category.')
        return value

    def validate_pricing_period(self, value):
        if value and value not in PricingPeriod.values:
            raise serializers.ValidationError('Select a valid pricing period.')
        return value

    def validate_availability(self, value):
        if value and value not in Availability.values:
            raise serializers.ValidationError('Select a valid availability option.')
        return value

    def validate_price_per_day(self, value):
        if value is not None and value <= 0:
            raise serializers.ValidationError('Price must be greater than zero.')
        return value

    def validate(self, attrs):
        start = attrs.get('available_from')
        end = attrs.get('available_to')
        if start and end and end < start:
            raise serializers.ValidationError(
                {'available_to': 'End date must be on or after the start date.'}
            )
        return attrs

    def create(self, validated_data):
        images = validated_data.pop('images', [])
        validated_data['status'] = RentalStatus.AVAILABLE
        with transaction.atomic():
            listing = RentalListing.objects.create(
                **validated_data, owner=self.context['request'].user
            )
            for image in images:
                RentalImage.objects.create(listing=listing, image=image)
        return listing

    def update(self, instance, validated_data):
        images = validated_data.pop('images', [])
        with transaction.atomic():
            for field, value in validated_data.items():
                setattr(instance, field, value)
            instance.save()
            for image in images:
                RentalImage.objects.create(listing=instance, image=image)
        return instance


class RentalRequestSerializer(serializers.ModelSerializer):
    listing_title = serializers.CharField(source='listing.title', read_only=True)
    listing_category = serializers.CharField(source='listing.category', read_only=True)
    customer_name = serializers.CharField(source='customer.full_name', read_only=True)
    owner_name = serializers.CharField(source='owner.full_name', read_only=True)
    listing_image = serializers.SerializerMethodField()
    status = serializers.ChoiceField(choices=RentalRequestStatus.choices, required=False)

    class Meta:
        model = RentalRequest
        fields = (
            'id',
            'listing',
            'listing_title',
            'listing_category',
            'listing_image',
            'customer',
            'customer_name',
            'owner',
            'owner_name',
            'start_date',
            'end_date',
            'quantity',
            'quoted_amount',
            'message',
            'status',
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'listing_title',
            'listing_category',
            'listing_image',
            'customer',
            'customer_name',
            'owner',
            'owner_name',
            'quoted_amount',
            'created_at',
            'updated_at',
        )

    def get_listing_image(self, obj):
        request = self.context.get('request')
        photo = obj.listing.photos.first()
        return media_url(photo.image, request) if photo else None

    def validate_quantity(self, value):
        if value is not None and value < 1:
            raise serializers.ValidationError('Quantity must be at least one.')
        return value

    def validate(self, attrs):
        request = self.context.get('request')
        user = getattr(request, 'user', None)

        if self.instance is None:
            listing = attrs.get('listing')
            if not user or not user.is_authenticated:
                raise serializers.ValidationError({'detail': 'Authentication is required.'})
            if not listing:
                raise serializers.ValidationError({'listing': 'Select a rental item.'})
            if listing.owner_id == user.id:
                raise serializers.ValidationError(
                    {'listing': 'You cannot request your own rental item.'}
                )
            if RentalRequest.objects.filter(
                listing=listing,
                customer=user,
                status__in=[RentalRequestStatus.PENDING, RentalRequestStatus.ACCEPTED],
            ).exists():
                raise serializers.ValidationError(
                    {'detail': 'You already have an active request for this item.'}
                )
            if listing.status != RentalStatus.AVAILABLE:
                raise serializers.ValidationError(
                    {'listing': 'This rental item is not currently available.'}
                )
            start = attrs.get('start_date')
            end = attrs.get('end_date')
            if start and end and end < start:
                raise serializers.ValidationError(
                    {'end_date': 'End date must be on or after the start date.'}
                )
            if listing.available_from and start and start < listing.available_from:
                raise serializers.ValidationError(
                    {'start_date': 'This item is not available until ' + str(listing.available_from)}
                )
            if listing.available_to and end and end > listing.available_to:
                raise serializers.ValidationError(
                    {'end_date': 'This item is only available until ' + str(listing.available_to)}
                )
            return attrs

        if self.instance is not None and set(attrs) - {'status'}:
            raise serializers.ValidationError(
                {'detail': 'Only the status can change after a request is created.'}
            )
        allowed_transitions = {
            RentalRequestStatus.PENDING: {
                RentalRequestStatus.ACCEPTED,
                RentalRequestStatus.REJECTED,
                RentalRequestStatus.CANCELLED,
            },
            RentalRequestStatus.ACCEPTED: {
                RentalRequestStatus.COMPLETED,
                RentalRequestStatus.CANCELLED,
            },
        }
        new_status = attrs.get('status')
        if new_status and new_status != self.instance.status:
            allowed = allowed_transitions.get(self.instance.status, set())
            if new_status not in allowed:
                raise serializers.ValidationError(
                    {'status': 'That status change is not allowed.'}
                )
            is_owner = user.id == self.instance.owner_id
            is_customer = user.id == self.instance.customer_id
            if new_status in {RentalRequestStatus.ACCEPTED, RentalRequestStatus.REJECTED, RentalRequestStatus.COMPLETED} and not is_owner:
                raise serializers.ValidationError(
                    {'detail': 'Only the item owner can make this status change.'}
                )
            if new_status == RentalRequestStatus.CANCELLED and not (is_owner or is_customer):
                raise serializers.ValidationError(
                    {'detail': 'Only the owner or customer can cancel a rental request.'}
                )
        return attrs

    def create(self, validated_data):
        listing = validated_data['listing']
        user = self.context['request'].user
        start = validated_data['start_date']
        end = validated_data['end_date']
        days = max((end - start).days + 1, 1)
        quantity = validated_data.get('quantity', 1)
        try:
            return RentalRequest.objects.create(
                listing=listing,
                customer=user,
                owner=listing.owner,
                start_date=start,
                end_date=end,
                quantity=quantity,
                quoted_amount=listing.price_per_day * days * quantity,
                message=validated_data.get('message', ''),
            )
        except IntegrityError as exc:
            raise serializers.ValidationError(
                {'detail': 'You already have an active request for this item.'}
            ) from exc
