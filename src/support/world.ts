// State shared by the steps of one scenario. Each scenario gets a new World.
import { setWorldConstructor, World, type IWorldOptions } from '@cucumber/cucumber';
import type { Keypair } from '@stellar/stellar-sdk';
import { config } from '../config/env.js';
import { hubClient, type HubApp, type RampOrder, type RampProvider } from '../clients/hub.js';
import type { PollarClient } from '../clients/sdk.js';

type RampRoute = Awaited<ReturnType<PollarClient['getRampRoutes']>>['routes'][number];

export class E2EWorld extends World {
  readonly hub = hubClient(config.hubUrl, config.pat);
  /** The dashboard API as the evidence app's reader. */
  readonly evidenceHub = hubClient(config.hubUrl, config.evidencePat ?? config.pat);
  app?: HubApp;
  apiKey?: string;
  provider?: RampProvider;
  sdk?: PollarClient;
  walletAddress?: string;
  walletKeypair?: Keypair;
  countries: Array<{ code: string; currency: string | null }> = [];
  routes: Record<'ONRAMP' | 'OFFRAMP', RampRoute[]> = { ONRAMP: [], OFFRAMP: [] };
  order?: RampOrder;
  webhookEvent?: { id: string; timestamp: string; body: string; signature: string };
  webhookAnswer?: { status: number; json: Record<string, unknown> };

  constructor(options: IWorldOptions) {
    super(options);
  }

  requireApp(): HubApp {
    if (!this.app) throw new Error('no app: a previous step failed');
    return this.app;
  }

  requireProvider(): RampProvider {
    if (!this.provider) throw new Error('no ramp provider: a previous step failed');
    return this.provider;
  }

  requireWalletAddress(): string {
    if (!this.walletAddress) throw new Error('no wallet: a previous step failed');
    return this.walletAddress;
  }

  requireWalletKeypair(): Keypair {
    if (!this.walletKeypair) throw new Error('no wallet keypair: a previous step failed');
    return this.walletKeypair;
  }

  requireOrder(): RampOrder {
    if (!this.order) throw new Error('no order: a previous step failed');
    return this.order;
  }

  requireSdk(): PollarClient {
    if (!this.sdk) throw new Error('not logged in: a previous step failed');
    return this.sdk;
  }
}

setWorldConstructor(E2EWorld);
