// Quiet hours, said in one sentence.
//
// Written once and read by the Review step and the campaign's own read-back,
// so the two cannot describe the same window differently — the mistake the
// send-timing line made for months.
import type { DripQuietHours } from './graphTypes';
import { dcFormatTimeOfDay } from './sendTiming';

// quibbler's own `quiet-hours.default.*` properties, stated here rather than
// set here: nothing in the product writes the window today, so this is what
// every campaign gets.
export const DC_QUIET_WINDOW = { start: '21:00', end: '09:00', timezone: 'Asia/Kolkata' } as const;

// Queue, matching what event-based nudges default to for a promotional
// message: a reminder that arrives in the morning is still worth having.
export const DC_DEFAULT_QUIET_HOURS: DripQuietHours = { handling: 'defer' };

export function dcQuietWindowSentence(): string {
  return `No messages between ${dcFormatTimeOfDay(DC_QUIET_WINDOW.start)} and ${dcFormatTimeOfDay(DC_QUIET_WINDOW.end)}.`;
}

export function dcQuietHoursSentence(q: DripQuietHours | undefined): string {
  // A campaign saved before this existed, or with nothing set, queues —
  // the default, not an opt-out. Quiet hours always apply.
  const what =
    q?.handling === 'drop' ? 'is not sent at all' : 'is queued and goes out when quiet hours end';
  return `${dcQuietWindowSentence()} A message due in that window ${what}.`;
}
