import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'timeUntilLastEdit',
})
export class TimeUntilLastEditPipe implements PipeTransform {
  transform(value: string, ..._args: unknown[]): string {
    const now = new Date().getTime();
    const past = new Date(value).getTime();

    const diffMs = Math.abs(now - past);

    const minute = 60 * 1000;
    const hour = 60 * minute;
    const day = 24 * hour;
    const month = 30 * day;
    const year = 365 * day;

    const years = Math.floor(diffMs / year);
    const months = Math.floor((diffMs % year) / month);
    const days = Math.floor(((diffMs % year) % month) / day);
    const hours = Math.floor((diffMs % day) / hour);
    const minutes = Math.floor((diffMs % hour) / minute);

    const parts: string[] = [];

    if (years) parts.push(`${years} year${years > 1 ? 's' : ''}`);
    if (months) parts.push(`${months} month${months > 1 ? 's' : ''}`);
    if (days) parts.push(`${days} day${days > 1 ? 's' : ''}`);
    if (hours && parts.length < 2) parts.push(`${hours}h`);
    if (minutes && parts.length < 2) parts.push(`${minutes}m`);

    return parts.slice(0, 2).join(', ');
  }
}
