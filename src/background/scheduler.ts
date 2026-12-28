import { getNextScheduleBoundary } from '../shared/schedule';
import type { Settings } from '../shared/types';

export const SCHEDULE_ALARM_NAME = 'sp-noctra-schedule-boundary';

/**
 * Synchronizes the single exact chrome.alarms wakeup for Schedule mode boundaries.
 * Handles overnight windows crossing midnight cleanly via `getNextScheduleBoundary`.
 */
export async function syncScheduleAlarm(settings: Settings): Promise<void> {
  try {
    await chrome.alarms.clear(SCHEDULE_ALARM_NAME);
    if (settings.globalMode !== 'schedule') return;

    const nextMs = getNextScheduleBoundary(settings.schedule);
    if (nextMs === null) return;

    await chrome.alarms.create(SCHEDULE_ALARM_NAME, { when: nextMs });
  } catch {
    // Ignore alarms API errors in unsupported contexts.
  }
}

export function isScheduleAlarm(alarm: chrome.alarms.Alarm): boolean {
  return alarm.name === SCHEDULE_ALARM_NAME;
}
