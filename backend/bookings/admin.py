from django.contrib import admin

from .models import Booking


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = (
        'title',
        'employer',
        'worker',
        'status',
        'scheduled_for',
        'agreed_amount',
        'created_at',
    )
    list_filter = ('status', 'city')
    search_fields = ('title', 'description', 'employer__email', 'worker__email')
    autocomplete_fields = ('employer', 'worker', 'service')
    readonly_fields = ('created_at', 'updated_at')
