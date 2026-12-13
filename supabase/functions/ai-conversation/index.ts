import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.58.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function resolveAiProvider(): { url: string; apiKey: string; model: string } {
  const geminiKey = Deno.env.get("GEMINI_API_KEY");
  if (geminiKey) {
    return {
      url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      apiKey: geminiKey,
      model: Deno.env.get("GEMINI_MODEL") || "gemini-3.5-flash-lite",
    };
  }

  const openaiKey = Deno.env.get("OPENAI_API_KEY");
  if (openaiKey) {
    return {
      url: "https://api.openai.com/v1/chat/completions",
      apiKey: openaiKey,
      model: "gpt-4o-mini",
    };
  }

  throw new Error("Configure GEMINI_API_KEY or OPENAI_API_KEY in Supabase secrets");
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, callId, agentId } = await req.json();

    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: "messages array is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiProvider = resolveAiProvider();

    const authHeader = req.headers.get('Authorization');
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      authHeader ? { global: { headers: { Authorization: authHeader } } } : undefined
    );

    const { data: agent } = agentId
      ? await supabase.from('agents').select('*').eq('id', agentId).single()
      : { data: null };

    let systemPrompt = "You are a helpful AI calling agent for InfoTech companies. You conduct natural, professional phone conversations with prospects and customers.";

    if (agent) {
      systemPrompt = `You are ${agent.name}, an AI calling agent. ${agent.description || ''}

      Personality settings: ${JSON.stringify(agent.personality_settings)}

      Knowledge base: ${agent.knowledge_base || ''}

      Conduct natural, professional conversations. Keep responses conversational and appropriate for phone calls.`;
    }

    const response = await fetch(aiProvider.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${aiProvider.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: aiProvider.model,
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limits exceeded, please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI provider error:", response.status, errorText);
      return new Response(JSON.stringify({ error: "AI provider error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (callId) {
      await supabase
        .from('calls')
        .update({
          status: 'in_progress',
          started_at: new Date().toISOString()
        })
        .eq('id', callId);
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });

  } catch (error) {
    console.error("AI conversation error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
