"""Shared upload validation for API serializers."""

from pathlib import Path

from PIL import Image
from rest_framework import serializers

MAX_IMAGE_BYTES = 5 * 1024 * 1024
MAX_IMAGE_DIMENSION = 4096
MAX_RESUME_BYTES = 5 * 1024 * 1024
RESUME_EXTENSIONS = {'.pdf', '.doc', '.docx', '.txt'}


def _validate_size(value, max_bytes, label):
    if getattr(value, 'size', 0) > max_bytes:
        raise serializers.ValidationError(
            f'{label} must be smaller than {max_bytes // (1024 * 1024)} MB.'
        )
    return value


def validate_image_upload(value):
    """Accept real images only, with a sane size and pixel-dimension ceiling."""
    _validate_size(value, MAX_IMAGE_BYTES, 'Image')
    try:
        with Image.open(value) as image:
            image.verify()
            if max(image.size) > MAX_IMAGE_DIMENSION:
                raise serializers.ValidationError(
                    f'Image dimensions must not exceed {MAX_IMAGE_DIMENSION}px.'
                )
        value.seek(0)
    except serializers.ValidationError:
        raise
    except Exception as exc:  # Pillow raises several unrelated exception types.
        raise serializers.ValidationError('Upload a valid image file.') from exc
    return value


def validate_resume_upload(value):
    """Allow common resume formats while rejecting oversized or arbitrary files."""
    extension = Path(getattr(value, 'name', '')).suffix.lower()
    if extension not in RESUME_EXTENSIONS:
        allowed = ', '.join(sorted(RESUME_EXTENSIONS))
        raise serializers.ValidationError(f'Resume must be one of: {allowed}.')
    return _validate_size(value, MAX_RESUME_BYTES, 'Resume')
