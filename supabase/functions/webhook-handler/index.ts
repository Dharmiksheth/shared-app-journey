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
    const { source, event_type, data } = await req.json();
    
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    );

    console.log(`Webhook received: ${source} - ${event_type}`, data);

    switch (source) {
      case 'twilio':
        await handleTwilioWebhook(supabase, event_type, data);
        break;
      
      case 'crm':
        await handleCRMWebhook(supabase, event_type, data);
        break;
      
      case 'calendar':
        await handleCalendarWebhook(supabase, event_type, data);
        break;
      
      default:
        console.log(`Unknown webhook source: ${source}`);
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error("Webhook handler error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

async function handleTwilioWebhook(supabase: any, eventType: string, data: any) {
  switch (eventType) {
    case 'call.started':
      await supabase
        .from('calls')
        .update({
          status: 'in-progress',
          started_at: new Date().toISOString()
        })
        .eq('id', data.call_id);
      break;

    case 'call.completed':
      await supabase
        .from('calls')
        .update({
          status: 'completed',
          ended_at: new Date().toISOString(),
          duration_seconds: data.duration,
          recording_url: data.recording_url
        })
        .eq('id', data.call_id);
      break;

    case 'call.failed':
      await supabase
        .from('calls')
        .update({
          status: 'failed',
          ended_at: new Date().toISOString(),
          outcome: data.error_message
        })
        .eq('id', data.call_id);
      break;
  }
}

async function handleCRMWebhook(supabase: any, eventType: string, data: any) {
  switch (eventType) {
    case 'contact.updated':
      // Sync contact data from CRM
      await supabase
        .from('contacts')
        .update({
          email: data.email,
          phone: data.phone,
          company: data.company,
          custom_fields: data.custom_fields,
          updated_at: new Date().toISOString()
        })
        .eq('id', data.contact_id);
      break;

    case 'lead.qualified':
      // Update lead score based on CRM qualification
      await supabase
        .from('calls')
        .update({
          lead_score: data.score,
          outcome: 'qualified'
        })
        .eq('contact_id', data.contact_id)
        .eq('status', 'completed');
      break;
  }
}

async function handleCalendarWebhook(supabase: any, eventType: string, data: any) {
  switch (eventType) {
    case 'appointment.scheduled':
      // Create new call record from calendar appointment
      await supabase
        .from('calls')
        .insert({
          contact_id: data.contact_id,
          agent_id: data.agent_id,
          campaign_id: data.campaign_id,
          scheduled_at: data.scheduled_time,
          status: 'scheduled',
          user_id: data.user_id
        });
      break;

    case 'appointment.cancelled':
      // Update call status
      await supabase
        .from('calls')
        .update({
          status: 'cancelled',
          outcome: 'appointment_cancelled'
        })
        .eq('id', data.call_id);
      break;
  }
}