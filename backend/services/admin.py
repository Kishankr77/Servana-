from django.contrib import admin

from .models import ServiceCategory, ServiceListing


@admin.register(ServiceCategory)
class ServiceCategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug', 'is_active', 'created_at')
    list_filter = ('is_active',)
    search_fields = ('name', 'description')
    prepopulated_fields = {'slug': ('name',)}


@admin.register(ServiceListing)
class ServiceListingAdmin(admin.ModelAdmin):
    list_display = (
        'title',
        'owner',
        'category',
        'city',
        'price',
        'price_unit',
        'is_active',
        'created_at',
    )
    list_filter = ('is_active', 'price_unit', 'category')
    search_fields = ('title', 'description', 'owner__email', 'city', 'area', 'pin_code')
    autocomplete_fields = ('owner', 'category')
    readonly_fields = ('created_at', 'updated_at')
