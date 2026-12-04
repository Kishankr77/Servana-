function messageFrom(value) {
  if (typeof value === 'string') return value.trim() || undefined
  if (Array.isArray(value)) {
    return value.find((item) => typeof item === 'string' && item.trim())?.trim()
  }
  return undefined
}

function fieldMessage(value) {
  const direct = messageFrom(value)
  if (direct || !value || typeof value !== 'object' || Array.isArray(value)) return direct

  for (const nested of Object.values(value)) {
    const message = messageFrom(nested)
    if (message) return message
  }
  return undefined
}

export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data
  if (!data) return messageFrom(error?.message) || fallback

  if (typeof data === 'string') {
    const message = messageFrom(data)
    return message && !message.startsWith('<') ? message : fallback
  }

  if (Array.isArray(data)) return messageFrom(data) || fallback

  for (const value of Object.values(data)) {
    const message = fieldMessage(value)
    if (message) return message
  }
  return fallback
}

export function getApiFieldErrors(error) {
  const data = error?.response?.data
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {}

  const fields = []
  for (const [key, value] of Object.entries(data)) {
    if (key === 'detail' || key === 'non_field_errors') continue
    const message = fieldMessage(value)
    if (message) fields.push([key, message])
  }
  return Object.fromEntries(fields)
}
