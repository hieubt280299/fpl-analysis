import { describe, expect, it } from 'vitest';
import { formatCountdown, ordinal } from './format';

const MIN = 60_000;
const HOUR = 60 * MIN;

describe('formatCountdown', () => {
  it('shortens the time left to the deadline', () => {
    expect(formatCountdown(3 * 24 * HOUR + 4 * HOUR + 30 * MIN)).toBe('3 days 4h');
    expect(formatCountdown(47 * HOUR + 59 * MIN)).toBe('47h 59m');
    expect(formatCountdown(5 * HOUR + 20 * MIN + 30_000)).toBe('5h 20m');
    expect(formatCountdown(60 * MIN)).toBe('1h 0m');
    expect(formatCountdown(42 * MIN + 59_000)).toBe('42 min');
    expect(formatCountdown(30_000)).toBe('under 1 min');
  });

  it('is null once the deadline has passed', () => {
    expect(formatCountdown(0)).toBeNull();
    expect(formatCountdown(-5 * MIN)).toBeNull();
    expect(formatCountdown(Number.NaN)).toBeNull();
  });
});

describe('ordinal', () => {
  it('adds English suffixes', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101, 111].map(ordinal)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '11th',
      '12th',
      '13th',
      '21st',
      '22nd',
      '23rd',
      '101st',
      '111th',
    ]);
  });
});
