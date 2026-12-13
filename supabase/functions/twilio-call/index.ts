import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.58.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action, callId, contactPhone, agentId } = await req.json();

    const TWILIO_ACCOUNT_SID = Deno.env.get('TWILIO_ACCOUNT_SID');
    const TWILIO_AUTH_TOKEN = Deno.env.get('TWILIO_AUTH_TOKEN');
    const TWILIO_PHONE_NUMBER = Deno.env.get('TWILIO_PHONE_NUMBER');

    if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_PHONE_NUMBER) {
      throw new Error('Twilio credentials not configured');
    }

    const authHeader = req.headers.get('Authorization');
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      authHeader ? { global: { headers: { Authorization: authHeader } } } : undefined
    );

    console.log(`Twilio action: ${action}`, { callId, contactPhone });

    if (action === 'initiate_call') {
      const supabaseUrl = Deno.env.get('SUPABASE_URL');
      const twimlUrl = `${supabaseUrl}/functions/v1/twilio-twiml?callId=${callId}&agentId=${agentId}`;

      const basicAuth = btoa(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`);
      const twilioResponse = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Calls.json`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Basic ${basicAuth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            To: contactPhone,
            From: TWILIO_PHONE_NUMBER,
            Url: twimlUrl,
            StatusCallback: `${supabaseUrl}/functions/v1/webhook-handler`,
            StatusCallbackEvent: 'initiated,ringing,answered,completed',
            StatusCallbackMethod: 'POST',
            Record: 'true',
            RecordingStatusCallback: `${supabaseUrl}/functions/v1/webhook-handler`,
            RecordingStatusCallbackMethod: 'POST'
          }),
        }
      );

      if (!twilioResponse.ok) {
        const error = await twilioResponse.text();
        console.error('Twilio API error:', error);
        throw new Error(`Twilio API error: ${error}`);
      }

      const twilioData = await twilioResponse.json();
      console.log('Call initiated:', twilioData.sid);

      const startedAt = new Date().toISOString();
      const { error: sidUpdateError } = await supabase
        .from('calls')
        .update({
          status: 'in_progress',
          twilio_call_sid: twilioData.sid,
          started_at: startedAt
        })
        .eq('id', callId);

      // Fallback if migration adding twilio_call_sid has not been pushed yet
      if (sidUpdateError) {
        await supabase
          .from('calls')
          .update({
            status: 'in_progress',
            recording_url: twilioData.sid,
            started_at: startedAt
          })
          .eq('id', callId);
      }

      return new Response(JSON.stringify({
        success: true,
        twilioCallSid: twilioData.sid,
        status: twilioData.status
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'end_call') {
      const { data: callData } = await supabase
        .from('calls')
        .select('twilio_call_sid, recording_url')
        .eq('id', callId)
        .single();

      const callSid =
        callData?.twilio_call_sid ??
        (callData?.recording_url?.startsWith('CA') ? callData.recording_url : null);

      if (callSid) {
        const basicAuth = btoa(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`);
        await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Calls/${callSid}.json`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Basic ${basicAuth}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
              Status: 'completed',
            }),
          }
        );
      }

      await supabase
        .from('calls')
        .update({
          status: 'completed',
          ended_at: new Date().toISOString()
        })
        .eq('id', callId);

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    throw new Error(`Unknown action: ${action}`);

  } catch (error) {
    console.error("Twilio call error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
