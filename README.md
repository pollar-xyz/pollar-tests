# pollar-tests

Public tests of Pollar, written as Cucumber scenarios and run against dev (`*.pollar.dev`) and
prod (`*.pollar.xyz`):

- **Onboarding** (`dashboard`, `wallet`, `wallet-activation`): the path a new customer takes, on a
  testnet app each scenario creates and archives.
- **Ramps** (`ramps-mainnet`): every country of a live mainnet app has routes the quote API
  reaches, in both directions, through the published SDK. A quote moves no money.
- **Settled orders** (`ramp-evidence`): mainnet orders already completed, one per direction, read
  through the dashboard API: every leg settled, the partner's reference on each provider leg, and
  every Stellar transaction confirmed on Horizon.
- **Ramp replay** (`ramp-replay`): each provider's adapter, as it runs in production, driven through
  deposit and withdrawal against answers the provider gave to real calls (recorded, personal data
  removed). The SDK API runs it without calling the provider; the run page has a table with the
  provider, direction, expected outcome and result of each.
- **Webhooks** (`webhooks`): a receiver accepts only a valid, fresh Standard Webhooks signature and
  handles a replayed event once; Pollar's deliveries to it were answered 2xx.

No scenario creates a mainnet order or moves funds.

## Layout

```
features/            scenarios in plain language (Gherkin)
src/config/env.ts    run settings; refuses any host that is not *.pollar.dev or *.pollar.xyz
src/clients/         dashboard API (hub-api, PAT), the published SDK (@pollar/core), Horizon (read-only),
                     a webhook sender that signs like Pollar
src/support/         per-scenario state (World) and cleanup hooks
src/steps/           step definitions, one file per feature
scripts/summary.ts   Markdown summary of the run for GitHub
```

Each testnet scenario creates its own app and archives it when it ends. The mainnet lanes use an
existing app and only read and quote. No ramp order is created.

Ramps run one scenario per provider. A provider not registered for the app network in `.dev`
is reported as skipped, with the reason, instead of failing.

## Run

```sh
cp .env.example .env   # set POLLAR_PAT (dev by default)
npm ci
npm run test:e2e
```

Reports in `reports/`: `cucumber.html` (open in a browser), `cucumber.json`, `junit.xml`.
In GitHub Actions dev and prod run in parallel: the run page has a summary per environment and a
combined table, and the files are in the `e2e-report-dev` and `e2e-report-prod` artifacts. Pull
requests and pushes test dev only, the daily run (weekdays, 10:00 UTC) prod only, and a manual run
the environments it names.

## Configuration

Per GitHub environment (`dev`, `prod`):

| Name          | Where (GitHub) | dev                             | prod                          |
| ------------- | -------------- | ------------------------------- | ----------------------------- |
| `POLLAR_PAT`  | Secret         | token from dashboard.dev.pollar.dev| token from the prod dashboard |
| `E2E_HUB_URL` | Variable       | `https://hub.api.dev.pollar.dev`    | `https://hub.api.pollar.xyz`  |
| `E2E_SDK_URL` | Variable       | `https://sdk.api.dev.pollar.dev`    | `https://sdk.api.pollar.xyz`  |

Mainnet lanes, prod only. Each is optional: a scenario whose setting is unset reports itself skipped.

| Name                  | Where (GitHub) | What                                                                     |
| --------------------- | -------------- | ------------------------------------------------------------------------ |
| `E2E_MAINNET_API_KEY` | Secret         | Publishable key of a mainnet app with ramps on, allowing native clients |
| `E2E_EVIDENCE_APP_ID` | Variable       | The mainnet app whose settled orders `ramp-evidence.feature` reads      |
| `E2E_EVIDENCE_PAT`    | Secret         | A read-only PAT that can see that app (POLLAR_PAT when unset)           |
| `E2E_WEBHOOK_URL`     | Variable       | A webhook receiver registered for that app (`https://demo.pollar.xyz/api/webhooks/pollar`) |
| `E2E_WEBHOOK_SECRET`  | Secret         | That endpoint's signing secret (`whsec_...`), for the correctly signed cases |
| `E2E_RAMP_REPLAY_TOKEN` | Secret       | The sdk-api `RAMP_REPLAY_TOKEN`, for `ramp-replay.feature`               |

The token is a dashboard Personal Access Token with no app restriction; for the evidence lanes it
must read the evidence app. Repository variable
`POLLAR_SDK_VERSION` (optional): `@pollar/core` version or dist-tag CI tests, default `latest`.

Locally the same names go in `.env`. Locally the SDK is the one pinned in `package-lock.json`; CI
installs `latest` (or the version above) on top of it. A manual run can also pick a version.

Release candidates: a manual run with `sdk_ref` (a tag or branch of `pollar-xyz/pollar`, for example
`v0.12.0-rc.1`) builds `@pollar/core` from that ref instead of installing it from npm. The SDK repo
starts this run when an `v*-rc*` tag is pushed.
