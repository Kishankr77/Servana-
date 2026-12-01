from django.db import transaction
from rest_framework import serializers

from accounts.models import Availability, Role
from config.validators import validate_image_upload
from accounts.serializers import media_url

from .models import ServiceCategory, ServiceImage, ServiceListing


class ServiceCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceCategory
        fields = ('id', 'name', 'slug', 'description', 'icon', 'is_active', 'created_at')
        read_only_fields = fields


class ServiceListingSerializer(serializers.ModelSerializer):
    provider = serializers.CharField(source='owner_id', read_only=True)
    provider_name = serializers.CharField(source='owner.full_name', read_only=True)
    category_name = serializers.CharField(source='category.name', read_only=True, default=None)
    pricing_type = serializers.CharField(source='price_unit', read_only=True)
    availability = serializers.ChoiceField(choices=Availability.choices, required=False)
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
        model = ServiceListing
        fields = (
            'id',
            'owner',
            'provider',
            'provider_name',
            'category',
            'category_name',
            'title',
            'description',
            'city',
            'state',
            'area',
            'pin_code',
            'price',
            'price_unit',
            'pricing_type',
            'availability',
            'rating',
            'review_count',
            'image_urls',
            'images',
            'is_active',
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'owner',
            'provider',
            'provider_name',
            'category_name',
            'pricing_type',
            'rating',
            'review_count',
            'image_urls',
            'created_at',
            'updated_at',
        )

    def to_internal_value(self, data):
        """Accept the friendlier `pricing_type` alias used by the UI."""
        values = data.copy()
        if 'pricing_type' in values and 'price_unit' not in values:
            values['price_unit'] = values.get('pricing_type')
        if values.get('is_active') == '':
            values.pop('is_active')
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

    def validate_price(self, value):
        if value is not None and value <= 0:
            raise serializers.ValidationError('Pricing must be greater than zero.')
        return value

    def validate(self, attrs):
        request = self.context.get('request')
        user = getattr(request, 'user', None)

        if self.instance is None:
            if not user or not user.is_authenticated or user.role != Role.EMPLOYEE:
                raise serializers.ValidationError(
                    {'detail': 'Only employee accounts can publish service listings.'}
                )
            if not hasattr(user, 'employee_profile'):
                raise serializers.ValidationError(
                    {'detail': 'Complete your worker profile before publishing a service.'}
                )
            if not attrs.get('category'):
                raise serializers.ValidationError(
                    {'category': 'Select the category that best describes this service.'}
                )
        elif user and user.is_authenticated and self.instance.owner_id != user.id:
            raise serializers.ValidationError(
                {'detail': 'You can only edit your own service listings.'}
            )
        return attrs

    def create(self, validated_data):
        images = validated_data.pop('images', [])
        # A new listing is published immediately; blank multipart form values
        # must never turn a fresh service into an inactive one.
        validated_data['is_active'] = True
        with transaction.atomic():
            listing = ServiceListing.objects.create(
                **validated_data, owner=self.context['request'].user
            )
            for image in images:
                ServiceImage.objects.create(listing=listing, image=image)
        return listing

    def update(self, instance, validated_data):
        images = validated_data.pop('images', [])
        with transaction.atomic():
            for field, value in validated_data.items():
                setattr(instance, field, value)
            instance.save()
            for image in images:
                ServiceImage.objects.create(listing=instance, image=image)
        return instance


class ServiceImageSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = ServiceImage
        fields = ('id', 'image_url', 'caption', 'created_at')
        read_only_fields = fields

    def get_image_url(self, obj):
        return media_url(obj.image, self.context.get('request'))
