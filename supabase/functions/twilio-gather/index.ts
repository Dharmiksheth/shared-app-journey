import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.58.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  console.log('=== Twilio Gather Request ===');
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

    console.log('Processing gather with params:', { callId, agentId, supabaseUrl });

    const formData = await req.formData();
    const speechResult = formData.get('SpeechResult');
    const digits = formData.get('Digits');
    const confidence = formData.get('Confidence');

    console.log('Speech/DTMF input received:', { callId, speechResult, digits, confidence, agentId });

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Save transcript (speech or DTMF)
    if (callId) {
      const contentStr = (speechResult as string) || (digits ? `DTMF: ${digits}` : '');
      if (contentStr) {
        await supabase
          .from('call_transcripts')
          .insert({
            call_id: callId,
            speaker: 'user',
            content: contentStr,
            timestamp_offset: 0
          });
      }
    }

    // Get agent configuration for better responses
    const { data: agent } = await supabase
      .from('agents')
      .select('knowledge_base, personality_settings')
      .eq('id', agentId)
      .single();

    console.log('Agent data retrieved:', { hasAgent: !!agent, agentId });

    // Get AI response using Lovable AI
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    // Build system prompt and user input
    const systemPrompt = agent 
      ? `You are a helpful AI phone assistant. ${agent.knowledge_base ? 'Context: ' + agent.knowledge_base : ''}`
      : "You are a helpful AI assistant for phone calls. Keep responses brief and natural.";

    const userInput = (speechResult as string) || (digits ? `The user pressed ${digits}` : 'Hello');

    console.log('Calling AI with prompt length:', systemPrompt.length, 'userInput:', userInput);

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userInput }
        ],
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI API error:', aiResponse.status, errorText);
      throw new Error(`AI API error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const aiText = aiData.choices?.[0]?.message?.content || "I understand. How else can I help you?";

    console.log('AI response received:', { textLength: aiText.length });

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


    console.log('Generating TwiML response');

    // Generate TwiML response with better speech handling
    const cleanText = aiText.replace(/&/g, 'and').replace(/</g, '').replace(/>/g, '').replace(/"/g, '');
    const actionUrl = `${supabaseUrl}/functions/v1/twilio-gather?callId=${callId}&agentId=${agentId}`;
    const actionUrlEscaped = actionUrl.replace(/&/g, '&amp;');
    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Say voice="alice">${cleanText}</Say>
    <Gather input="speech dtmf" method="POST" action="${actionUrlEscaped}" speechTimeout="auto" timeout="6" actionOnEmptyResult="true" language="en-US" hints="yes, no, help, information">
        <Say voice="alice">Is there anything else I can help you with?</Say>
    </Gather>
    <Say voice="alice">Thank you for calling. Goodbye!</Say>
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
    console.error("=== Gather processing error ===");
    console.error("Error:", error);
    if (error instanceof Error) {
      console.error("Error details:", error.message, error.stack);
    }
    
    const errorTwiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Say voice="alice">I apologize, there was an error processing your request. Please try again later. Goodbye.</Say>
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
