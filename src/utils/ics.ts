/** A gameweek deadline to put in a calendar. */
export interface DeadlineEvent {
  gameweek: number;
  /** ISO-8601 UTC deadline. */
  deadline: string;
}

/** Minutes before the deadline the calendar reminds you. */
export const DEADLINE_REMINDER_MINUTES = 120;
const EVENT_MINUTES = 30;

/** 2026-12-12T11:00:00Z → 20261212T110000Z (UTC "basic" form). */
function icsTime(ms: number): string {
  return new Date(ms)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
}

/** RFC 5545 text escaping. */
function escapeText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

/**
 * An iCalendar file with one event per deadline still to come (after `now`), each with a reminder
 * two hours before. Times are UTC, so every calendar shows them in the phone's own time zone.
 * UIDs are stable per season and GW: importing the file again updates moved deadlines instead of
 * adding copies (in calendars that honour UIDs).
 */
export function buildDeadlinesCalendar(
  events: readonly DeadlineEvent[],
  options: { now: number; season: string },
): string {
  const seasonId = options.season.replace(/[^0-9a-z]/gi, '-');
  const upcoming = events
    .map((e) => ({ ...e, at: Date.parse(e.deadline) }))
    .filter((e) => Number.isFinite(e.at) && e.at > options.now)
    .sort((a, b) => a.at - b.at);

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//FPL Analysis//GW deadlines//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText(`FPL deadlines ${options.season}`)}`,
  ];
  for (const e of upcoming) {
    const title = `FPL GW${e.gameweek} deadline`;
    lines.push(
      'BEGIN:VEVENT',
      `UID:fpl-${seasonId}-gw${e.gameweek}@fpl-analysis`,
      `DTSTAMP:${icsTime(options.now)}`,
      `DTSTART:${icsTime(e.at)}`,
      `DTEND:${icsTime(e.at + EVENT_MINUTES * 60_000)}`,
      `SUMMARY:${escapeText(title)}`,
      `DESCRIPTION:${escapeText('Make your transfers, pick your captain and chips before this time.')}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(`${title} in 2 hours`)}`,
      `TRIGGER:-PT${DEADLINE_REMINDER_MINUTES}M`,
      'END:VALARM',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}
