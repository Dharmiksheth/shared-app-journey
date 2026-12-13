import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.58.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function mapTwilioVoice(voiceId?: string): string {
  switch (voiceId) {
    case 'echo':
    case 'onyx':
      return 'Polly.Matthew-Neural';
    case 'fable':
      return 'Polly.Brian-Neural';
    case 'nova':
    case 'shimmer':
      return 'Polly.Joanna-Neural';
    case 'alloy':
    default:
      return 'Polly.Danielle-Neural';
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const callId = url.searchParams.get('callId');
    const agentId = url.searchParams.get('agentId');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');

    if (!supabaseUrl) {
      throw new Error('SUPABASE_URL not configured');
    }

    const supabase = createClient(
      supabaseUrl,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    );

    let greeting = 'Hello! This is an AI assistant calling to assist you. How can I help you today?';
    let twimlVoice = 'Polly.Danielle-Neural';

    if (agentId) {
      const { data: agent } = await supabase
        .from('agents')
        .select('name, voice_settings, personality_settings')
        .eq('id', agentId)
        .single();

      if (agent) {
        const personality = agent.personality_settings as { first_message?: string } | null;
        const voiceSettings = agent.voice_settings as { voice_id?: string } | null;

        if (personality?.first_message?.trim()) {
          greeting = personality.first_message.trim();
        } else if (agent.name) {
          greeting = `Hello! This is ${agent.name} calling. How can I assist you today?`;
        }

        twimlVoice = mapTwilioVoice(voiceSettings?.voice_id);
      }
    }

    const gatherUrl = `${supabaseUrl}/functions/v1/twilio-gather?callId=${callId ?? ''}&agentId=${agentId ?? ''}&silence=0`;
    const gatherUrlEscaped = escapeXml(gatherUrl);
    const greetingEscaped = escapeXml(greeting);

    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Gather input="speech dtmf" method="POST" action="${gatherUrlEscaped}" speechTimeout="auto" timeout="6" actionOnEmptyResult="true" language="en-US" hints="help, support, information, stop">
        <Say voice="${twimlVoice}">${greetingEscaped}</Say>
    </Gather>
    <Say voice="${twimlVoice}">I did not receive any response. Thank you for your time. Goodbye!</Say>
    <Hangup/>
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
