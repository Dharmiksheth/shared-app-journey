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
    const { callId, action, data } = await req.json();
    
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    );

    switch (action) {
      case 'start_monitoring':
        // Update call status to being monitored
        await supabase
          .from('calls')
          .update({ 
            status: 'monitoring',
            started_at: new Date().toISOString()
          })
          .eq('id', callId);
        break;

      case 'add_transcript':
        // Add real-time transcript
        await supabase
          .from('call_transcripts')
          .insert({
            call_id: callId,
            content: data.content,
            speaker: data.speaker,
            timestamp_offset: data.timestamp_offset || 0,
            confidence_score: data.confidence_score
          });
        break;

      case 'update_status':
        // Update call status
        await supabase
          .from('calls')
          .update({ 
            status: data.status,
            ...(data.status === 'completed' && { ended_at: new Date().toISOString() }),
            ...(data.duration_seconds && { duration_seconds: data.duration_seconds }),
            ...(data.outcome && { outcome: data.outcome }),
            ...(data.lead_score && { lead_score: data.lead_score }),
            ...(data.notes && { notes: data.notes })
          })
          .eq('id', callId);
        break;

      case 'add_note':
        // Add or update call notes
        const { data: currentCall } = await supabase
          .from('calls')
          .select('notes')
          .eq('id', callId)
          .single();
        
        const existingNotes = currentCall?.notes || '';
        const updatedNotes = existingNotes ? 
          `${existingNotes}\n\n[${new Date().toISOString()}] ${data.note}` : 
          `[${new Date().toISOString()}] ${data.note}`;

        await supabase
          .from('calls')
          .update({ notes: updatedNotes })
          .eq('id', callId);
        break;

      case 'transfer_call':
        // Handle call transfer (placeholder for Twilio integration)
        await supabase
          .from('calls')
          .update({ 
            status: 'transferred',
            notes: (data.notes || '') + `\n\nCall transferred to: ${data.transfer_to}`
          })
          .eq('id', callId);
        break;

      case 'terminate_call':
        // Terminate call
        await supabase
          .from('calls')
          .update({ 
            status: 'terminated',
            ended_at: new Date().toISOString(),
            outcome: data.reason || 'terminated_by_operator'
          })
          .eq('id', callId);
        break;

      default:
        throw new Error(`Unknown action: ${action}`);
    }

    // Record analytics
    await supabase
      .from('analytics')
      .insert({
        user_id: data.user_id,
        metric_name: `call_${action}`,
        metric_value: 1,
        dimensions: {
          call_id: callId,
          action: action,
          ...data.analytics_data
        }
      });

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error("Real-time monitor error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});