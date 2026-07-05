# Activity Ranking API — BDD Tests

BDD test suite for the Activity Ranking API assignment. There's no API implementation here — just the spec and tests.

Uses Cucumber + TypeScript. Playwright is only there to make HTTP calls (no browser).

## Setup

```bash
npm install
npm test
npm test -- --tags @smoke
npm test -- --tags "@smoke and @contract"
API_BASE_URL=https://api.example npm test   # optional, if not on default host
```

Report: `reports/cucumber-report.html` (generated each run via `cucumber.js`). Default host in config is `http://localhost:3000`.

## Approach

I wrote down the API contract first, then built Gherkin scenarios against it in `src/features/`. Step definitions in `src/implementation/` call the API and assert on responses. Test inputs (city names, bad requests, expected status codes) sit in `src/dataRepository/` as JSON so the feature files stay readable.

Cucumber runs the scenarios. Playwright handles the HTTP client. I picked Cucumber over Playwright's BDD layer because the brief asks for Gherkin and this is API-only work.

Location IDs in the test data are real Open-Meteo geocoding IDs ([docs](https://open-meteo.com/en/docs/geocoding-api)).

## API contract

Base URL is whatever you set in `API_BASE_URL`. Paths below are relative to that host. Examples use `http://localhost:3000` only as a reference.

### Search locations

```
GET /v1/locations/search?name=manc
```

`name` is required, minimum 2 characters. Works with partial or full city/town names.

Returns `200` with a `results` array. Each result needs `id`, `name`, `country`, `latitude`, `longitude`.

```json
{
  "results": [
    {
      "id": 2643123,
      "name": "Manchester",
      "country": "United Kingdom",
      "latitude": 53.48,
      "longitude": -2.24
    }
  ]
}
```

`400` if the name is missing or too short. `404` if nothing matches. Errors look like `{ "message": "..." }`.

### Rank activities

```
GET /v1/activities/rank?locationId=2643123
```

Returns `200` with a `location` object (`id`, `name`, `country`) and a `days` array covering 7 consecutive days.

Each day has a `date` (`YYYY-MM-DD`) and exactly four activities: Skiing, Surfing, Outdoor Sightseeing, Indoor Sightseeing. Each activity needs `rank` (1–4), `name`, `suitability` (0–100), and `reasoning`. Rank 1 should be the highest suitability.

`400` for a missing or invalid `locationId`. `404` if the location doesn't exist. Same error shape as above.

The API under test is expected to call Open-Meteo for geocoding and forecasts ([geocoding](https://open-meteo.com/en/docs/geocoding-api), [forecast](https://open-meteo.com/en/docs)). These tests only hit the two endpoints listed here.

## Assumptions

- Cities and towns both go through the same `name` parameter.
- The happy path is search, grab a `locationId`, then request rankings.
- Error bodies are just `{ "message": "..." }`.
- Suitability is 0–100. Four activities per day, ranks 1–4.
- **Open-Meteo integration lives in the API, not in this test repo.**

## Omissions / trade-offs

- No stub server — tests fail until the API is up.
- Tests don't call Open-Meteo directly and don't mock it either.
- `@business` scenarios check for weather keywords in the `reasoning` text (e.g. "snow", "rain") rather than asserting against raw forecast data.
- No CI setup — just run locally.
