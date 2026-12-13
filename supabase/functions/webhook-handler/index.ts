import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.58.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface WebhookPayload {
  source?: string;
  event_type?: string;
  data?: Record<string, unknown>;
}

function mapTwilioStatus(callStatus: string): { status: string; outcome?: string } {
  switch (callStatus.toLowerCase()) {
    case 'queued':
    case 'initiated':
    case 'ringing':
    case 'in-progress':
      return { status: 'in_progress' };
    case 'completed':
      return { status: 'completed', outcome: 'answered' };
    case 'busy':
      return { status: 'failed', outcome: 'busy' };
    case 'no-answer':
      return { status: 'failed', outcome: 'no_answer' };
    case 'failed':
      return { status: 'failed', outcome: 'failed' };
    case 'canceled':
      return { status: 'cancelled' };
    default:
      return { status: 'in_progress' };
  }
}

async function verifyTwilioSignature(
  req: Request,
  formParams: URLSearchParams,
  authToken: string
): Promise<boolean> {
  const signature = req.headers.get('X-Twilio-Signature');
  if (!signature) return false;

  const sortedEntries = Array.from(formParams.entries()).sort(([a], [b]) =>
    a < b ? -1 : a > b ? 1 : 0
  );
  const publicUrl = `${Deno.env.get('SUPABASE_URL')}/functions/v1/webhook-handler${new URL(req.url).search}`;
  const payload = publicUrl + sortedEntries.map(([k, v]) => `${k}${v}`).join('');

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(authToken),
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  const expected = btoa(String.fromCharCode(...new Uint8Array(mac)));
  return signature === expected;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    );

    const contentType = req.headers.get('content-type') || '';

    // Handle native Twilio form-urlencoded StatusCallback & RecordingStatusCallback
    if (contentType.includes('application/x-www-form-urlencoded')) {
      const rawBody = await req.text();
      const params = new URLSearchParams(rawBody);

      const authToken = Deno.env.get('TWILIO_AUTH_TOKEN');
      if (authToken && req.headers.has('X-Twilio-Signature')) {
        const valid = await verifyTwilioSignature(req, params, authToken);
        if (!valid) {
          return new Response(JSON.stringify({ error: 'Invalid Twilio signature' }), {
            status: 403,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }
      }

      const callSid = params.get('CallSid');
      const callStatus = params.get('CallStatus');
      const recordingUrl = params.get('RecordingUrl');
      const callDuration = params.get('CallDuration') ?? params.get('RecordingDuration');

      if (!callSid) {
        return new Response(JSON.stringify({ received: true }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Locate call by twilio_call_sid or legacy recording_url SID storage
      const { data: matchedCall } = await supabase
        .from('calls')
        .select('id, status')
        .or(`twilio_call_sid.eq.${callSid},recording_url.eq.${callSid}`)
        .limit(1)
        .maybeSingle();

      if (matchedCall) {
        const updateFields: Record<string, unknown> = {};

        if (callStatus) {
          const mapped = mapTwilioStatus(callStatus);
          updateFields.status = mapped.status;
          if (mapped.outcome) updateFields.outcome = mapped.outcome;
          if (['completed', 'failed', 'cancelled'].includes(mapped.status)) {
            updateFields.ended_at = new Date().toISOString();
          }
        }

        if (callDuration && !Number.isNaN(Number(callDuration))) {
          updateFields.duration_seconds = Math.max(0, Math.round(Number(callDuration)));
        }

        if (recordingUrl) {
          updateFields.recording_url = recordingUrl.endsWith('.mp3')
            ? recordingUrl
            : `${recordingUrl}.mp3`;
        }

        if (Object.keys(updateFields).length > 0) {
          await supabase.from('calls').update(updateFields).eq('id', matchedCall.id);
        }
      }

      return new Response(JSON.stringify({ received: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Handle JSON webhooks (CRM, Calendar, custom Twilio events)
    const { source, event_type, data = {} }: WebhookPayload = await req.json();

    if (!source || !event_type) {
      return new Response(JSON.stringify({ error: 'source and event_type are required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    switch (source) {
      case 'twilio':
        await handleTwilioWebhook(supabase, event_type, data);
        break;
      case 'crm':
        await handleCRMWebhook(supabase, event_type, data);
        break;
      case 'calendar':
        await handleCalendarWebhook(supabase, event_type, data);
        break;
      default:
        console.log(`Unknown webhook source: ${source}`);
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error("Webhook handler error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

async function handleTwilioWebhook(
  supabase: SupabaseClient,
  eventType: string,
  data: Record<string, unknown>
) {
  const callId = typeof data.call_id === 'string' ? data.call_id : null;
  if (!callId) return;

  switch (eventType) {
    case 'call.started':
      await supabase
        .from('calls')
        .update({
          status: 'in_progress',
          started_at: new Date().toISOString()
        })
        .eq('id', callId);
      break;

    case 'call.completed':
      await supabase
        .from('calls')
        .update({
          status: 'completed',
          outcome: 'answered',
          ended_at: new Date().toISOString(),
          duration_seconds: typeof data.duration === 'number' ? data.duration : undefined,
          recording_url: typeof data.recording_url === 'string' ? data.recording_url : undefined
        })
        .eq('id', callId);
      break;

    case 'call.failed':
      await supabase
        .from('calls')
        .update({
          status: 'failed',
          ended_at: new Date().toISOString(),
          outcome: 'failed',
          notes: typeof data.error_message === 'string' ? data.error_message : undefined
        })
        .eq('id', callId);
      break;
  }
}

async function handleCRMWebhook(
  supabase: SupabaseClient,
  eventType: string,
  data: Record<string, unknown>
) {
  const contactId = typeof data.contact_id === 'string' ? data.contact_id : null;
  if (!contactId) return;

  switch (eventType) {
    case 'contact.updated':
      await supabase
        .from('contacts')
        .update({
          ...(typeof data.email === 'string' && { email: data.email }),
          ...(typeof data.phone === 'string' && { phone: data.phone }),
          ...(typeof data.company === 'string' && { company: data.company }),
          ...(data.custom_fields !== undefined && { custom_fields: data.custom_fields }),
          updated_at: new Date().toISOString()
        })
        .eq('id', contactId);
      break;

    case 'lead.qualified': {
      const score = typeof data.score === 'number'
        ? Math.max(0, Math.min(100, Math.round(data.score)))
        : undefined;
      await supabase
        .from('calls')
        .update({
          ...(score !== undefined && { lead_score: score }),
          outcome: 'answered'
        })
        .eq('contact_id', contactId)
        .eq('status', 'completed');
      break;
    }
  }
}

async function handleCalendarWebhook(
  supabase: SupabaseClient,
  eventType: string,
  data: Record<string, unknown>
) {
  switch (eventType) {
    case 'appointment.scheduled':
      if (!data.contact_id || !data.agent_id || !data.user_id) return;
      await supabase
        .from('calls')
        .insert({
          contact_id: data.contact_id,
          agent_id: data.agent_id,
          campaign_id: data.campaign_id ?? null,
          scheduled_at: data.scheduled_time,
          status: 'scheduled',
          user_id: data.user_id
        });
      break;

    case 'appointment.cancelled':
      if (typeof data.call_id !== 'string') return;
      await supabase
        .from('calls')
        .update({
          status: 'cancelled',
          notes: 'Appointment cancelled via calendar webhook'
        })
        .eq('id', data.call_id);
      break;
  }
}
