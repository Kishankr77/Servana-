from django.contrib import admin

from .models import Payment


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'booking',
        'employer',
        'worker',
        'amount',
        'method',
        'status',
        'paid_at',
    )
    list_filter = ('status', 'method')
    search_fields = ('booking__title', 'employer__email', 'worker__email', 'transaction_id')
    autocomplete_fields = ('booking', 'employer', 'worker')
    readonly_fields = ('created_at', 'updated_at')
