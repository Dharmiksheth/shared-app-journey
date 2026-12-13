// Shared helpers for placing outbound Twilio calls (used by twilio-call and campaign-runner).

/** Normalise to E.164. A bare 10-digit number is assumed to be Indian (+91). Returns null if unusable. */
export function normalizePhone(raw: string | null | undefined, defaultCountry = '91'): string | null {
  if (!raw) return null;
  let value = String(raw).trim();
  if (!value) return null;
  if (value.startsWith('00')) value = '+' + value.slice(2);
  const hasPlus = value.startsWith('+');
  let digits = value.replace(/\D/g, '');
  if (!digits) return null;
  if (!hasPlus) {
    if (digits.length === 10) digits = defaultCountry + digits;
    else if (digits.length === 11 && digits.startsWith('0')) digits = defaultCountry + digits.slice(1);
  }
  const e164 = '+' + digits;
  return /^\+[1-9]\d{7,14}$/.test(e164) ? e164 : null;
}

const HINTS: Record<number, string> = {
  21219: 'This number is not verified. On a Twilio trial account you can only call verified numbers (Twilio Console > Phone Numbers > Verified Caller IDs).',
  21608: 'This number is not verified. On a Twilio trial account you can only call verified numbers (Twilio Console > Phone Numbers > Verified Caller IDs).',
  21215: 'Calling this country is not enabled. Twilio Console > Voice > Settings > Geo Permissions.',
  21408: 'Calling this country is not enabled. Twilio Console > Voice > Settings > Geo Permissions.',
  13224: 'The phone number is not valid.',
  21211: 'The phone number is not valid.',
  21212: 'TWILIO_PHONE_NUMBER is not a valid Twilio number.',
  21606: 'TWILIO_PHONE_NUMBER is not a voice-capable number on this account.',
  20003: 'Twilio rejected TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN. Re-enter both secrets.',
};

export function describeTwilioError(status: number, body: string): string {
  try {
    const parsed = JSON.parse(body);
    const hint = HINTS[parsed.code as number];
    return `Twilio ${parsed.code ?? status}: ${parsed.message ?? body}${hint ? ` -> ${hint}` : ''}`;
  } catch {
    return `Twilio HTTP ${status}: ${body.slice(0, 400)}`;
  }
}

export interface DialResult {
  ok: boolean;
  sid?: string;
  /** Full Twilio error when the call could not be placed at all */
  error?: string;
  /** 'full' = with status callbacks; 'minimal' = only To/From/Url (status callbacks rejected) */
  mode?: 'full' | 'minimal';
  /** What Twilio said about the extra options when we had to fall back to minimal mode */
  fallbackReason?: string;
}

async function postCall(accountSid: string, authToken: string, body: URLSearchParams) {
  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Calls.json`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${btoa(`${accountSid}:${authToken}`)}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });
  const text = await response.text();
  return { response, text };
}

export async function placeTwilioCall(opts: { to: string; callId: string; agentId: string }): Promise<DialResult> {
  const accountSid = Deno.env.get('TWILIO_ACCOUNT_SID')?.trim();
  const authToken = Deno.env.get('TWILIO_AUTH_TOKEN')?.trim();
  const from = Deno.env.get('TWILIO_PHONE_NUMBER')?.trim();
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  if (!accountSid || !authToken || !from) {
    return { ok: false, error: 'Twilio secrets are missing: set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_PHONE_NUMBER.' };
  }

  const twimlUrl = `${supabaseUrl}/functions/v1/twilio-twiml?callId=${encodeURIComponent(opts.callId)}&agentId=${encodeURIComponent(opts.agentId)}`;
  const required = () => new URLSearchParams({ To: opts.to, From: from, Url: twimlUrl, Method: 'POST' });

  // Attempt 1: with status callbacks. Each event is its own StatusCallbackEvent value (a comma-joined string is invalid).
  const full = required();
  full.set('StatusCallback', `${supabaseUrl}/functions/v1/webhook-handler`);
  full.set('StatusCallbackMethod', 'POST');
  for (const event of ['initiated', 'ringing', 'answered', 'completed']) full.append('StatusCallbackEvent', event);

  const first = await postCall(accountSid, authToken, full);
  if (first.response.ok) return { ok: true, sid: JSON.parse(first.text).sid, mode: 'full' };
  const firstError = describeTwilioError(first.response.status, first.text);

  // Attempt 2: only the three required fields. Retry only when Twilio objected to the request itself.
  const code = (() => { try { return JSON.parse(first.text).code as number; } catch { return undefined; } })();
  const blockedForGoodReason = code !== undefined && [20003, 21219, 21608, 21215, 21408, 21211, 13224, 21212, 21606].includes(code);
  if (first.response.status !== 400 || blockedForGoodReason) return { ok: false, error: firstError };

  const second = await postCall(accountSid, authToken, required());
  if (second.response.ok) {
    return { ok: true, sid: JSON.parse(second.text).sid, mode: 'minimal', fallbackReason: firstError };
  }
  return { ok: false, error: `${describeTwilioError(second.response.status, second.text)} (first attempt: ${firstError})` };
}
