/**
 * Returns the ISO 8601 week ID for a given date, e.g. "2026-W11".
 * Weeks start on Monday per ISO standard.
 */
export function getWeekId(date: Date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  // ISO week: Thursday is the anchor day
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7))
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`
}

export function getTodayISODate(): string {
  return new Date().toISOString().slice(0, 10)
}

export function isNewWeek(storedWeekId: string): boolean {
  return storedWeekId !== getWeekId()
}

export function isNewDay(storedDate: string): boolean {
  return storedDate !== getTodayISODate()
}
