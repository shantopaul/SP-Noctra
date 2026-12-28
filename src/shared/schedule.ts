import type { ScheduleWindow } from './types';

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isValidTimeString(value: unknown): value is string {
  return typeof value === 'string' && TIME_PATTERN.test(value);
}

export function parseTimeToMinutes(time: string): number | null {
  const match = TIME_PATTERN.exec(time);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours * 60 + minutes;
}

/**
 * Evaluates whether `now` falls inside the given schedule window.
 * Supports windows that cross midnight (e.g. 19:00 -> 07:00).
 * If start === end, treats the window as inactive (0-length window) rather than always-on.
 */
export function isScheduleActive(window: ScheduleWindow, now: Date = new Date()): boolean {
  const startMin = parseTimeToMinutes(window.start);
  const endMin = parseTimeToMinutes(window.end);
  if (startMin === null || endMin === null) return false;
  if (startMin === endMin) return false;

  const currentMin = now.getHours() * 60 + now.getMinutes();

  if (startMin < endMin) {
    // Same-day window, e.g. 09:00 -> 17:00
    return currentMin >= startMin && currentMin < endMin;
  }

  // Overnight window crossing midnight, e.g. 19:00 -> 07:00
  return currentMin >= startMin || currentMin < endMin;
}

export function crossesMidnight(window: ScheduleWindow): boolean {
  const startMin = parseTimeToMinutes(window.start);
  const endMin = parseTimeToMinutes(window.end);
  if (startMin === null || endMin === null) return false;
  return startMin > endMin;
}

/**
 * Computes the timestamp (ms since epoch) of the next schedule start or end boundary strictly after `now`.
 * Used by the background service worker to set a single exact chrome.alarms wakeup.
 */
export function getNextScheduleBoundary(
  window: ScheduleWindow,
  now: Date = new Date(),
): number | null {
  const startMin = parseTimeToMinutes(window.start);
  const endMin = parseTimeToMinutes(window.end);
  if (startMin === null || endMin === null || startMin === endMin) return null;

  const candidates: number[] = [];
  for (const minuteOfDay of [startMin, endMin]) {
    const candidate = new Date(now.getTime());
    candidate.setHours(Math.floor(minuteOfDay / 60), minuteOfDay % 60, 0, 0);
    if (candidate.getTime() <= now.getTime()) {
      candidate.setDate(candidate.getDate() + 1);
    }
    candidates.push(candidate.getTime());
  }

  return Math.min(...candidates);
}

export function formatScheduleSummary(window: ScheduleWindow): string {
  const suffix = crossesMidnight(window) ? ' (overnight)' : '';
  return `${window.start}–${window.end}${suffix}`;
}
