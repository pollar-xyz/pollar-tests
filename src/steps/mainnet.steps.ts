import assert from 'node:assert/strict';
import { Given, Then } from '@cucumber/cucumber';
import { config } from '../config/env.js';
import { loginWithNewWallet } from '../clients/sdk.js';
import type { E2EWorld } from '../support/world.js';

type Direction = 'ONRAMP' | 'OFFRAMP';

// Reasons a quote names when the route exists but this user must act first. A new wallet has
// no KYC, no recovery and no trustlines, and the app asks for KYC before it prices a route:
// the route is reachable, not priced.
const USER_MUST_ACT = new Set([
  'SIGNING_MODE_NOT_ALLOWED',
  'PROVIDER_VERIFICATION_REQUIRED',
  'WALLET_RECOVERY_REQUIRED',
  'WALLET_TRUSTLINE_MISSING',
]);

// Routes tried per direction: enough to get past one that is down, few enough to stay under
// the per-user quote rate limit.
const MAX_ROUTES = 3;

// One login for every country: wallet sign-in allows 10 requests a minute per IP (two per
// login), and the testnet scenarios of the same run log in too.
let mainnetLogin: ReturnType<typeof loginWithNewWallet> | undefined;

// An existing mainnet app: new apps start on testnet, and mainnet needs Pollar's approval.
// The wallet is new on every run and never funded: it only logs in and quotes.
Given('a new Stellar wallet is logged in to the mainnet app', async function (this: E2EWorld) {
  if (!config.mainnetApiKey) {
    this.log('skipped: set E2E_MAINNET_API_KEY to run the mainnet ramp quotes');
    return 'skipped';
  }
  mainnetLogin ??= loginWithNewWallet(config.sdkUrl, config.mainnetApiKey);
  const { client, address, keypair, state } = await mainnetLogin;
  if (state.step !== 'authenticated') throw new Error(`login ended in ${JSON.stringify(state)}`);
  this.sdk = client;
  this.walletAddress = address;
  this.walletKeypair = keypair;
});

// Quotes name no provider, and the run logs are public: each line says the rail and the amounts only.
Then(
  /^the ramps quote (onramp|offramp|onramp and offramp) in "([A-Z]{2})" for (\d+)$/,
  async function (this: E2EWorld, directions: string, code: string, fiatAmount: string) {
    const sdk = this.requireSdk();
    const failures: string[] = [];
    for (const direction of directions.toUpperCase().split(' AND ') as Direction[]) {
      // A Stellar route first: it is the one the grant evidence is about.
      const routes = this.routes[direction]
        .filter((r) => r.fiat.country === code)
        .sort((a, b) => Number(b.asset.chain === 'STELLAR') - Number(a.asset.chain === 'STELLAR'));
      if (!routes.length) {
        failures.push(`${direction.toLowerCase()} ${code}: no route`);
        continue;
      }
      const tried: string[] = [];
      let quoted = false;
      for (const route of routes.slice(0, MAX_ROUTES)) {
        const { kind: _f, ...fiat } = route.fiat;
        const { kind: _a, ...asset } = route.asset;
        const label = `${direction.toLowerCase()} ${code} ${fiat.currency}/${fiat.rail} -> ${asset.code} on ${asset.chain}`;
        // An onramp is sized in fiat, an offramp in the crypto the user sells.
        // Cucumber hands the amount over as a number; the API takes a decimal string.
        const value = direction === 'ONRAMP' ? String(fiatAmount) : '10';
        try {
          const { quotes } = await sdk.quoteRamp({ direction, fiat, asset, amount: { value, denomination: 'in' } });
          const own = quotes.filter((q) => q.legs.some((l) => l.kind === `PROVIDER_${direction}`));
          if (own.length === 0) throw new Error(`no quote with a provider leg (${quotes.length} quotes)`);
          this.log(`${label}: ${own.length} quote(s), best ${own[0].amountIn} in -> ${own[0].amountOut} out`);
          quoted = true;
          break;
        } catch (e) {
          const rejected = (e as { body?: { rejected?: Array<{ failure: { code: string } }> } }).body?.rejected;
          const codes = rejected?.map((r) => r.failure.code) ?? [];
          if (codes.length && codes.every((c) => USER_MUST_ACT.has(c))) {
            this.log(`${label}: route reachable, the user must act first [${[...new Set(codes)].join(', ')}]`);
            quoted = true;
            break;
          }
          tried.push(`${label}: ${(e as Error).message}${codes.length ? ` [${codes.join(', ')}]` : ''}`);
        }
      }
      if (!quoted) failures.push(...tried);
      for (const line of tried) this.log(line);
    }
    assert.deepEqual(failures, [], `quotes failed:\n${failures.join('\n')}`);
  },
);
