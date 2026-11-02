export interface ProgressEntry {
  id: string;
  workDate: string;
  description: string;
  durationMinutes: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProgressInput {
  workDate: string;
  description: string;
  durationMinutes: number | null;
}

export interface ProgressPage {
  task: { id: string; name: string; completed: boolean };
  entries: ProgressEntry[];
  nextCursor: string | null;
}

export function groupProgress(entries: ProgressEntry[]) {
  const days = new Map<string, ProgressEntry[]>();
  for (const entry of entries) {
    const day = days.get(entry.workDate) ?? [];
    day.push(entry);
    days.set(entry.workDate, day);
  }
  return [...days]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, items]) => ({ date, entries: items }));
}

export function progressDateLabel(value: string): string {
  const [year, month, day] = value.split('-');
  return `${day}.${month}.${year}`;
}

export function progressDurationLabel(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours ? `${hours} godz.${rest ? ` ${rest} min` : ''}` : `${rest} min`;
}
