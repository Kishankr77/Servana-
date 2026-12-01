from django.db import migrations


def map_accepted_to_confirmed(apps, schema_editor):
    Booking = apps.get_model('bookings', 'Booking')
    Booking.objects.filter(status='ACCEPTED').update(status='CONFIRMED')


def map_confirmed_to_accepted(apps, schema_editor):
    Booking = apps.get_model('bookings', 'Booking')
    Booking.objects.filter(status='CONFIRMED').update(status='ACCEPTED')


class Migration(migrations.Migration):
    dependencies = [
        ('bookings', '0002_booking_booking_type_alter_booking_status_review'),
    ]

    operations = [
        migrations.RunPython(map_accepted_to_confirmed, map_confirmed_to_accepted),
    ]
