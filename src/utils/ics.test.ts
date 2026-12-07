import { describe, expect, it } from 'vitest';
import { buildDeadlinesCalendar } from './ics';

const events = [
  { gameweek: 16, deadline: '2026-12-12T11:00:00Z' },
  { gameweek: 15, deadline: '2026-12-05T13:30:00Z' },
  { gameweek: 17, deadline: '2026-12-19T11:00:00Z' },
];
const now = Date.parse('2026-12-07T15:00:00Z');

describe('buildDeadlinesCalendar', () => {
  const ics = buildDeadlinesCalendar(events, { now, season: '2026/27' });
  const lines = ics.split('\r\n');

  it('is a calendar with CRLF line endings', () => {
    expect(lines[0]).toBe('BEGIN:VCALENDAR');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/\n/);
    expect(lines).toContain('X-WR-CALNAME:FPL deadlines 2026/27');
  });

  it('has only deadlines still to come, in order, in UTC', () => {
    expect(lines.filter((l) => l.startsWith('SUMMARY:'))).toEqual([
      'SUMMARY:FPL GW16 deadline',
      'SUMMARY:FPL GW17 deadline',
    ]);
    expect(lines).toContain('DTSTART:20261212T110000Z');
    expect(lines).toContain('DTEND:20261212T113000Z');
    expect(lines).toContain('DTSTAMP:20261207T150000Z');
  });

  it('uses stable ids per season and GW, and a reminder 2 hours before', () => {
    expect(lines).toContain('UID:fpl-2026-27-gw16@fpl-analysis');
    expect(lines.filter((l) => l === 'TRIGGER:-PT120M')).toHaveLength(2);
  });

  it('escapes commas in text', () => {
    expect(ics).toContain('DESCRIPTION:Make your transfers\\, pick your captain');
  });

  it('has no events after the last deadline', () => {
    const empty = buildDeadlinesCalendar(events, {
      now: Date.parse('2027-06-01'),
      season: '2026/27',
    });
    expect(empty).not.toContain('BEGIN:VEVENT');
  });
});
