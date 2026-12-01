from django.contrib import admin

from .models import Application, HiringRequest, JobPost, Notification, SavedJob


@admin.register(JobPost)
class JobPostAdmin(admin.ModelAdmin):
    list_display = (
        'title',
        'employer',
        'status',
        'employment_type',
        'city',
        'workers_required',
        'pay_amount',
        'applicant_count',
        'created_at',
    )
    list_filter = ('status', 'employment_type', 'category', 'city')
    search_fields = (
        'title',
        'description',
        'skills',
        'city',
        'area',
        'pin_code',
        'employer__full_name',
    )
    readonly_fields = ('applicant_count', 'created_at', 'updated_at')


@admin.register(Application)
class ApplicationAdmin(admin.ModelAdmin):
    list_display = ('worker', 'job', 'status', 'experience', 'created_at')
    list_filter = ('status',)
    search_fields = ('worker__full_name', 'job__title', 'cover_message', 'experience')
    readonly_fields = ('created_at', 'updated_at')


@admin.register(HiringRequest)
class HiringRequestAdmin(admin.ModelAdmin):
    list_display = (
        'work_title',
        'employer',
        'worker',
        'status',
        'salary',
        'booking',
        'created_at',
    )
    list_filter = ('status', 'payment_type')
    search_fields = (
        'work_title',
        'employer__full_name',
        'worker__full_name',
        'work_description',
    )
    readonly_fields = ('created_at', 'updated_at')


@admin.register(SavedJob)
class SavedJobAdmin(admin.ModelAdmin):
    list_display = ('worker', 'job', 'created_at')
    search_fields = ('worker__full_name', 'job__title')


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ('title', 'user', 'is_read', 'created_at')
    list_filter = ('is_read',)
    search_fields = ('title', 'message', 'user__full_name')
