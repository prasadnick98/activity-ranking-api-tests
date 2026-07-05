import { APIResponse } from 'playwright';
import { activities, locationResultFields, weatherKeywords } from '../config';
import businessRules from '../dataRepository/business-rules.json';

interface LocationResult {
  id: number;
  name: string;
  country: string;
  latitude: number;
  longitude: number;
}

interface ActivityEntry {
  rank: number;
  name: string;
  suitability: number;
  reasoning: string;
}

interface DayEntry {
  date: string;
  activities: ActivityEntry[];
}

interface RankingResponse {
  location: { id: number; name: string; country: string };
  days: DayEntry[];
}

interface SearchResponse {
  results: LocationResult[];
}

function asSearch(body: unknown): SearchResponse {
  return body as SearchResponse;
}

function asRanking(body: unknown): RankingResponse {
  return body as RankingResponse;
}

// --- HTTP / errors ---

export function assertStatus(response: APIResponse, expected: number): void {
  const actual = response.status();
  if (actual !== expected) {
    throw new Error(`Expected status ${expected} but got ${actual}`);
  }
}

export function assertHasMessage(body: unknown): void {
  const record = body as Record<string, unknown>;
  if (typeof record.message !== 'string' || record.message.length === 0) {
    throw new Error('Expected response body to contain a non-empty "message" field');
  }
}

export function assertErrorBodyIsSimple(body: unknown): void {
  const record = body as Record<string, unknown>;
  const keys = Object.keys(record);
  if (keys.length !== 1 || keys[0] !== 'message') {
    throw new Error(`Expected error body with only "message", got keys: ${keys.join(', ')}`);
  }
  assertHasMessage(body);
}

// --- search ---

export function assertMinimumResults(body: unknown, minimum: number): void {
  const search = asSearch(body);
  if (!Array.isArray(search.results)) {
    throw new Error('Expected "results" array in response');
  }
  if (search.results.length < minimum) {
    throw new Error(`Expected at least ${minimum} results but got ${search.results.length}`);
  }
}

export function assertResultsIncludePlace(body: unknown, expectedName: string): void {
  const search = asSearch(body);
  const found = search.results?.some((r) => r.name.toLowerCase() === expectedName.toLowerCase());
  if (!found) {
    throw new Error(`Expected results to include a place named "${expectedName}"`);
  }
}

export function assertFirstResultContainsQuery(body: unknown, query: string): void {
  const first = asSearch(body).results?.[0];
  if (!first) {
    throw new Error('Expected at least one result');
  }
  if (!first.name.toLowerCase().includes(query.toLowerCase())) {
    throw new Error(`Expected first result "${first.name}" to contain "${query}"`);
  }
}

export function assertLocationResultFields(body: unknown): void {
  for (const result of asSearch(body).results) {
    for (const field of locationResultFields) {
      if (result[field] === undefined || result[field] === null) {
        throw new Error(`Expected result to have field "${field}"`);
      }
    }
  }
}

export function getFirstLocationId(body: unknown): number {
  const id = asSearch(body).results?.[0]?.id;
  if (id === undefined) {
    throw new Error('Expected at least one search result with an id');
  }
  return id;
}

// --- ranking: one call checks the main contract (shape + fields + dates) ---

export function assertRankingContract(body: unknown, locationId?: number): void {
  const ranking = asRanking(body);

  if (!ranking.location?.id || !ranking.location?.name || !ranking.location?.country) {
    throw new Error('Expected location object with id, name, and country');
  }
  if (locationId !== undefined && ranking.location.id !== locationId) {
    throw new Error(`Expected location.id ${locationId} but got ${ranking.location.id}`);
  }
  if (!ranking.days || ranking.days.length !== 7) {
    throw new Error(`Expected 7 days but got ${ranking.days?.length ?? 0}`);
  }

  const expectedNames = [...activities].sort();
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;

  for (const day of ranking.days) {
    if (!datePattern.test(day.date)) {
      throw new Error(`Expected ISO date YYYY-MM-DD but got "${day.date}"`);
    }
    if (!day.activities || day.activities.length !== 4) {
      throw new Error(`Expected 4 activities on ${day.date} but got ${day.activities?.length ?? 0}`);
    }

    const names = day.activities.map((a) => a.name).sort();
    if (JSON.stringify(names) !== JSON.stringify(expectedNames)) {
      throw new Error(`Expected activities [${expectedNames.join(', ')}] on ${day.date}`);
    }

    for (const activity of day.activities) {
      if (activity.rank === undefined || !activity.name || activity.suitability === undefined || !activity.reasoning) {
        throw new Error(`Missing required fields for activity on ${day.date}`);
      }
    }

    const byRank = [...day.activities].sort((a, b) => a.rank - b.rank);
    if (byRank.map((a) => a.rank).join() !== '1,2,3,4') {
      throw new Error(`Expected ranks 1-4 on ${day.date}`);
    }
    // rank 1 = highest suitability
    for (let i = 0; i < byRank.length - 1; i++) {
      if (byRank[i].suitability < byRank[i + 1].suitability) {
        throw new Error(`Suitability should drop as rank increases on ${day.date}`);
      }
    }
  }

  for (let i = 1; i < ranking.days.length; i++) {
    const prev = new Date(ranking.days[i - 1].date);
    const curr = new Date(ranking.days[i].date);
    const diffDays = (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24);
    if (diffDays !== 1) {
      throw new Error(`Expected consecutive dates on days ${i} and ${i + 1}`);
    }
  }
}

export function assertSevenDays(body: unknown): void {
  const count = asRanking(body).days?.length ?? 0;
  if (count !== 7) {
    throw new Error(`Expected 7 days but got ${count}`);
  }
}

// --- ranking: suitability + reasoning ---

export function assertActivityQuality(body: unknown): void {
  for (const day of asRanking(body).days) {
    for (const activity of day.activities) {
      if (!Number.isInteger(activity.suitability) || activity.suitability < 0 || activity.suitability > 100) {
        throw new Error(`Expected suitability 0-100 for ${activity.name} on ${day.date}`);
      }
      if (!activity.reasoning?.trim()) {
        throw new Error(`Expected non-empty reasoning for ${activity.name} on ${day.date}`);
      }
      const lower = activity.reasoning.toLowerCase();
      if (!weatherKeywords.some((kw) => lower.includes(kw))) {
        throw new Error(`Expected weather-related reasoning for ${activity.name} on ${day.date}`);
      }
    }
  }
}

// --- business rules (keywords in business-rules.json) ---

function reasoningMatches(reasoning: string, keywords: readonly string[]): boolean {
  const lower = reasoning.toLowerCase();
  return keywords.some((kw) => lower.includes(kw.toLowerCase()));
}

export function assertRankWhenKeyword(
  body: unknown,
  ruleKey: keyof typeof businessRules,
  expectation: 'high' | 'low'
): void {
  const rule = businessRules[ruleKey];
  const keywords =
    expectation === 'high'
      ? rule.highRankWhenReasoningContains
      : ruleKey === 'skiing'
        ? businessRules.skiing.lowRankWhenReasoningContains
        : [];
  const maxRank = 2;
  const minRank = 3;
  let matched = false;

  for (const day of asRanking(body).days) {
    const activity = day.activities.find((a) => a.name === rule.activityName);
    if (!activity || !reasoningMatches(activity.reasoning, keywords)) continue;

    matched = true;
    if (expectation === 'high' && activity.rank > maxRank) {
      throw new Error(`Expected ${rule.activityName} rank <= ${maxRank} on ${day.date}, got ${activity.rank}`);
    }
    if (expectation === 'low' && activity.rank < minRank) {
      throw new Error(`Expected ${rule.activityName} rank >= ${minRank} on ${day.date}, got ${activity.rank}`);
    }
  }

  if (!matched) {
    throw new Error(`No day where ${rule.activityName} reasoning matches [${keywords.join(', ')}]`);
  }
}

export function assertRankingsDifferAcrossDays(body: unknown): void {
  const topActivities = asRanking(body).days.map((day) => day.activities.find((a) => a.rank === 1)?.name);
  if (new Set(topActivities).size < 2) {
    throw new Error('Expected at least two days with different rank-1 activities');
  }
}
