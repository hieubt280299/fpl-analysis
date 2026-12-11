import { describe, expect, it } from 'vitest';
import { trimBootstrap } from './_bootstrap.js';
import { handleFplRequest } from './fpl.js';

const raw = {
  chips: [{ id: 1, name: 'wildcard' }],
  element_types: [{ id: 1 }],
  game_settings: { league_join_private_max: 30 },
  total_players: 12_000_000,
  events: [
    {
      id: 15,
      name: 'Gameweek 15',
      deadline_time: '2026-12-05T13:30:00Z',
      finished: false,
      data_checked: false,
      is_current: true,
      is_next: false,
      is_previous: false,
      average_entry_score: 0,
      highest_score: null,
      chip_plays: [{ chip_name: 'bboost', num_played: 1 }],
      top_element_info: { id: 1, points: 20 },
    },
  ],
  teams: [
    { id: 1, code: 3, name: 'Arsenal', short_name: 'ARS', position: 1, strength: 5, pulse_id: 1 },
  ],
  elements: [
    {
      id: 5,
      web_name: 'Saka',
      team: 1,
      element_type: 3,
      form: '7.2',
      now_cost: 102,
      status: 'd',
      chance_of_playing_next_round: 75,
      news: 'Knock - 75% chance of playing',
      photo: '223340.jpg',
      ict_index: '120.1',
      selected_by_percent: '40.1',
    },
  ],
};

describe('trimBootstrap', () => {
  const trimmed = JSON.parse(trimBootstrap(JSON.stringify(raw)) ?? 'null');

  it('keeps only events, teams and elements', () => {
    expect(Object.keys(trimmed)).toEqual(['events', 'teams', 'elements']);
  });

  it('keeps every field the app reads', () => {
    expect(trimmed.events[0]).toEqual({
      id: 15,
      name: 'Gameweek 15',
      deadline_time: '2026-12-05T13:30:00Z',
      finished: false,
      data_checked: false,
      is_current: true,
      is_next: false,
      is_previous: false,
      average_entry_score: 0,
      highest_score: null,
    });
    expect(trimmed.teams[0]).toEqual({
      id: 1,
      code: 3,
      name: 'Arsenal',
      short_name: 'ARS',
      position: 1,
    });
    expect(trimmed.elements[0]).toEqual({
      id: 5,
      web_name: 'Saka',
      team: 1,
      element_type: 3,
      form: '7.2',
      now_cost: 102,
      status: 'd',
      chance_of_playing_next_round: 75,
    });
  });

  it('gives up on anything that is not a bootstrap payload', () => {
    expect(trimBootstrap('The game is being updated.')).toBeNull();
    expect(trimBootstrap('{"events":[]}')).toBeNull();
    expect(trimBootstrap('[]')).toBeNull();
  });
});

describe('handleFplRequest with bootstrap-static', () => {
  const request = () => new Request('https://app.example/api/fpl?path=bootstrap-static/');

  it('serves the trimmed payload', async () => {
    const fetchImpl = async () => new Response(JSON.stringify(raw), { status: 200 });
    const response = await handleFplRequest(request(), fetchImpl);
    const body = await response.text();
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/json');
    expect(response.headers.get('cache-control')).toContain('s-maxage=300');
    expect(body.length).toBeLessThan(JSON.stringify(raw).length);
    expect(JSON.parse(body).elements[0]).not.toHaveProperty('news');
  });

  it('passes an unexpected body through untouched', async () => {
    const fetchImpl = async () => new Response('<html>updating</html>', { status: 200 });
    const response = await handleFplRequest(request(), fetchImpl);
    expect(await response.text()).toBe('<html>updating</html>');
  });

  it('never rewrites errors', async () => {
    const fetchImpl = async () => new Response('{"detail":"down"}', { status: 503 });
    const response = await handleFplRequest(request(), fetchImpl);
    expect(response.status).toBe(503);
    expect(await response.text()).toBe('{"detail":"down"}');
  });
});
