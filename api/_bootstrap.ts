/**
 * Trims FPL's `bootstrap-static/` (~1.8 MB) to the fields the app reads (~10× smaller), so
 * phones download and parse far less. The field lists are checked against the client's raw types
 * at compile time: a field added to `FplEvent`, `FplTeam` or `FplElement` without being added
 * here fails the typecheck, so the trimmed payload can never miss what the app maps.
 */
import type { FplElement, FplEvent, FplTeam } from '../src/lib/fpl/types';

const EVENT_FIELDS = [
  'id',
  'name',
  'deadline_time',
  'finished',
  'data_checked',
  'is_current',
  'is_next',
  'is_previous',
  'average_entry_score',
  'highest_score',
] as const satisfies ReadonlyArray<keyof FplEvent>;

const TEAM_FIELDS = [
  'id',
  'code',
  'name',
  'short_name',
  'position',
] as const satisfies ReadonlyArray<keyof FplTeam>;

const ELEMENT_FIELDS = [
  'id',
  'web_name',
  'team',
  'element_type',
  'form',
  'now_cost',
  'status',
  'chance_of_playing_next_round',
] as const satisfies ReadonlyArray<keyof FplElement>;

/** Compile-time check: every field of the raw type is in its list. */
type Covers<T, List extends ReadonlyArray<keyof T>> = [Exclude<keyof T, List[number]>] extends [
  never,
]
  ? true
  : false;
const coversAll: [
  Covers<FplEvent, typeof EVENT_FIELDS>,
  Covers<FplTeam, typeof TEAM_FIELDS>,
  Covers<FplElement, typeof ELEMENT_FIELDS>,
] = [true, true, true];
void coversAll;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function pick(value: unknown, fields: readonly string[]): unknown {
  if (!isRecord(value)) return value;
  const result: Record<string, unknown> = {};
  for (const field of fields) if (field in value) result[field] = value[field];
  return result;
}

function pickAll(list: unknown, fields: readonly string[]): unknown[] {
  return Array.isArray(list) ? list.map((item) => pick(item, fields)) : [];
}

/**
 * The trimmed bootstrap as JSON text, or null when the body is not the expected shape (then the
 * proxy passes FPL's response through untouched).
 */
export function trimBootstrap(body: string): string | null {
  let data: unknown;
  try {
    data = JSON.parse(body);
  } catch {
    return null;
  }
  if (
    !isRecord(data) ||
    !Array.isArray(data.events) ||
    !Array.isArray(data.teams) ||
    !Array.isArray(data.elements)
  ) {
    return null;
  }
  return JSON.stringify({
    events: pickAll(data.events, EVENT_FIELDS),
    teams: pickAll(data.teams, TEAM_FIELDS),
    elements: pickAll(data.elements, ELEMENT_FIELDS),
  });
}
