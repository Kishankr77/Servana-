import assert from 'node:assert/strict'
import { test } from 'node:test'

import { getApiErrorMessage, getApiFieldErrors } from './apiErrors.js'

const responseError = (data) => ({ response: { data } })

test('extracts readable DRF errors from direct, list and nested fields', () => {
  const error = responseError({
    ignored: [],
    profile: { identity: [null, 'Name is required.'] },
    email: 'Enter an email address.',
    detail: 'Validation failed.',
  })

  assert.equal(getApiErrorMessage(error), 'Name is required.')
  assert.deepEqual(getApiFieldErrors(error), {
    profile: 'Name is required.',
    email: 'Enter an email address.',
  })
})

test('uses the fallback for HTML responses and non-text errors', () => {
  assert.equal(getApiErrorMessage(responseError(' <!doctype html><title>502</title>'), 'Try again'), 'Try again')
  assert.equal(getApiErrorMessage(responseError({ id: [{ code: 'invalid' }] }), 'Try again'), 'Try again')
  assert.deepEqual(getApiFieldErrors(responseError({ id: [{ code: 'invalid' }] })), {})
  assert.equal(getApiErrorMessage(new Error('Network error')), 'Network error')
})
