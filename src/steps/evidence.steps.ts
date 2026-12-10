import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { config } from '../config/env.js';
import { mainnetTransaction } from '../clients/horizon.js';
import type { E2EWorld } from '../support/world.js';

// A Stellar hash is 64 hex characters; a Polygon one starts with 0x and a Solana one is base58.
const STELLAR_HASH = /^[0-9a-f]{64}$/;

Given('the evidence app is configured', function (this: E2EWorld) {
  if (!config.evidenceAppId) {
    this.log('skipped: set E2E_EVIDENCE_APP_ID to read the settled mainnet orders');
    return 'skipped';
  }
});

When('the dashboard API returns the ramp order {string}', async function (this: E2EWorld, orderId: string) {
  this.order = await this.evidenceHub.getRampOrder(config.evidenceAppId!, orderId);
  this.log(`order ${orderId}: ${this.order.direction} ${this.order.state}, ${this.order.legs.length} legs`);
});

Then('the order is a completed {word}', function (this: E2EWorld, direction: string) {
  const order = this.requireOrder();
  assert.equal(order.direction, direction);
  assert.equal(order.state, 'completed');
});

Then('every leg of the order is completed', function (this: E2EWorld) {
  const open = this.requireOrder().legs.filter((leg) => leg.status !== 'COMPLETED');
  assert.deepEqual(
    open.map((leg) => `${leg.index} ${leg.kind} ${leg.status}`),
    [],
    'legs not completed',
  );
});

Then("every provider leg carries the partner's reference", function (this: E2EWorld) {
  const legs = this.requireOrder().legs.filter((leg) => leg.kind.startsWith('PROVIDER_'));
  assert.ok(legs.length > 0, 'the order has no provider leg');
  for (const leg of legs) {
    assert.ok(leg.externalReference, `leg ${leg.index} (${leg.kind}) has no partner reference`);
    this.log(`leg ${leg.index} ${leg.kind}: partner reference ${leg.externalReference}`);
  }
});

Then('every Stellar transaction of the order succeeded on Stellar mainnet', async function (this: E2EWorld) {
  const hashes = new Set<string>();
  for (const leg of this.requireOrder().legs) {
    for (const hash of [leg.onchainTxHash, ...leg.steps.map((step) => step.hash)])
      if (hash && STELLAR_HASH.test(hash)) hashes.add(hash);
  }
  assert.ok(hashes.size > 0, 'the order has no Stellar transaction');
  for (const hash of hashes) {
    const tx = await mainnetTransaction(hash);
    assert.ok(tx, `${hash} is not on Stellar mainnet`);
    assert.equal(tx.successful, true, `${hash} failed on Stellar mainnet`);
    this.log(`stellar ${hash}: successful in ledger ${tx.ledger}`);
  }
});
