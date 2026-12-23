/** Week helpers for the meal planner. Weeks start on Monday. */

export const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export const DAY_FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;

export type DayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

function startOfDay(d: Date): Date {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function mondayOf(date: Date): Date {
  const d = startOfDay(date);
  const day = d.getDay(); // 0 = Sunday
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

export function toIsoDate(d: Date): string {
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Week key = ISO date of that week's Monday. */
export function weekKeyOf(date: Date): string {
  return toIsoDate(mondayOf(date));
}

export function currentWeekKey(): string {
  return weekKeyOf(new Date());
}

export function shiftWeek(key: string, deltaWeeks: number): string {
  const d = new Date(`${key}T00:00:00`);
  d.setDate(d.getDate() + deltaWeeks * 7);
  return weekKeyOf(d);
}

export function dayDate(weekKey: string, dayIndex: number): Date {
  const d = new Date(`${weekKey}T00:00:00`);
  d.setDate(d.getDate() + dayIndex);
  return d;
}

export function weekRangeLabel(key: string): string {
  const start = dayDate(key, 0);
  const end = dayDate(key, 6);
  const fmt = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return `${fmt(start)} - ${fmt(end)}`;
}

export function weekTitle(key: string): string {
  const current = currentWeekKey();
  if (key === current) return 'This week';
  if (key === shiftWeek(current, 1)) return 'Next week';
  if (key === shiftWeek(current, -1)) return 'Last week';
  return weekRangeLabel(key);
}
