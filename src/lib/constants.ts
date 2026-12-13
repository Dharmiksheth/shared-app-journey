export const CALL_STATUSES = [
  'scheduled',
  'in_progress',
  'completed',
  'failed',
  'cancelled',
] as const;

export type CallStatus = (typeof CALL_STATUSES)[number];

export const CALL_OUTCOMES = [
  'answered',
  'no_answer',
  'busy',
  'voicemail',
  'failed',
] as const;

export type CallOutcome = (typeof CALL_OUTCOMES)[number];

export const CAMPAIGN_STATUSES = [
  'draft',
  'active',
  'paused',
  'completed',
  'archived',
] as const;

export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export const CONTACT_STATUSES = [
  'active',
  'inactive',
  'do_not_call',
] as const;

export type ContactStatus = (typeof CONTACT_STATUSES)[number];

export type TranscriptSpeaker = 'agent' | 'contact';

const LEGACY_ACTIVE_STATUSES = new Set([
  'in_progress',
  'in-progress',
  'monitoring',
  'connecting',
  'initiated',
]);

export function isActiveCallStatus(status?: string | null): boolean {
  return Boolean(status && LEGACY_ACTIVE_STATUSES.has(status));
}

export function isSuccessfulCall(call: {
  status?: string | null;
  outcome?: string | null;
}): boolean {
  return call.outcome === 'answered' || call.status === 'completed';
}

export function normalizeTranscriptSpeaker(
  speaker: 'user' | 'agent' | 'contact'
): TranscriptSpeaker {
  return speaker === 'agent' ? 'agent' : 'contact';
}

export function getLocalDayBounds(date = new Date()): {
  startIso: string;
  endIso: string;
} {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  return {
    startIso: start.toISOString(),
    endIso: end.toISOString(),
  };
}
