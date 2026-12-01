from django.db import migrations


SERVICE_CATEGORIES = (
    'Cleaning',
    'Plumbing',
    'Electrical',
    'Painting',
    'Carpentry',
    'AC Repair',
    'Photography',
    'Tutoring',
    'Graphic Design',
    'Other Professional Services',
)


def slugify(value):
    return value.lower().replace(' / ', '-').replace(' & ', '-').replace(' ', '-').replace('/', '-')


def install_categories(apps, schema_editor):
    ServiceCategory = apps.get_model('services', 'ServiceCategory')
    ServiceListing = apps.get_model('services', 'ServiceListing')

    categories = {}
    for name in SERVICE_CATEGORIES:
        category, _ = ServiceCategory.objects.get_or_create(
            name=name,
            defaults={'slug': slugify(name), 'is_active': True},
        )
        if not category.is_active:
            category.is_active = True
            category.save(update_fields=['is_active'])
        categories[name] = category

    fallback = categories['Other Professional Services']
    ServiceListing.objects.exclude(category__name__in=SERVICE_CATEGORIES).update(category=fallback)
    ServiceListing.objects.filter(category__isnull=True).update(category=fallback)
    ServiceCategory.objects.exclude(name__in=SERVICE_CATEGORIES).update(is_active=False)


def restore_legacy_categories(apps, schema_editor):
    ServiceCategory = apps.get_model('services', 'ServiceCategory')
    ServiceCategory.objects.filter(name='Home Repairs').update(is_active=True)


class Migration(migrations.Migration):
    dependencies = [
        ('services', '0002_servicelisting_availability_servicelisting_rating_and_more'),
    ]

    operations = [
        migrations.RunPython(install_categories, restore_legacy_categories),
    ]
