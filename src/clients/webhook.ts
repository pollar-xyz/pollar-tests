// A webhook sender that signs like Pollar does (Standard Webhooks): an HMAC-SHA256
// of `${webhook-id}.${webhook-timestamp}.${body}` keyed with the base64 part of
// the whsec_ secret. It drives a receiver the way Pollar's deliveries do.
import { createHmac, randomBytes } from 'node:crypto';

export function sign(secret: string, id: string, timestamp: string, body: string): string {
  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  return `v1,${createHmac('sha256', key).update(`${id}.${timestamp}.${body}`).digest('base64')}`;
}

/** A secret no receiver holds, for a signature that must be refused. */
export const randomSecret = () => `whsec_${randomBytes(24).toString('base64')}`;

export const nowSeconds = () => String(Math.floor(Date.now() / 1000));

export async function postEvent(
  url: string,
  event: { id: string; timestamp: string; body: string; signature: string },
): Promise<{ status: number; json: Record<string, unknown> }> {
  const res = await fetch(url, {
    method: 'POST',
    redirect: 'error',
    headers: {
      'content-type': 'application/json',
      'user-agent': 'Pollar-Webhooks/1',
      'webhook-id': event.id,
      'webhook-timestamp': event.timestamp,
      'webhook-signature': event.signature,
    },
    body: event.body,
  });
  return { status: res.status, json: ((await res.json().catch(() => ({}))) as Record<string, unknown>) ?? {} };
}
