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
    const url = new URL(req.url);
    const callId = url.searchParams.get('callId');
    const agentId = url.searchParams.get('agentId');

    const formData = await req.formData();
    const speechResult = formData.get('SpeechResult');

    console.log('Speech input received:', { callId, speechResult });

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Save transcript
    if (speechResult && callId) {
      await supabase
        .from('call_transcripts')
        .insert({
          call_id: callId,
          speaker: 'user',
          content: speechResult as string,
          timestamp_offset: 0
        });
    }

    // Get AI response using Lovable AI
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: "You are a helpful AI assistant for phone calls. Keep responses brief and natural." },
          { role: "user", content: speechResult || "Hello" }
        ],
      }),
    });

    const aiData = await aiResponse.json();
    const aiText = aiData.choices?.[0]?.message?.content || "I understand. How else can I help you?";

    // Save AI transcript
    if (callId) {
      await supabase
        .from('call_transcripts')
        .insert({
          call_id: callId,
          speaker: 'agent',
          content: aiText,
          timestamp_offset: 0
        });
    }

    // Generate TwiML response
    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Say voice="alice">${aiText}</Say>
    <Gather input="speech" action="${Deno.env.get('SUPABASE_URL')}/functions/v1/twilio-gather?callId=${callId}&agentId=${agentId}" speechTimeout="auto">
        <Say voice="alice">Is there anything else I can help you with?</Say>
    </Gather>
    <Say voice="alice">Thank you for calling. Goodbye!</Say>
    <Hangup/>
</Response>`;

    return new Response(twiml, {
      headers: { 
        ...corsHeaders, 
        'Content-Type': 'text/xml' 
      },
    });

  } catch (error) {
    console.error("Gather processing error:", error);
    const errorTwiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Say voice="alice">I'm sorry, there was an error processing your request. Goodbye.</Say>
    <Hangup/>
</Response>`;
    
    return new Response(errorTwiml, {
      headers: { 
        ...corsHeaders, 
        'Content-Type': 'text/xml' 
      },
    });
  }
});
