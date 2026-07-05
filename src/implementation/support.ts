import { World, setWorldConstructor, Before, After } from '@cucumber/cucumber';
import { request, APIRequestContext, APIResponse } from 'playwright';
import { config } from '../config';

export class CustomWorld extends World {
  request!: APIRequestContext;
  response!: APIResponse;
  body: unknown;
  requestedLocationId?: number; // set on rank steps so we can assert location.id matches
}

setWorldConstructor(CustomWorld);

Before(async function (this: CustomWorld) {
  // HTTP only — no browser launch needed for API tests
  this.request = await request.newContext({
    baseURL: config.baseUrl,
    extraHTTPHeaders: { Accept: 'application/json' },
  });
});

After(async function (this: CustomWorld) {
  await this.request.dispose();
});
