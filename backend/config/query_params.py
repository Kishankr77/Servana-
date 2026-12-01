"""Safe parsers for untrusted query-string and boolean request values."""

from uuid import UUID

from rest_framework import serializers


def int_param(params, key):
    value = (params.get(key) or '').strip()
    if not value:
        return None
    try:
        parsed = int(value)
    except (TypeError, ValueError) as exc:
        raise serializers.ValidationError({key: 'Enter a valid whole number.'}) from exc
    if parsed <= 0:
        raise serializers.ValidationError({key: 'Enter a positive whole number.'})
    return parsed


def uuid_param(params, key):
    value = (params.get(key) or '').strip()
    if not value:
        return None
    try:
        return str(UUID(value))
    except (TypeError, ValueError) as exc:
        raise serializers.ValidationError({key: 'Enter a valid identifier.'}) from exc


def bool_value(value, default=True):
    if value is None:
        return default
    if isinstance(value, bool):
        return value
    text = str(value).strip().lower()
    if text in {'1', 'true', 'yes', 'on'}:
        return True
    if text in {'0', 'false', 'no', 'off'}:
        return False
    raise serializers.ValidationError('Enter a valid boolean value.')
