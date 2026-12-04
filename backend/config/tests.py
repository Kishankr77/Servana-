from django.test import SimpleTestCase
from rest_framework.exceptions import ValidationError

from .query_params import bool_value, int_param, uuid_param


class QueryParameterTests(SimpleTestCase):
    def test_optional_filters_treat_blank_inputs_as_unset(self):
        for parser in (int_param, uuid_param):
            for params in ({}, {'filter': ''}, {'filter': '  '}):
                with self.subTest(parser=parser.__name__, params=params):
                    self.assertIsNone(parser(params, 'filter'))

    def test_integer_filter_requires_a_positive_whole_number(self):
        self.assertEqual(int_param({'page': ' 12 '}, 'page'), 12)

        for value in ('0', '-1', '1.5', 'no'):
            with self.subTest(value=value):
                with self.assertRaises(ValidationError) as error:
                    int_param({'page': value}, 'page')
                self.assertIn('page', error.exception.detail)

    def test_identifier_filter_returns_a_canonical_uuid(self):
        value = '550E8400-E29B-41D4-A716-446655440000'
        self.assertEqual(uuid_param({'id': f' {value} '}, 'id'), value.lower())

        with self.assertRaises(ValidationError) as error:
            uuid_param({'id': 'not-a-uuid'}, 'id')
        self.assertIn('id', error.exception.detail)

    def test_boolean_filter_supports_defaults_and_explicit_values(self):
        self.assertTrue(bool_value(None))
        self.assertFalse(bool_value(None, default=False))

        for value in (True, '1', 'TRUE', 'yes', ' on '):
            with self.subTest(value=value):
                self.assertTrue(bool_value(value))

        for value in (False, '0', 'FALSE', 'no', ' off '):
            with self.subTest(value=value):
                self.assertFalse(bool_value(value))

        with self.assertRaises(ValidationError):
            bool_value('maybe')
