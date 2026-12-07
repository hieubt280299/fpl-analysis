import { describe, expect, it } from 'vitest';
import {
  linePath,
  nearestIndex,
  niceStep,
  rankTicks,
  seriesColor,
  valueTicks,
  xLabelIndexes,
} from './scale';

describe('seriesColor', () => {
  it('gives up to 8 series their own slot', () => {
    expect(seriesColor(0, 4, false)).toBe('var(--series-1)');
    expect(seriesColor(7, 8, false)).toBe('var(--series-8)');
  });

  it('greys every line past 8 series except the highlighted one', () => {
    expect(seriesColor(8, 9, false)).toBeNull();
    expect(seriesColor(0, 12, false)).toBeNull();
    expect(seriesColor(10, 12, true)).toBe('var(--series-1)');
  });
});

describe('niceStep / valueTicks', () => {
  it('picks 1-2-5 steps', () => {
    expect(niceStep(100, 4)).toBe(50);
    expect(niceStep(37, 4)).toBe(10);
    expect(niceStep(8, 4)).toBe(2);
    expect(niceStep(0, 4)).toBe(1);
  });

  it('covers the values and always includes 0', () => {
    expect(valueTicks([-23.5, 41])).toEqual({
      min: -40,
      max: 60,
      ticks: [-40, -20, 0, 20, 40, 60],
    });
    expect(valueTicks([5, 12]).ticks[0]).toBe(0);
    expect(valueTicks([0, 0])).toEqual({ min: 0, max: 1, ticks: [0, 1] });
  });
});

describe('rankTicks', () => {
  it('shows every position for small leagues', () => {
    expect(rankTicks(4)).toEqual([1, 2, 3, 4]);
    expect(rankTicks(1)).toEqual([1]);
  });

  it('thins out big leagues, keeping first and last', () => {
    const ticks = rankTicks(15);
    expect(ticks[0]).toBe(1);
    expect(ticks[ticks.length - 1]).toBe(15);
    expect(ticks.length).toBeLessThanOrEqual(8);
  });
});

describe('xLabelIndexes', () => {
  it('labels every point when there is room', () => {
    expect(xLabelIndexes(4, 400)).toEqual([0, 1, 2, 3]);
  });

  it('thins labels on narrow charts and always ends with the last one', () => {
    const indexes = xLabelIndexes(38, 300);
    expect(indexes[0]).toBe(0);
    expect(indexes[indexes.length - 1]).toBe(37);
    expect(indexes.length).toBeLessThanOrEqual(8);
    for (let i = 1; i < indexes.length; i += 1) {
      expect((indexes[i] ?? 0) - (indexes[i - 1] ?? 0)).toBeGreaterThan(1);
    }
  });
});

describe('linePath', () => {
  it('draws through points and breaks at gaps', () => {
    expect(linePath([{ x: 0, y: 10 }, { x: 5, y: 2.25 }, null, { x: 15, y: 3 }])).toBe(
      'M0.0 10.0L5.0 2.3M15.0 3.0',
    );
    expect(linePath([])).toBe('');
  });
});

describe('nearestIndex', () => {
  it('snaps to the closest x position', () => {
    expect(nearestIndex(26, 20, 5)).toBe(1);
    expect(nearestIndex(31, 20, 5)).toBe(2);
    expect(nearestIndex(-10, 20, 5)).toBe(0);
    expect(nearestIndex(999, 20, 5)).toBe(4);
    expect(nearestIndex(10, 20, 1)).toBe(0);
  });
});
