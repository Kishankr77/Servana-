export function formatAmount(value, unit = '') {
  if (value === null || value === undefined || value === '') return 'Negotiable'
  const number = Number(value)
  if (Number.isNaN(number)) return String(value)
  const formatted = number.toLocaleString('en-IN', {
    maximumFractionDigits: number % 1 === 0 ? 0 : 2,
  })
  return `₹${formatted}${unit ? ` / ${unit}` : ''}`
}

export function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatRelative(value) {
  if (!value) return '—'
  const difference = Date.now() - new Date(value).getTime()
  if (Number.isNaN(difference)) return '—'
  const minutes = Math.floor(difference / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return formatDate(value)
}

export function splitSkills(value) {
  if (Array.isArray(value)) return value.filter(Boolean)
  return String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

export function displayStatus(value) {
  if (!value) return '—'
  return String(value)
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}
