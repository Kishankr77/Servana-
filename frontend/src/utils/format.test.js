import assert from 'node:assert/strict'
import { test } from 'node:test'

import { formatDate, formatRelative } from './format.js'

test('date displays use a placeholder for missing and invalid dates', () => {
  for (const value of [null, undefined, '', 'not a date']) {
    assert.equal(formatDate(value), '—')
    assert.equal(formatRelative(value), '—')
  }
})

test('relative dates still show recent intervals or fall back to a calendar date', () => {
  const recent = new Date(Date.now() - 120_000).toISOString()
  const older = '2023-06-15T12:00:00Z'

  assert.equal(formatRelative(recent), '2m ago')
  assert.equal(formatRelative(older), formatDate(older))
  assert.match(formatDate(older), /2023/)
})
