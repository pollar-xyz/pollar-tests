// The SDK API's ramp replay: every ramp adapter against recorded provider answers.

export type ReplayScenario = {
  id: string;
  provider: string;
  direction: 'deposit' | 'withdrawal';
  expected: string;
  outcome: string;
  passed: boolean;
  steps: Array<{ call: string; status: number; recordedAt: string }>;
  checks: Array<{ name: string; passed: boolean; detail?: string }>;
  sourceOrderId: string | null;
  providerOrderRef: string | null;
  recordedAt: string;
};
export type ReplayReport = { scenarios: ReplayScenario[]; passed: boolean };

export async function rampReplay(sdkUrl: string, token: string): Promise<ReplayReport> {
  const res = await fetch(`${sdkUrl}/internal/ramps/replay`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(90_000),
  });
  if (!res.ok) throw new Error(`POST /internal/ramps/replay answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return (await res.json()) as ReplayReport;
}
