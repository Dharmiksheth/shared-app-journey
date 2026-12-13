import { supabase } from "@/integrations/supabase/client";
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";
import type { AnalyticsRecord, Call, CallTranscript } from "@/lib/api";
import { normalizeTranscriptSpeaker } from "@/lib/constants";

export interface ConversationMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface CallStatusUpdateData {
  duration_seconds?: number;
  outcome?: string;
  lead_score?: number;
  notes?: string;
  user_id?: string;
}

// AI Conversation Integration
export const aiConversationService = {
  async startConversation(callId: string, agentId: string, initialMessage: string) {
    const response = await supabase.functions.invoke('ai-conversation', {
      body: {
        callId,
        agentId,
        messages: [{ role: 'user', content: initialMessage }],
        type: 'conversation'
      }
    });

    if (response.error) {
      throw new Error(response.error.message);
    }

    return response.data;
  },

  async streamConversation(callId: string, agentId: string, messages: ConversationMessage[]) {
    const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-conversation`;
    const { data: { session } } = await supabase.auth.getSession();
    const authToken = session?.access_token ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

    const response = await fetch(CHAT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        'Authorization': `Bearer ${authToken}`,
      },
      body: JSON.stringify({ callId, agentId, messages }),
    });

    if (!response.ok || !response.body) {
      const errText = await response.text().catch(() => '');
      throw new Error(errText || 'Failed to start AI conversation stream');
    }

    return response.body;
  }
};

// Real-time Call Monitoring
export const callMonitorService = {
  async startMonitoring(callId: string, userId: string) {
    const { data, error } = await supabase.functions.invoke('realtime-call-monitor', {
      body: {
        callId,
        action: 'start_monitoring',
        data: { user_id: userId }
      }
    });

    if (error) throw new Error(error.message);
    return data;
  },

  async addTranscript(
    callId: string,
    content: string,
    speaker: 'user' | 'agent' | 'contact',
    timestampOffset = 0
  ) {
    const { data, error } = await supabase.functions.invoke('realtime-call-monitor', {
      body: {
        callId,
        action: 'add_transcript',
        data: {
          content,
          speaker: normalizeTranscriptSpeaker(speaker),
          timestamp_offset: Math.max(0, Math.round(timestampOffset)),
          confidence_score: 0.95
        }
      }
    });

    if (error) throw new Error(error.message);
    return data;
  },

  async updateCallStatus(callId: string, status: string, data: CallStatusUpdateData = {}) {
    const { data: result, error } = await supabase.functions.invoke('realtime-call-monitor', {
      body: {
        callId,
        action: 'update_status',
        data: { status, ...data }
      }
    });

    if (error) throw new Error(error.message);
    return result;
  },

  async addNote(callId: string, note: string, userId: string) {
    const { data, error } = await supabase.functions.invoke('realtime-call-monitor', {
      body: {
        callId,
        action: 'add_note',
        data: { note, user_id: userId }
      }
    });

    if (error) throw new Error(error.message);
    return data;
  },

  async transferCall(callId: string, transferTo: string, userId: string) {
    const { data, error } = await supabase.functions.invoke('realtime-call-monitor', {
      body: {
        callId,
        action: 'transfer_call',
        data: { transfer_to: transferTo, user_id: userId }
      }
    });

    if (error) throw new Error(error.message);
    return data;
  },

  async terminateCall(callId: string, reason: string, userId: string) {
    const { data, error } = await supabase.functions.invoke('realtime-call-monitor', {
      body: {
        callId,
        action: 'terminate_call',
        data: { reason, user_id: userId }
      }
    });

    if (error) throw new Error(error.message);
    return data;
  }
};

// Text-to-Speech Integration
export const textToSpeechService = {
  async generateSpeech(text: string, voice = 'alloy', format = 'mp3') {
    const { data, error } = await supabase.functions.invoke('text-to-speech', {
      body: { text, voice, format }
    });

    if (error) throw new Error(error.message);
    return data;
  },

  async playAudio(base64Audio: string, format = 'mp3') {
    const audio = new Audio(`data:audio/${format};base64,${base64Audio}`);
    await audio.play();
    return audio;
  }
};

// Speech-to-Text Integration
export const speechToTextService = {
  async transcribeAudio(audioBase64: string, format = 'webm') {
    const { data, error } = await supabase.functions.invoke('speech-to-text', {
      body: { audio: audioBase64, format }
    });

    if (error) throw new Error(error.message);
    return data;
  }
};

// Real-time subscriptions for live updates
export const realtimeService = {
  subscribeToCalls(
    userId: string,
    onUpdate: (payload: RealtimePostgresChangesPayload<Call>) => void
  ) {
    return supabase
      .channel(`calls-changes-${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'calls',
          filter: `user_id=eq.${userId}`
        },
        onUpdate
      )
      .subscribe();
  },

  subscribeToTranscripts(
    callId: string,
    onUpdate: (payload: RealtimePostgresChangesPayload<CallTranscript>) => void
  ) {
    return supabase
      .channel(`transcripts-changes-${callId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'call_transcripts',
          filter: `call_id=eq.${callId}`
        },
        onUpdate
      )
      .subscribe();
  },

  subscribeToAnalytics(
    userId: string,
    onUpdate: (payload: RealtimePostgresChangesPayload<AnalyticsRecord>) => void
  ) {
    return supabase
      .channel(`analytics-changes-${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'analytics',
          filter: `user_id=eq.${userId}`
        },
        onUpdate
      )
      .subscribe();
  }
};

// CRM Integration helpers
export const crmIntegrationService = {
  async syncContact(contactId: string, crmData: Record<string, unknown>) {
    const { data, error } = await supabase.functions.invoke('webhook-handler', {
      body: {
        source: 'crm',
        event_type: 'contact.updated',
        data: { contact_id: contactId, ...crmData }
      }
    });

    if (error) throw new Error(error.message);
    return data;
  },

  async updateLeadScore(contactId: string, score: number) {
    const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
    const { data, error } = await supabase
      .from('calls')
      .update({ lead_score: clampedScore })
      .eq('contact_id', contactId)
      .select();

    if (error) throw new Error(error.message);
    return data;
  }
};

// Calendar Integration helpers
export const calendarIntegrationService = {
  async scheduleCall(contactId: string, agentId: string, scheduledTime: string, userId: string) {
    const { data, error } = await supabase
      .from('calls')
      .insert({
        contact_id: contactId,
        agent_id: agentId,
        scheduled_at: scheduledTime,
        status: 'scheduled',
        user_id: userId
      })
      .select();

    if (error) throw new Error(error.message);
    return data;
  }
};
