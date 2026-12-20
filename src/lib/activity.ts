import type { ActivityEntry } from './types'

export interface ActivityGroup {
  date: string
  entries: ActivityEntry[]
}

/** Groups entries by date, preserving the scanner's newest-first order. */
export function groupActivity(entries: ActivityEntry[]): ActivityGroup[] {
  const groups: ActivityGroup[] = []
  const byDate = new Map<string, ActivityGroup>()
  for (const entry of entries) {
    const existing = byDate.get(entry.date)
    if (existing) {
      existing.entries.push(entry)
      continue
    }
    const group: ActivityGroup = { date: entry.date, entries: [entry] }
    byDate.set(entry.date, group)
    groups.push(group)
  }
  return groups
}
