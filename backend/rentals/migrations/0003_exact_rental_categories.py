from django.db import migrations


RENTAL_CATEGORIES = (
    'Construction Equipment',
    'Tools',
    'Machinery',
    'Event Equipment',
    'Other Rental Items',
)


def normalize_categories(apps, schema_editor):
    RentalListing = apps.get_model('rentals', 'RentalListing')
    RentalListing.objects.exclude(category__in=RENTAL_CATEGORIES).update(
        category='Other Rental Items'
    )


class Migration(migrations.Migration):
    dependencies = [
        ('rentals', '0002_rentallisting_availability_and_more'),
    ]

    operations = [
        migrations.RunPython(normalize_categories, migrations.RunPython.noop),
    ]
