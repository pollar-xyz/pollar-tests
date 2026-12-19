import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { Given, Then, When } from '@cucumber/cucumber';
import { config } from '../config/env.js';
import { rampReplay, type ReplayReport } from '../clients/replay.js';
import type { E2EWorld } from '../support/world.js';

// One replay answers every scenario of the feature: it runs once per test run.
let replay: Promise<ReplayReport> | undefined;

async function runReplay(): Promise<ReplayReport> {
  const report = await rampReplay(config.sdkUrl, config.rampReplayToken!);
  // The workflow turns this file into the run page's table of replays.
  mkdirSync('reports', { recursive: true });
  writeFileSync('reports/ramp-replay.json', JSON.stringify({ env: config.env, ...report }, null, 2));
  return report;
}

Given('the ramp replay token is configured', function (this: E2EWorld) {
  if (!config.rampReplayToken) {
    this.log('skipped: set E2E_RAMP_REPLAY_TOKEN to run the ramp replay');
    return 'skipped';
  }
});

When('the SDK API replays the recorded provider answers', async function (this: E2EWorld) {
  this.replay = await (replay ??= runReplay());
});

Then(
  'the replay {string} passes as a {word} with {word}',
  function (this: E2EWorld, id: string, direction: string, provider: string) {
    const scenario = this.replay?.scenarios.find((s) => s.id === id);
    assert.ok(scenario, `the replay has no scenario ${id}`);
    this.log(`provider: ${scenario.provider} | direction: ${scenario.direction}`);
    this.log(`expected: ${scenario.expected}`);
    this.log(`outcome: ${scenario.outcome}`);
    this.log(
      `recorded from: ${scenario.sourceOrderId ? `order ${scenario.sourceOrderId}` : 'a catalog read'}` +
        `${scenario.providerOrderRef ? ` (provider reference ${scenario.providerOrderRef})` : ''}, ${scenario.recordedAt}`,
    );
    this.log(`calls replayed: ${scenario.steps.map((s) => `${s.call} ${s.status}`).join(', ')}`);
    for (const check of scenario.checks)
      this.log(`${check.passed ? 'ok' : 'FAILED'}: ${check.name}${check.detail ? ` (${check.detail})` : ''}`);
    assert.equal(scenario.provider, provider);
    assert.equal(scenario.direction, direction);
    assert.ok(scenario.passed, `${id}: ${scenario.outcome}`);
  },
);
