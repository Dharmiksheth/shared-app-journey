import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  console.log('=== TwiML Request ===');
  console.log('Method:', req.method);
  console.log('URL:', req.url);
  
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const callId = url.searchParams.get('callId');
    const agentId = url.searchParams.get('agentId');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');

    console.log('Generating TwiML for call:', { callId, agentId, supabaseUrl });

    if (!supabaseUrl) {
      throw new Error('SUPABASE_URL not configured');
    }

    // Generate TwiML response for AI-powered conversation with proper speech settings
    const gatherUrl = `${supabaseUrl}/functions/v1/twilio-gather?callId=${callId}&agentId=${agentId}`;
    const gatherUrlEscaped = gatherUrl.replace(/&/g, '&amp;');
    
    console.log('Gather URL:', gatherUrl);
    
    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Say voice="alice">Hello! This is an A I assistant calling from A I Caller. How can I help you today?</Say>
    <Gather input="speech dtmf" method="POST" action="${gatherUrlEscaped}" speechTimeout="auto" timeout="6" actionOnEmptyResult="true" language="en-US" hints="help, support, information">
        <Say voice="alice">Please tell me how I can assist you.</Say>
    </Gather>
    <Say voice="alice">I did not receive any response. Thank you for your time. Goodbye!</Say>
    <Hangup/>
</Response>`;


    console.log('TwiML generated successfully');

    return new Response(twiml, {
      headers: { 
        ...corsHeaders, 
        'Content-Type': 'text/xml' 
      },
    });

  } catch (error) {
    console.error("=== TwiML generation error ===");
    console.error("Error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
