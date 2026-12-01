"""Shared profile-completion helpers used by profile and dashboard APIs."""

from accounts.models import EmployerProfile, EmployeeProfile, Role


EMPLOYER_FIELDS = (
    ('full_name', 'Full name', 'account'),
    ('email', 'Email address', 'account'),
    ('phone', 'Mobile number', 'account'),
    ('business_name', 'Business name', 'business'),
    ('business_type', 'Business type', 'business'),
    ('city', 'City', 'location'),
    ('state', 'State', 'location'),
    ('area', 'Area / locality', 'location'),
    ('pin_code', 'PIN code', 'location'),
)

EMPLOYEE_FIELDS = (
    ('full_name', 'Full name', 'account'),
    ('email', 'Email address', 'account'),
    ('phone', 'Mobile number', 'account'),
    ('profile_picture', 'Profile photo', 'basics'),
    ('category', 'Worker category', 'basics'),
    ('profession', 'Profession', 'basics'),
    ('skills', 'Skills', 'basics'),
    ('experience', 'Experience level', 'work'),
    ('expected_salary', 'Expected pay', 'work'),
    ('wage_type', 'Pay basis', 'work'),
    ('employment_type', 'Employment type', 'work'),
    ('availability', 'Availability', 'work'),
    ('city', 'City', 'location'),
    ('state', 'State', 'location'),
    ('area', 'Area / locality', 'location'),
    ('pin_code', 'PIN code', 'location'),
    ('bio', 'Short introduction', 'basics'),
)


def _has_value(value):
    if value is None:
        return False
    if isinstance(value, str):
        return bool(value.strip())
    if hasattr(value, 'name'):
        return bool(value.name)
    return bool(value)


def get_profile_completion(user):
    """Return a completion score and the exact fields the user still needs."""
    if user.role == Role.EMPLOYER:
        profile = getattr(user, 'employer_profile', None)
        field_specs = EMPLOYER_FIELDS
        profile_model = EmployerProfile
    else:
        profile = getattr(user, 'employee_profile', None)
        field_specs = EMPLOYEE_FIELDS
        profile_model = EmployeeProfile

    missing = []
    completed = 0
    for field_name, label, section in field_specs:
        if hasattr(user, field_name):
            value = getattr(user, field_name)
        elif profile and hasattr(profile, field_name):
            value = getattr(profile, field_name)
        else:
            value = getattr(profile_model(), field_name, None)
        if _has_value(value):
            completed += 1
        else:
            missing.append({'field': field_name, 'label': label, 'section': section})

    total = len(field_specs)
    percent = round((completed / total) * 100) if total else 100
    return {
        'percent': percent,
        'completed': completed,
        'total': total,
        'missing': missing,
        'is_complete': completed == total,
    }
