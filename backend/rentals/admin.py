from django.contrib import admin

from .models import RentalListing


@admin.register(RentalListing)
class RentalListingAdmin(admin.ModelAdmin):
    list_display = (
        'title',
        'owner',
        'category',
        'city',
        'price_per_day',
        'status',
        'created_at',
    )
    list_filter = ('status', 'category', 'city')
    search_fields = ('title', 'description', 'owner__email', 'city', 'area', 'pin_code')
    autocomplete_fields = ('owner',)
    readonly_fields = ('created_at', 'updated_at')
