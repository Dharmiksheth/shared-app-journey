import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.58.0";
import { mapTwilioVoice } from "../_shared/voice.ts";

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

  let voice = mapTwilioVoice();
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
    const { data: agent } = agentId
      ? await supabase
          .from('agents')
          .select('knowledge_base, personality_settings, voice_settings, name, description')
          .eq('id', agentId)
          .single()
      : { data: null };
    // Same voice as the greeting in twilio-twiml, for every line of the call.
    voice = mapTwilioVoice((agent?.voice_settings as { voice_id?: string } | null)?.voice_id);
    const silence = Number(url.searchParams.get('silence') || '0');
    const gatherAction = (silent: number) =>
      escapeXml(`${supabaseUrl}/functions/v1/twilio-gather?callId=${callId ?? ''}&agentId=${agentId ?? ''}&silence=${silent}`);

    // Nobody spoke: ask once more, then say goodbye instead of looping forever on an empty reply.
    if (!contentStr) {
      const xml = silence >= 1
        ? `<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Say voice="${voice}">I am not hearing anything, so I will let you go. Thank you for your time. Goodbye!</Say>
    <Hangup/>
</Response>`
        : `<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Gather input="speech dtmf" method="POST" action="${gatherAction(silence + 1)}" speechTimeout="auto" timeout="6" actionOnEmptyResult="true" language="en-US">
        <Say voice="${voice}">Sorry, I did not catch that. Could you say that again?</Say>
    </Gather>
    <Say voice="${voice}">Thank you for your time. Goodbye!</Say>
    <Hangup/>
</Response>`;
      return new Response(xml, { headers: { ...corsHeaders, 'Content-Type': 'text/xml' } });
    }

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
    <Say voice="${voice}">Understood. I have removed your number from our calling list. Thank you and goodbye.</Say>
    <Hangup/>
</Response>`;

      return new Response(optOutTwiml, {
        headers: { ...corsHeaders, 'Content-Type': 'text/xml' },
      });
    }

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
    const agentName = agent?.name || 'an AI assistant';
    const systemPrompt = `You are ${agentName}, an outbound phone agent. You are on a live phone call.

RULES:
1. Reply to exactly what the caller just said or asked, in the first sentence. If they interrupted you or changed the topic, drop what you were saying and answer them.
2. Answer any question the caller asks. Use the KNOWLEDGE BASE below first and state the company name and services exactly as written there. For general questions that the knowledge base does not cover, answer briefly and correctly from general knowledge, then steer back to how we can help them.
3. If the caller asks who you are or which company you are from, say your name (${agentName}) and the company name from the knowledge base.
4. Sound like a relaxed, friendly person on the phone: contractions, short sentences, plain words. 1-2 sentences per reply, 3 only when the question needs it. No lists, no markdown, no emojis, no repeating the caller's words back.
5. Never say this is a test call or a demo. Never repeat your introduction.
6. Do not invent prices, timelines, client names or guarantees. For those, say the team will share exact details after a short scoping call, and offer to book it.
7. Use "${personality?.fallback_response || "I will have someone follow up with you on that."}" only when you cannot answer safely at all.
8. End most replies with one short question that moves the conversation forward.

ABOUT YOU: ${agent?.description || ''}

KNOWLEDGE BASE:
${(knowledgeBase || 'No knowledge base was provided.').slice(0, 12000)}`;

    const conversationMessages: { role: string; content: string }[] = [{ role: "system", content: systemPrompt }];
    // The caller's latest line was stored above, so the history already ends with it.
    (transcripts ?? []).forEach((t) => {
      conversationMessages.push({ role: t.speaker === 'agent' ? 'assistant' : 'user', content: t.content });
    });
    if (conversationMessages.length === 1 || conversationMessages[conversationMessages.length - 1].role !== 'user') {
      conversationMessages.push({ role: 'user', content: contentStr });
    }
    // Opening line is spoken from the TwiML, not stored, so make sure the history starts with a caller turn.
    if (conversationMessages[1]?.role === 'assistant') {
      conversationMessages.splice(1, 0, { role: 'user', content: '(The call was answered.)' });
    }

    const fallbackText =
      personality?.fallback_response || "I'm sorry, I'm having a little trouble right now. Someone from our team will follow up with you.";

    const isGemini = aiProvider.url.includes('generativelanguage');
    const askModel = async (model: string, withReasoningOff: boolean) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000); // Twilio trial accounts wait only 5 seconds for a webhook (15 on paid accounts)
      try {
        const body: Record<string, unknown> = { model, messages: conversationMessages, max_tokens: 250, temperature: 0.4 };
        // Gemini 2.5 "thinks" before answering, which adds long pauses on a phone call. Turn it off.
        if (isGemini && withReasoningOff) body.reasoning_effort = 'none';
        return await fetch(aiProvider.url, {
          method: "POST",
          headers: { Authorization: `Bearer ${aiProvider.apiKey}`, "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timer);
      }
    };

    let aiResponse: Response | null = null;
    let aiError = '';
    // Google retires model names; try the configured one, then Google's "latest" aliases.
    const modelsToTry = isGemini
      ? [aiProvider.model, 'gemini-3.5-flash-lite', 'gemini-flash-lite-latest', 'gemini-flash-latest'].filter((m, i, arr) => arr.indexOf(m) === i)
      : [aiProvider.model];
    try {
      for (const model of modelsToTry) {
        aiResponse = await askModel(model, true);
        if (aiResponse.status === 400) {
          // Some models reject reasoning_effort; try again without it.
          console.error('AI 400 with reasoning_effort:', model, (await aiResponse.text()).slice(0, 200));
          aiResponse = await askModel(model, false);
        }
        if (aiResponse.ok) break;
        if (![400, 404].includes(aiResponse.status)) break; // key/quota problems will not be fixed by another model
        console.error('AI model rejected, trying next:', model, aiResponse.status);
        if (model !== modelsToTry[modelsToTry.length - 1]) await aiResponse.text();
      }
    } catch (error) {
      aiError = `AI request failed or timed out: ${error instanceof Error ? error.message : String(error)}`;
      console.error(aiError);
    }

    let aiText = fallbackText;
    if (aiResponse && aiResponse.ok) {
      const aiData = await aiResponse.json();
      aiText = (aiData.choices?.[0]?.message?.content || '').replace(/[*_#`]/g, '').replace(/\s+/g, ' ').trim() || "I understand. How else can I help you?";
    } else if (aiResponse) {
      aiError = `AI API error ${aiResponse.status} (${aiProvider.model}): ${(await aiResponse.text()).slice(0, 300)}`;
      console.error(aiError);
    }
    // Make the reason visible in the app: Calls > notes.
    if (aiError && callId) {
      await supabase.from('calls').update({ notes: aiError.slice(0, 500) }).eq('id', callId);
    }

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
    const actionUrl = `${supabaseUrl}/functions/v1/twilio-gather?callId=${callId ?? ''}&agentId=${agentId ?? ''}&silence=0`;
    const actionUrlEscaped = escapeXml(actionUrl);

    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Gather input="speech dtmf" method="POST" action="${actionUrlEscaped}" speechTimeout="auto" timeout="6" actionOnEmptyResult="true" language="en-US" hints="yes, no, services, company, price, quote, email, stop">
        <Say voice="${voice}">${cleanText}</Say>
    </Gather>
    <Say voice="${voice}">Thank you for your time. Goodbye!</Say>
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
    <Say voice="${voice}">I apologize, there was an error processing your request. Please try again later. Goodbye.</Say>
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
