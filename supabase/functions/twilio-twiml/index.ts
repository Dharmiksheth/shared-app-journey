import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const callId = url.searchParams.get('callId');
    const agentId = url.searchParams.get('agentId');

    console.log('Generating TwiML for call:', { callId, agentId });

    // Generate TwiML response for AI-powered conversation
    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Say voice="alice">Hello! This is an AI assistant calling from AI Caller. How can I help you today?</Say>
    <Gather input="speech" action="${Deno.env.get('SUPABASE_URL')}/functions/v1/twilio-gather?callId=${callId}&agentId=${agentId}" speechTimeout="auto">
        <Say voice="alice">Please speak after the tone.</Say>
    </Gather>
    <Say voice="alice">I didn't receive any response. Goodbye!</Say>
</Response>`;

    return new Response(twiml, {
      headers: { 
        ...corsHeaders, 
        'Content-Type': 'text/xml' 
      },
    });

  } catch (error) {
    console.error("TwiML generation error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
