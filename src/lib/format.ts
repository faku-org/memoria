const DATE_FMT = new Intl.DateTimeFormat('es-UY', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const DATE_TIME_FMT = new Intl.DateTimeFormat('es-UY', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

function toDate(iso: string): Date | null {
  if (!iso) return null
  const date = /^\d{4}-\d{2}-\d{2}$/.test(iso)
    ? new Date(`${iso}T00:00:00`)
    : new Date(iso)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDate(iso: string): string {
  const date = toDate(iso)
  if (!date) return iso
  return DATE_FMT.format(date).replace(/\./g, '')
}

export function formatDateTime(iso: string): string {
  const date = toDate(iso)
  if (!date) return iso
  return DATE_TIME_FMT.format(date).replace(/\./g, '')
}

export function formatCount(value: number): string {
  return new Intl.NumberFormat('es-UY').format(value)
}
