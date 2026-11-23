import { warsawDate, formatWarsawDateTime } from './habitica-date';
import { calendarDay, focusWeekStart, focusDuration, validFocusDate } from './focus-statistics';
import { TimeUntilLastEditPipe } from '../pipes/time-until-last-edit.pipe';

describe('Calendar and duration presentation', () => {
  beforeEach(() => {
    jasmine.clock().install();
    jasmine.clock().mockDate(new Date('2026-11-22T23:30:00Z'));
  });
  afterEach(() => jasmine.clock().uninstall());

  it('uses Warsaw calendar boundaries and rejects invalid dates', () => {
    expect(warsawDate()).toBe('2026-11-23');
    expect(warsawDate('2026-10-24T22:30:00Z')).toBe('2026-10-25');
    expect(warsawDate(new Date('2026-10-25T23:30:00Z'))).toBe('2026-10-26');
    expect(warsawDate('bad')).toBeNull();
    expect(formatWarsawDateTime(null)).toBeNull();
    expect(formatWarsawDateTime(undefined)).toBeNull();
    expect(formatWarsawDateTime('bad')).toBeNull();
    expect(formatWarsawDateTime('2026-11-22T23:30:00Z')).toContain('00:30');
    expect(calendarDay('2028-02-28', 1)).toBe('2028-02-29');
    expect(calendarDay('2026-01-01', -1)).toBe('2025-12-31');
    expect(focusWeekStart()).toBe('2026-11-23');
    expect(focusWeekStart('2026-11-22')).toBe('2026-11-16');
    for (const date of [null, '', 'bad', '2026-02-30', '1899-12-31', '9999-01-01'])
      expect(validFocusDate(date)).toBeFalse();
    for (const date of ['1900-01-01', '9998-12-31', '2028-02-29'])
      expect(validFocusDate(date)).toBeTrue();
  });

  it('formats seconds, partial seconds, full hours and mixed durations', () => {
    for (const [seconds, formatted] of [
      [0, '0 min'],
      [0.1, '< 1 s'],
      [1, '1 s'],
      [59.9, '59 s'],
      [60, '1 min'],
      [3600, '1 godz.'],
      [3660, '1 godz. 1 min'],
    ] as const) {
      expect(focusDuration(seconds)).toBe(formatted);
    }
  });

  it('limits relative edits to two units and handles singular, plural, recent and future edits', () => {
    const pipe = new TimeUntilLastEditPipe();
    const now = Date.now();
    const minute = 60000,
      day = 24 * 60 * minute;
    const examples: [number, string][] = [
      [0, ''],
      [2 * minute, '2m'],
      [60 * minute, '1h'],
      [61 * minute, '1h, 1m'],
      [day, '1 day'],
      [2 * day, '2 days'],
      [30 * day, '1 month'],
      [60 * day, '2 months'],
      [365 * day, '1 year'],
      [730 * day, '2 years'],
      [396 * day, '1 year, 1 month'],
      [32 * day + 61 * minute, '1 month, 2 days'],
    ];
    for (const [offset, text] of examples) {
      expect(pipe.transform(new Date(now - offset).toISOString())).toBe(text);
      expect(pipe.transform(new Date(now + offset).toISOString())).toBe(text);
    }
  });
});
