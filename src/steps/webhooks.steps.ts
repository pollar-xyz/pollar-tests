import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { Given, Then, When } from '@cucumber/cucumber';
import { config } from '../config/env.js';
import { nowSeconds, postEvent, randomSecret, sign } from '../clients/webhook.js';
import type { E2EWorld } from '../support/world.js';

// A probe names no order, so the receiver stores it without showing it to any user.
function probe(timestamp = nowSeconds()) {
  const id = `e2e-${config.runId}-${randomUUID()}`;
  const body = JSON.stringify({
    schemaVersion: 1,
    eventId: id,
    type: 'e2e.probe',
    occurredAt: new Date().toISOString(),
    data: {},
  });
  return { id, timestamp, body };
}

Given('the webhook receiver is configured', function (this: E2EWorld) {
  if (!config.webhookUrl) {
    this.log('skipped: set E2E_WEBHOOK_URL to test the webhook receiver');
    return 'skipped';
  }
});

Given('the webhook receiver is configured with its secret', function (this: E2EWorld) {
  if (!config.webhookUrl || !config.webhookSecret) {
    this.log('skipped: set E2E_WEBHOOK_URL and E2E_WEBHOOK_SECRET to send correctly signed events');
    return 'skipped';
  }
});

When("an event signed with the receiver's secret is posted", async function (this: E2EWorld) {
  const event = probe();
  this.webhookEvent = { ...event, signature: sign(config.webhookSecret!, event.id, event.timestamp, event.body) };
  this.webhookAnswer = await postEvent(config.webhookUrl!, this.webhookEvent);
});

When('the same event is posted again', async function (this: E2EWorld) {
  if (!this.webhookEvent) throw new Error('no event: a previous step failed');
  this.webhookAnswer = await postEvent(config.webhookUrl!, this.webhookEvent);
});

When("an event signed with the receiver's secret is posted with a changed body", async function (this: E2EWorld) {
  const event = probe();
  const signature = sign(config.webhookSecret!, event.id, event.timestamp, event.body);
  const changed = event.body.replace('"data":{}', '"data":{"state":"completed"}');
  this.webhookAnswer = await postEvent(config.webhookUrl!, { ...event, body: changed, signature });
});

When('an event signed with another key is posted', async function (this: E2EWorld) {
  const event = probe();
  this.webhookAnswer = await postEvent(config.webhookUrl!, {
    ...event,
    signature: sign(randomSecret(), event.id, event.timestamp, event.body),
  });
});

When('an event signed {int} minutes ago is posted', async function (this: E2EWorld, minutes: number) {
  const event = probe(String(Math.floor(Date.now() / 1000) - minutes * 60));
  // The real secret when there is one, so only the timestamp can be the reason.
  const secret = config.webhookSecret ?? randomSecret();
  this.webhookAnswer = await postEvent(config.webhookUrl!, {
    ...event,
    signature: sign(secret, event.id, event.timestamp, event.body),
  });
});

Then('the receiver accepts it as a new event', function (this: E2EWorld) {
  const answer = this.webhookAnswer!;
  assert.equal(answer.status, 200, `answered ${answer.status} ${JSON.stringify(answer.json)}`);
  assert.equal(answer.json.duplicate, false);
  this.log(`${this.webhookEvent!.id}: accepted`);
});

Then('the receiver accepts it as a duplicate', function (this: E2EWorld) {
  const answer = this.webhookAnswer!;
  assert.equal(answer.status, 200, `answered ${answer.status} ${JSON.stringify(answer.json)}`);
  assert.equal(answer.json.duplicate, true, 'the replay was handled as a new event');
  this.log(`${this.webhookEvent!.id}: replay acknowledged, handled once`);
});

Then('the receiver refuses it with {int} for {string}', function (this: E2EWorld, status: number, reason: string) {
  const answer = this.webhookAnswer!;
  assert.equal(answer.status, status, `answered ${answer.status} ${JSON.stringify(answer.json)}`);
  assert.match(String(answer.json.reason ?? ''), new RegExp(reason), `reason: ${JSON.stringify(answer.json)}`);
  this.log(`refused ${answer.status}: ${answer.json.reason}`);
});

// Pollar's side of the contract: what it sent the receiver was answered 2xx.
Then("the app's deliveries to the receiver were delivered", async function (this: E2EWorld) {
  const deliveries = (await this.evidenceHub.listWebhookDeliveries(config.evidenceAppId!)).filter(
    (d) => d.destination_url === config.webhookUrl,
  );
  assert.ok(deliveries.length > 0, `no delivery to ${config.webhookUrl} yet`);
  const failed = deliveries.filter((d) => d.state === 'exhausted' || d.state === 'cancelled');
  assert.deepEqual(
    failed.map((d) => `${d.id} ${d.state}`),
    [],
    'deliveries that never reached the receiver',
  );
  const delivered = deliveries.filter((d) => d.state === 'delivered');
  assert.ok(delivered.length > 0, 'no delivery reached the receiver yet');
  this.log(`${delivered.length} of the last ${deliveries.length} deliveries delivered`);
});
