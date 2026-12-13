import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.58.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const VALID_CALL_STATUSES = new Set([
  'scheduled',
  'in_progress',
  'completed',
  'failed',
  'cancelled',
]);

const VALID_OUTCOMES = new Set([
  'answered',
  'no_answer',
  'busy',
  'voicemail',
  'failed',
]);

function normalizeStatus(status?: string): string {
  if (!status) return 'in_progress';
  if (status === 'in-progress' || status === 'monitoring' || status === 'connecting') {
    return 'in_progress';
  }
  return VALID_CALL_STATUSES.has(status) ? status : 'in_progress';
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { callId, action, data = {} } = await req.json();

    if (!callId || !action) {
      return new Response(JSON.stringify({ error: 'callId and action are required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const authHeader = req.headers.get('Authorization');
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      authHeader ? { global: { headers: { Authorization: authHeader } } } : undefined
    );

    const { data: { user } } = await supabase.auth.getUser();
    const resolvedUserId = user?.id ?? data.user_id;

    switch (action) {
      case 'start_monitoring': {
        const { error } = await supabase
          .from('calls')
          .update({
            status: 'in_progress',
            started_at: new Date().toISOString()
          })
          .eq('id', callId);
        if (error) throw error;
        break;
      }

      case 'add_transcript': {
        const speaker = data.speaker === 'agent' ? 'agent' : 'contact';
        const timestampOffset = Math.max(0, Math.round(Number(data.timestamp_offset) || 0));
        const { error } = await supabase
          .from('call_transcripts')
          .insert({
            call_id: callId,
            content: data.content,
            speaker,
            timestamp_offset: timestampOffset,
            confidence_score: data.confidence_score
          });
        if (error) throw error;
        break;
      }

      case 'update_status': {
        const nextStatus = normalizeStatus(data.status);
        const outcome = data.outcome && VALID_OUTCOMES.has(data.outcome) ? data.outcome : undefined;
        const { error } = await supabase
          .from('calls')
          .update({
            status: nextStatus,
            ...(nextStatus === 'completed' && { ended_at: new Date().toISOString() }),
            ...(data.duration_seconds !== undefined && { duration_seconds: data.duration_seconds }),
            ...(outcome && { outcome }),
            ...(data.lead_score !== undefined && { lead_score: data.lead_score }),
            ...(data.notes && { notes: data.notes })
          })
          .eq('id', callId);
        if (error) throw error;
        break;
      }

      case 'add_note': {
        const { data: currentCall } = await supabase
          .from('calls')
          .select('notes')
          .eq('id', callId)
          .single();

        const existingNotes = currentCall?.notes || '';
        const updatedNotes = existingNotes
          ? `${existingNotes}\n\n[${new Date().toISOString()}] ${data.note}`
          : `[${new Date().toISOString()}] ${data.note}`;

        const { error } = await supabase
          .from('calls')
          .update({ notes: updatedNotes })
          .eq('id', callId);
        if (error) throw error;
        break;
      }

      case 'transfer_call': {
        const { data: currentCall } = await supabase
          .from('calls')
          .select('notes')
          .eq('id', callId)
          .single();

        const existingNotes = data.notes || currentCall?.notes || '';
        const transferNote = `[${new Date().toISOString()}] Call transferred to: ${data.transfer_to}`;
        const { error } = await supabase
          .from('calls')
          .update({
            status: 'in_progress',
            notes: existingNotes ? `${existingNotes}\n\n${transferNote}` : transferNote
          })
          .eq('id', callId);
        if (error) throw error;
        break;
      }

      case 'terminate_call': {
        const { data: currentCall } = await supabase
          .from('calls')
          .select('notes')
          .eq('id', callId)
          .single();

        const existingNotes = currentCall?.notes || '';
        const reasonNote = `[${new Date().toISOString()}] Terminated: ${data.reason || 'terminated_by_operator'}`;
        const { error } = await supabase
          .from('calls')
          .update({
            status: 'cancelled',
            ended_at: new Date().toISOString(),
            outcome: 'failed',
            notes: existingNotes ? `${existingNotes}\n\n${reasonNote}` : reasonNote
          })
          .eq('id', callId);
        if (error) throw error;
        break;
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }

    if (resolvedUserId) {
      await supabase
        .from('analytics')
        .insert({
          user_id: resolvedUserId,
          metric_name: `call_${action}`,
          metric_value: 1,
          dimensions: {
            call_id: callId,
            action,
            ...(data.analytics_data ?? {})
          }
        });
    }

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
