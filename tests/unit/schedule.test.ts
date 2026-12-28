import { describe, expect, it } from 'vitest';
import {
  crossesMidnight,
  formatScheduleSummary,
  getNextScheduleBoundary,
  isScheduleActive,
  isValidTimeString,
} from '../../src/shared/schedule';

function atTime(hours: number, minutes: number): Date {
  return new Date(2026, 11, 28, hours, minutes, 0, 0);
}

describe('schedule window logic', () => {
  it('validates 24-hour HH:MM strings', () => {
    expect(isValidTimeString('00:00')).toBe(true);
    expect(isValidTimeString('19:30')).toBe(true);
    expect(isValidTimeString('23:59')).toBe(true);
    expect(isValidTimeString('24:00')).toBe(false);
    expect(isValidTimeString('7:00')).toBe(false);
    expect(isValidTimeString('12:60')).toBe(false);
  });

  it('evaluates overnight schedules crossing midnight accurately', () => {
    const overnight = { start: '19:00', end: '07:00' };
    expect(crossesMidnight(overnight)).toBe(true);
    expect(isScheduleActive(overnight, atTime(18, 59))).toBe(false);
    expect(isScheduleActive(overnight, atTime(19, 0))).toBe(true);
    expect(isScheduleActive(overnight, atTime(23, 45))).toBe(true);
    expect(isScheduleActive(overnight, atTime(0, 0))).toBe(true);
    expect(isScheduleActive(overnight, atTime(6, 59))).toBe(true);
    expect(isScheduleActive(overnight, atTime(7, 0))).toBe(false);
    expect(isScheduleActive(overnight, atTime(12, 0))).toBe(false);
    expect(formatScheduleSummary(overnight)).toBe('19:00–07:00 (overnight)');
  });

  it('evaluates same-day windows accurately', () => {
    const daytime = { start: '09:00', end: '17:00' };
    expect(crossesMidnight(daytime)).toBe(false);
    expect(isScheduleActive(daytime, atTime(8, 59))).toBe(false);
    expect(isScheduleActive(daytime, atTime(9, 0))).toBe(true);
    expect(isScheduleActive(daytime, atTime(16, 59))).toBe(true);
    expect(isScheduleActive(daytime, atTime(17, 0))).toBe(false);
  });

  it('treats zero-length windows as inactive', () => {
    expect(isScheduleActive({ start: '20:00', end: '20:00' }, atTime(20, 0))).toBe(false);
    expect(getNextScheduleBoundary({ start: '20:00', end: '20:00' }, atTime(20, 0))).toBeNull();
  });

  it('computes the exact next start/end boundary timestamp', () => {
    const overnight = { start: '19:00', end: '07:00' };
    const beforeStart = getNextScheduleBoundary(overnight, atTime(14, 0));
    expect(beforeStart).toBe(atTime(19, 0).getTime());

    const lateNight = getNextScheduleBoundary(overnight, atTime(22, 0));
    expect(lateNight).toBe(new Date(2026, 11, 29, 7, 0, 0, 0).getTime());
  });
});
