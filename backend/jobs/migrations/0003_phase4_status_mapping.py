"""Map Phase 3 workflow values onto the expanded Phase 4 status vocabularies."""

from django.db import migrations
from django.db.models import F


def map_legacy_values(apps, schema_editor):
    Application = apps.get_model('jobs', 'Application')
    HiringRequest = apps.get_model('jobs', 'HiringRequest')

    Application.objects.filter(status='PENDING').update(status='SUBMITTED')
    Application.objects.filter(status='REVIEWED').update(status='UNDER_REVIEW')
    Application.objects.filter(cover_message='').update(
        cover_message=F('cover_note')
    )

    HiringRequest.objects.filter(status='DECLINED').update(status='REJECTED')
    for request_obj in HiringRequest.objects.filter(work_title=''):
        title = request_obj.job.title if request_obj.job_id else (request_obj.message[:120] or 'Direct hiring')
        HiringRequest.objects.filter(pk=request_obj.pk).update(
            work_title=title, work_description=request_obj.message
        )


def reverse_mapping(apps, schema_editor):
    Application = apps.get_model('jobs', 'Application')
    HiringRequest = apps.get_model('jobs', 'HiringRequest')

    Application.objects.filter(status='SUBMITTED').update(status='PENDING')
    Application.objects.filter(status='UNDER_REVIEW').update(status='REVIEWED')
    HiringRequest.objects.filter(status='REJECTED').update(status='DECLINED')


class Migration(migrations.Migration):
    dependencies = [
        ('jobs', '0002_application_cover_message_application_experience_and_more'),
    ]

    operations = [
        migrations.RunPython(map_legacy_values, reverse_mapping),
    ]
