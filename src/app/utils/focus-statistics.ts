import { warsawDate } from './habitica-date';

export function calendarDay(day: string, offset: number) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}
export function focusWeekStart(day = warsawDate()!) {
  return calendarDay(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));
}
export function validFocusDate(day: string | null): day is string {
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(`${day}T00:00:00Z`);
  return (
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === day &&
    day >= '1900-01-01' &&
    day <= '9998-12-31'
  );
}
export function focusDuration(value: number) {
  if (!value) return '0 min';
  const seconds = Math.floor(value);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (seconds < 60) return value > 0 && seconds === 0 ? '< 1 s' : `${seconds} s`;
  return [hours ? `${hours} godz.` : '', minutes ? `${minutes} min` : ''].filter(Boolean).join(' ');
}
