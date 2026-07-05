import { When, Then } from '@cucumber/cucumber';
import { CustomWorld } from './support';
import {
  searchLocations,
  searchLocationsWithoutName,
  getActivityRankings,
  getActivityRankingsWithoutLocationId,
} from './api';
import { getLocationData, getErrorData } from './dataAccess';
import {
  assertStatus,
  assertHasMessage,
  assertErrorBodyIsSimple,
  assertMinimumResults,
  assertResultsIncludePlace,
  assertFirstResultContainsQuery,
  assertLocationResultFields,
  assertRankingContract,
  assertSevenDays,
  assertActivityQuality,
  assertRankWhenKeyword,
  assertRankingsDifferAcrossDays,
  getFirstLocationId,
} from './checks';

async function parseJsonResponse(world: CustomWorld): Promise<void> {
  try {
    world.body = await world.response.json();
  } catch {
    world.body = null;
  }
}

When('I search for place {string}', async function (this: CustomWorld, key: string) {
  const { name } = getLocationData(key);
  this.response = await searchLocations(this.request, name);
  await parseJsonResponse(this);
});

When('I search with invalid input {string}', async function (this: CustomWorld, key: string) {
  const data = getErrorData(key);
  this.response = data.name
    ? await searchLocations(this.request, data.name)
    : await searchLocationsWithoutName(this.request);
  await parseJsonResponse(this);
});

When('I request rankings for {string}', async function (this: CustomWorld, key: string) {
  const data = getLocationData(key);
  if (data.locationId === undefined) {
    throw new Error(`Test data "${key}" has no locationId`);
  }
  this.requestedLocationId = data.locationId;
  this.response = await getActivityRankings(this.request, data.locationId);
  await parseJsonResponse(this);
});

When('I request rankings with invalid input {string}', async function (this: CustomWorld, key: string) {
  const data = getErrorData(key);
  if (data.locationId !== undefined) {
    if (typeof data.locationId === 'number') {
      this.requestedLocationId = data.locationId;
    }
    this.response = await getActivityRankings(this.request, data.locationId);
  } else {
    this.response = await getActivityRankingsWithoutLocationId(this.request);
  }
  await parseJsonResponse(this);
});

When('I request rankings for the first search result', async function (this: CustomWorld) {
  const locationId = getFirstLocationId(this.body);
  this.requestedLocationId = locationId;
  this.response = await getActivityRankings(this.request, locationId);
  await parseJsonResponse(this);
});

Then('the response status should be {int}', function (this: CustomWorld, expected: number) {
  assertStatus(this.response, expected);
});

Then('the response status should match expected error for {string}', function (this: CustomWorld, key: string) {
  assertStatus(this.response, getErrorData(key).status);
});

Then('the response should have a message', function (this: CustomWorld) {
  assertHasMessage(this.body);
});

Then('the response should have enough results for {string}', function (this: CustomWorld, key: string) {
  const data = getLocationData(key);
  if (data.minResults === undefined) {
    throw new Error(`Test data "${key}" has no minResults`);
  }
  assertMinimumResults(this.body, data.minResults);
});

Then('the results should include the place for {string}', function (this: CustomWorld, key: string) {
  const data = getLocationData(key);
  if (!data.expectedName) {
    throw new Error(`Test data "${key}" has no expectedName`);
  }
  assertResultsIncludePlace(this.body, data.expectedName);
});

Then('the first result should match the search for {string}', function (this: CustomWorld, key: string) {
  assertFirstResultContainsQuery(this.body, getLocationData(key).name);
});

Then('each result should have the required location fields', function (this: CustomWorld) {
  assertLocationResultFields(this.body);
});

Then('the ranking response should match the contract', function (this: CustomWorld) {
  if (this.requestedLocationId === undefined) {
    throw new Error('No locationId was recorded for this scenario');
  }
  assertRankingContract(this.body, this.requestedLocationId);
});

Then('the response should contain 7 days of activities', function (this: CustomWorld) {
  assertSevenDays(this.body);
});

Then('each activity should have valid suitability and reasoning', function (this: CustomWorld) {
  assertActivityQuality(this.body);
});

Then('the error response should only contain a message field', function (this: CustomWorld) {
  assertErrorBodyIsSimple(this.body);
});

Then('skiing should rank well on snowy days', function (this: CustomWorld) {
  assertRankWhenKeyword(this.body, 'skiing', 'high');
});

Then('skiing should rank poorly on warm days', function (this: CustomWorld) {
  assertRankWhenKeyword(this.body, 'skiing', 'low');
});

Then('surfing should rank well on windy days', function (this: CustomWorld) {
  assertRankWhenKeyword(this.body, 'surfing', 'high');
});

Then('outdoor sightseeing should rank well on clear days', function (this: CustomWorld) {
  assertRankWhenKeyword(this.body, 'outdoor', 'high');
});

Then('indoor sightseeing should rank well on rainy days', function (this: CustomWorld) {
  assertRankWhenKeyword(this.body, 'indoor', 'high');
});

Then('rankings should differ across at least two days', function (this: CustomWorld) {
  assertRankingsDifferAcrossDays(this.body);
});
