import assert from 'node:assert/strict';
import { Then, When } from '@cucumber/cucumber';
import type { E2EWorld } from '../support/world.js';

type Direction = 'ONRAMP' | 'OFFRAMP';

// The SDK lists routes per direction; a country is offered when either direction reaches it.
When('the user lists the ramp countries', async function (this: E2EWorld) {
  const sdk = this.requireSdk();
  for (const direction of ['ONRAMP', 'OFFRAMP'] as const)
    this.routes[direction] = (await sdk.getRampRoutes(direction)).routes;
  const seen = new Map<string, string>();
  for (const { fiat } of [...this.routes.ONRAMP, ...this.routes.OFFRAMP]) seen.set(fiat.country, fiat.currency);
  this.countries = [...seen].map(([code, currency]) => ({ code, currency }));
  this.log(`countries: ${this.countries.map((c) => `${c.code}/${c.currency}`).join(', ') || 'none'}`);
});

Then('{string} is among the ramp countries', function (this: E2EWorld, code: string) {
  assert.ok(
    this.countries.some((c) => c.code === code),
    `${code} is not offered (countries: ${this.countries.map((c) => c.code).join(', ') || 'none'})`,
  );
});
