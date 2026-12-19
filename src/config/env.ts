// Run configuration, read once. Two environments: dev (*.pollar.dev) and prod
// (*.pollar.xyz). A URL anywhere else stops the run before any call. Both
// URLs must point at the same environment.

const environments = { dev: '.pollar.dev', prod: '.pollar.xyz' } as const;
export type Environment = keyof typeof environments;

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set (see .env.example)`);
  return value;
}

function environmentOf(name: string, url: string): Environment {
  const host = new URL(url).hostname;
  const env = (Object.keys(environments) as Environment[]).find((e) => host.endsWith(environments[e]));
  if (!env) throw new Error(`${name} must be a *.pollar.dev or *.pollar.xyz URL, got ${url}`);
  return env;
}

const hubUrl = (process.env.E2E_HUB_URL || 'https://hub.api.dev.pollar.dev').replace(/\/$/, '');
const sdkUrl = (process.env.E2E_SDK_URL || 'https://sdk.api.dev.pollar.dev').replace(/\/$/, '');
const env = environmentOf('E2E_HUB_URL', hubUrl);
if (environmentOf('E2E_SDK_URL', sdkUrl) !== env)
  throw new Error('E2E_HUB_URL and E2E_SDK_URL point at different environments');

// The mainnet lanes read and quote; they never create an order. Each is optional:
// a scenario whose setting is missing reports itself skipped, with the name to set.
function optionalPollarUrl(name: string): string | undefined {
  const value = process.env[name];
  if (!value) return undefined;
  const url = new URL(value);
  if (url.protocol !== 'https:' || !Object.values(environments).some((suffix) => url.hostname.endsWith(suffix)))
    throw new Error(`${name} must be an https *.pollar.dev or *.pollar.xyz URL, got ${value}`);
  return value;
}

export const config = {
  env,
  hubUrl,
  sdkUrl,
  pat: required('POLLAR_PAT'),
  runId: process.env.GITHUB_RUN_ID ?? String(Date.now()),
  /** A publishable key of a mainnet app with ramps on, that allows native clients. */
  mainnetApiKey: process.env.E2E_MAINNET_API_KEY || undefined,
  /** The mainnet app whose settled orders are the evidence fixtures. */
  evidenceAppId: process.env.E2E_EVIDENCE_APP_ID || undefined,
  /** A read-only PAT that can see that app; POLLAR_PAT when unset. */
  evidencePat: process.env.E2E_EVIDENCE_PAT || undefined,
  /** A webhook receiver registered for the evidence app, and its whsec_ secret. */
  webhookUrl: optionalPollarUrl('E2E_WEBHOOK_URL'),
  webhookSecret: process.env.E2E_WEBHOOK_SECRET || undefined,
  /** Bearer token of the SDK API's ramp replay against recorded provider answers. */
  rampReplayToken: process.env.E2E_RAMP_REPLAY_TOKEN || undefined,
};
