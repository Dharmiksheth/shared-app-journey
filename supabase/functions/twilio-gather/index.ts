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

function isOptOutPhrase(text: string): boolean {
  const normalized = text.trim().toLowerCase();
  return (
    normalized === 'stop' ||
    normalized.includes('do not call') ||
    normalized.includes('unsubscribe') ||
    normalized.includes('take me off your list')
  );
}

function resolveAiProvider(): { url: string; apiKey: string; model: string } {
  const geminiKey = Deno.env.get('GEMINI_API_KEY');
  if (geminiKey) {
    return {
      url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
      apiKey: geminiKey,
      model: Deno.env.get('GEMINI_MODEL') || 'gemini-3.5-flash-lite',
    };
  }

  const openaiKey = Deno.env.get('OPENAI_API_KEY');
  if (openaiKey) {
    return {
      url: 'https://api.openai.com/v1/chat/completions',
      apiKey: openaiKey,
      model: 'gpt-4o-mini',
    };
  }

  throw new Error('Configure GEMINI_API_KEY or OPENAI_API_KEY in Supabase secrets');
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

    const formData = await req.formData();
    const speechResult = formData.get('SpeechResult');
    const digits = formData.get('Digits');

    const supabase = createClient(
      supabaseUrl ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const contentStr = (speechResult as string) || (digits ? `DTMF: ${digits}` : '');

    if (callId && contentStr) {
      await supabase
        .from('call_transcripts')
        .insert({
          call_id: callId,
          speaker: 'contact',
          content: contentStr,
          timestamp_offset: 0
        });
    }

    if (contentStr && isOptOutPhrase(contentStr)) {
      if (callId) {
        const { data: callRecord } = await supabase
          .from('calls')
          .select('contact_id')
          .eq('id', callId)
          .single();

        if (callRecord?.contact_id) {
          await supabase
            .from('contacts')
            .update({ status: 'do_not_call' })
            .eq('id', callRecord.contact_id);
        }

        await supabase
          .from('calls')
          .update({
            status: 'completed',
            outcome: 'answered',
            ended_at: new Date().toISOString(),
            notes: 'Contact opted out during call (marked do_not_call)'
          })
          .eq('id', callId);
      }

      const optOutTwiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Say voice="Polly.Danielle-Neural">Understood. I have removed your number from our calling list. Thank you and goodbye.</Say>
    <Hangup/>
</Response>`;

      return new Response(optOutTwiml, {
        headers: { ...corsHeaders, 'Content-Type': 'text/xml' },
      });
    }

    const { data: agent } = agentId
      ? await supabase
          .from('agents')
          .select('knowledge_base, personality_settings, name')
          .eq('id', agentId)
          .single()
      : { data: null };

    const { data: transcripts } = callId
      ? await supabase
          .from('call_transcripts')
          .select('speaker, content')
          .eq('call_id', callId)
          .order('created_at', { ascending: true })
      : { data: null };

    const aiProvider = resolveAiProvider();

    const knowledgeBase = agent?.knowledge_base || '';
    const personality = agent?.personality_settings as { fallback_response?: string } | null;
    const systemPrompt = `You are ${agent?.name || 'an AI assistant'} conducting a phone call.

IMPORTANT INSTRUCTIONS:
1. Listen carefully to what the caller says and respond directly to their questions
2. Use the knowledge base below to provide accurate, helpful answers
3. Keep responses brief and conversational (2-3 sentences maximum)
4. If you don't know something, say: "${personality?.fallback_response || "I will have someone follow up with you on that."}"
5. Speak naturally as if having a real phone conversation

KNOWLEDGE BASE:
${knowledgeBase || 'You are a general AI assistant helping with phone inquiries.'}`;

    const userInput = (speechResult as string) || (digits ? `The user pressed ${digits}` : 'Hello');
    const conversationMessages = [{ role: "system", content: systemPrompt }];

    if (transcripts && transcripts.length > 0) {
      transcripts.forEach(t => {
        conversationMessages.push({
          role: t.speaker === 'agent' ? 'assistant' : 'user',
          content: t.content
        });
      });
    }

    conversationMessages.push({ role: "user", content: userInput });

    const aiResponse = await fetch(aiProvider.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${aiProvider.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: aiProvider.model,
        messages: conversationMessages,
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI API error:', aiResponse.status, errorText);
      throw new Error(`AI API error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const aiText = aiData.choices?.[0]?.message?.content || "I understand. How else can I help you?";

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

    const cleanText = escapeXml(aiText);
    const actionUrl = `${supabaseUrl}/functions/v1/twilio-gather?callId=${callId ?? ''}&agentId=${agentId ?? ''}`;
    const actionUrlEscaped = escapeXml(actionUrl);

    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Say voice="Polly.Danielle-Neural">${cleanText}</Say>
    <Gather input="speech dtmf" method="POST" action="${actionUrlEscaped}" speechTimeout="auto" timeout="6" actionOnEmptyResult="true" language="en-US" hints="yes, no, help, information, stop">
        <Say voice="Polly.Danielle-Neural">Is there anything else I can help you with?</Say>
    </Gather>
    <Say voice="Polly.Danielle-Neural">Thank you for calling. Goodbye!</Say>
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
    <Say voice="Polly.Danielle-Neural">I apologize, there was an error processing your request. Please try again later. Goodbye.</Say>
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
