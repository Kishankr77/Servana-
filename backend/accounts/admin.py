from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import EmployerProfile, EmployeeProfile, User


@admin.register(User)
class ServanaUserAdmin(BaseUserAdmin):
    model = User
    ordering = ('-created_at',)
    list_display = (
        'email',
        'full_name',
        'phone',
        'role',
        'is_verified',
        'is_staff',
        'is_active',
        'created_at',
    )
    list_filter = ('role', 'is_verified', 'is_staff', 'is_active')
    search_fields = ('email', 'full_name', 'phone')
    readonly_fields = ('id', 'last_login', 'created_at', 'updated_at')
    filter_horizontal = ('groups', 'user_permissions')
    fieldsets = (
        (None, {'fields': ('id', 'email', 'password')}),
        ('Personal information', {'fields': ('full_name', 'phone', 'role')}),
        ('Status', {'fields': ('is_active', 'is_verified')}),
        (
            'Permissions',
            {'fields': ('is_staff', 'is_superuser', 'groups', 'user_permissions')},
        ),
        ('Important dates', {'fields': ('last_login', 'created_at', 'updated_at')}),
    )
    add_fieldsets = (
        (
            None,
            {
                'classes': ('wide',),
                'fields': (
                    'email',
                    'full_name',
                    'phone',
                    'role',
                    'password1',
                    'password2',
                ),
            },
        ),
    )


@admin.register(EmployerProfile)
class EmployerProfileAdmin(admin.ModelAdmin):
    list_display = (
        'user',
        'business_name',
        'business_type',
        'city',
        'state',
        'pin_code',
        'updated_at',
    )
    list_filter = ('business_type', 'state')
    search_fields = ('user__email', 'user__full_name', 'business_name', 'city', 'area', 'pin_code')
    readonly_fields = ('created_at', 'updated_at')
    autocomplete_fields = ('user',)


@admin.register(EmployeeProfile)
class EmployeeProfileAdmin(admin.ModelAdmin):
    list_display = (
        'user',
        'category',
        'profession',
        'experience',
        'employment_type',
        'city',
        'is_volunteer',
        'updated_at',
    )
    list_filter = ('category', 'experience', 'employment_type', 'availability', 'state')
    search_fields = (
        'user__email',
        'user__full_name',
        'profession',
        'skills',
        'city',
        'area',
        'pin_code',
    )
    readonly_fields = ('created_at', 'updated_at')
    autocomplete_fields = ('user',)
