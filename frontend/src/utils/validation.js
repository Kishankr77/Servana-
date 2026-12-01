export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export const mobilePattern = /^[6-9]\d{9}$/
export const pincodePattern = /^\d{6}$/

export function isEmail(value = '') {
  return emailPattern.test(String(value).trim())
}

export function isMobile(value = '') {
  return mobilePattern.test(String(value).replace(/[\s-]/g, ''))
}

export function isPincode(value = '') {
  return pincodePattern.test(String(value).trim())
}

export function isStrongPassword(value = '') {
  return String(value).length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value)
}

export function isRequired(value) {
  return String(value ?? '').trim().length > 0
}

/** Convert Django snake_case field errors into the names used by our forms. */
export function mapApiFieldErrors(apiErrors, fieldMap = {}) {
  const mapped = {}
  Object.entries(apiErrors || {}).forEach(([key, message]) => {
    mapped[fieldMap[key] || key] = message
  })
  return mapped
}
