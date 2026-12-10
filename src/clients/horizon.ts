// Horizon reads, testnet and mainnet, to confirm what the platform reports.

const HORIZON_TESTNET = 'https://horizon-testnet.stellar.org';

export type HorizonAccount = {
  account_id: string;
  sponsor?: string;
  balances: Array<{ asset_type: string; balance: string; asset_code?: string; asset_issuer?: string }>;
};

export async function testnetAccount(address: string): Promise<HorizonAccount | null> {
  const res = await fetch(`${HORIZON_TESTNET}/accounts/${address}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Horizon testnet answered ${res.status} for ${address}`);
  return (await res.json()) as HorizonAccount;
}

const HORIZON_MAINNET = 'https://horizon.stellar.org';

/** A Stellar mainnet transaction as Horizon reports it; null when Horizon has never seen the hash. */
export async function mainnetTransaction(hash: string): Promise<{ successful: boolean; ledger: number } | null> {
  const res = await fetch(`${HORIZON_MAINNET}/transactions/${hash}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Horizon mainnet answered ${res.status} for ${hash}`);
  return (await res.json()) as { successful: boolean; ledger: number };
}
