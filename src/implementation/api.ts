import { APIRequestContext } from 'playwright';
import { endpoints } from '../config';

export async function searchLocations(request: APIRequestContext, name: string) {
  return request.get(endpoints.search, {
    params: { name },
    // Per-request headers (optional — global headers go in support.ts extraHTTPHeaders):
    // headers: { Authorization: `Bearer ${process.env.API_TOKEN}`, 'X-Request-Id': 'test-1' },
    // For POST/PUT with a JSON body, use request.post() instead:
    // return request.post(endpoints.search, { headers: { 'Content-Type': 'application/json' }, data: { name } });
  });
}

export async function searchLocationsWithoutName(request: APIRequestContext) {
  // blankSearch negative case
  return request.get(endpoints.search);
}

export async function getActivityRankings(request: APIRequestContext, locationId: number | string) {
  return request.get(endpoints.rank, { params: { locationId: String(locationId) } });
}

export async function getActivityRankingsWithoutLocationId(request: APIRequestContext) {
  // rankings called without picking a location first
  return request.get(endpoints.rank);
}
