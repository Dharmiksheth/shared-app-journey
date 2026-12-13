import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.58.0";
import { normalizePhone, placeTwilioCall } from "../_shared/twilioDial.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { campaignId, limit = 10 } = await req.json();
    if (!campaignId) {
      return new Response(JSON.stringify({ error: 'campaignId is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const authHeader = req.headers.get('Authorization');
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabase = createClient(
      supabaseUrl,
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      authHeader ? { global: { headers: { Authorization: authHeader } } } : undefined
    );

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: campaign, error: campaignError } = await supabase
      .from('campaigns')
      .select('*')
      .eq('id', campaignId)
      .single();

    if (campaignError || !campaign) {
      return new Response(JSON.stringify({ error: 'Campaign not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: pendingEntries, error: queueError } = await supabase
      .from('campaign_contacts')
      .select(`
        id,
        contact_id,
        status,
        contacts (id, phone, status, first_name)
      `)
      .eq('campaign_id', campaignId)
      .eq('status', 'pending')
      .order('priority', { ascending: true })
      .limit(Math.min(25, Math.max(1, Number(limit) || 10)));

    if (queueError) throw queueError;

    const TWILIO_ACCOUNT_SID = Deno.env.get('TWILIO_ACCOUNT_SID');
    const TWILIO_AUTH_TOKEN = Deno.env.get('TWILIO_AUTH_TOKEN');
    const TWILIO_PHONE_NUMBER = Deno.env.get('TWILIO_PHONE_NUMBER');
    const twilioConfigured = Boolean(TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN && TWILIO_PHONE_NUMBER);

    let dialed = 0;
    let queued = 0;
    let skipped = 0;
    let lastError: string | null = null;

    for (const entry of pendingEntries ?? []) {
      const contact = entry.contacts as {
        id: string;
        phone: string | null;
        status: string | null;
        first_name: string;
      } | null;

      if (!contact || !normalizePhone(contact.phone) || contact.status !== 'active') {
        await supabase
          .from('campaign_contacts')
          .update({ status: 'skipped' })
          .eq('id', entry.id);
        skipped++;
        continue;
      }

      const { data: callRecord, error: callErr } = await supabase
        .from('calls')
        .insert({
          user_id: user.id,
          campaign_id: campaignId,
          agent_id: campaign.agent_id,
          contact_id: contact.id,
          status: 'scheduled',
          scheduled_at: new Date().toISOString()
        })
        .select()
        .single();

      if (callErr || !callRecord) continue;

      if (twilioConfigured) {
        const result = await placeTwilioCall({
          to: normalizePhone(contact.phone)!,
          callId: callRecord.id,
          agentId: campaign.agent_id,
        });

        if (result.ok) {
          await supabase
            .from('calls')
            .update({
              status: 'in_progress',
              twilio_call_sid: result.sid,
              started_at: new Date().toISOString(),
              notes: result.mode === 'minimal'
                ? `Placed without status callbacks because Twilio rejected them: ${result.fallbackReason}`
                : null,
            })
            .eq('id', callRecord.id);

          await supabase
            .from('campaign_contacts')
            .update({ status: 'called' })
            .eq('id', entry.id);

          dialed++;
        } else {
          lastError = result.error ?? 'Unknown Twilio error';
          console.error('Twilio call failed:', lastError);
          await supabase
            .from('calls')
            .update({ status: 'failed', outcome: 'failed', notes: lastError, ended_at: new Date().toISOString() })
            .eq('id', callRecord.id);
          // The same Twilio/account problem will hit every other contact; stop instead of creating more failed calls.
          break;
        }
      } else {
        queued++;
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        twilioConfigured,
        dialed,
        queued,
        skipped,
        lastError,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error("Campaign runner error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
