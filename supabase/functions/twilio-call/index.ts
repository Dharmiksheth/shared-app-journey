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
    const { action, callId, contactPhone, agentId, campaignId } = await req.json();
    
    const TWILIO_ACCOUNT_SID = Deno.env.get('TWILIO_ACCOUNT_SID');
    const TWILIO_AUTH_TOKEN = Deno.env.get('TWILIO_AUTH_TOKEN');
    const TWILIO_PHONE_NUMBER = Deno.env.get('TWILIO_PHONE_NUMBER');
    
    if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_PHONE_NUMBER) {
      throw new Error('Twilio credentials not configured');
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    );

    console.log(`Twilio action: ${action}`, { callId, contactPhone });

    if (action === 'initiate_call') {
      // Create TwiML URL for the call
      const supabaseUrl = Deno.env.get('SUPABASE_URL');
      const twimlUrl = `${supabaseUrl}/functions/v1/twilio-twiml?callId=${callId}&agentId=${agentId}`;
      
      console.log('Initiating call with:', { twimlUrl, to: contactPhone, from: TWILIO_PHONE_NUMBER });
      
      // Initiate call via Twilio API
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
      console.log('Call initiated:', twilioData);

      // Update call record with Twilio SID
      await supabase
        .from('calls')
        .update({
          status: 'initiated',
          recording_url: twilioData.sid,
          started_at: new Date().toISOString()
        })
        .eq('id', callId);

      return new Response(JSON.stringify({ 
        success: true, 
        twilioCallSid: twilioData.sid,
        status: twilioData.status 
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'end_call') {
      // Get call SID from database
      const { data: callData } = await supabase
        .from('calls')
        .select('recording_url')
        .eq('id', callId)
        .single();

      if (callData?.recording_url) {
        // End the call via Twilio API
        const basicAuth = btoa(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`);
        await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Calls/${callData.recording_url}.json`,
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

      // Update database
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
