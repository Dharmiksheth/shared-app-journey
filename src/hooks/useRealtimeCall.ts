import { useState, useEffect, useCallback } from 'react';
import { realtimeService, callMonitorService } from '@/lib/integrations';
import { useToast } from '@/components/ui/use-toast';

interface CallData {
  id: string;
  status: string;
  started_at?: string;
  ended_at?: string;
  duration_seconds?: number;
  contact_id: string;
  agent_id: string;
  campaign_id?: string;
  outcome?: string;
  lead_score?: number;
  notes?: string;
  recording_url?: string;
}

interface TranscriptData {
  id: string;
  call_id: string;
  content: string;
  speaker: string;
  timestamp_offset: number;
  confidence_score?: number;
  created_at: string;
}

export function useRealtimeCall(callId?: string, userId?: string) {
  const [activeCall, setActiveCall] = useState<CallData | null>(null);
  const [transcripts, setTranscripts] = useState<TranscriptData[]>([]);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const { toast } = useToast();

  // Subscribe to call updates
  useEffect(() => {
    if (!userId) return;

    const channel = realtimeService.subscribeToCalls(userId, (payload) => {
      console.log('Call update received:', payload);
      
      if (payload.eventType === 'UPDATE' && payload.new.id === callId) {
        setActiveCall(payload.new);
        
        // Show status updates as toasts
        if (payload.old.status !== payload.new.status) {
          toast({
            title: "Call Status Updated",
            description: `Call is now ${payload.new.status}`,
          });
        }
      }
    });

    return () => {
      channel.unsubscribe();
    };
  }, [userId, callId, toast]);

  // Subscribe to transcript updates
  useEffect(() => {
    if (!callId) return;

    const channel = realtimeService.subscribeToTranscripts(callId, (payload) => {
      console.log('Transcript update received:', payload);
      
      if (payload.eventType === 'INSERT') {
        setTranscripts(prev => [...prev, payload.new]);
      }
    });

    return () => {
      channel.unsubscribe();
    };
  }, [callId]);

  const startMonitoring = useCallback(async (callIdToMonitor: string) => {
    if (!userId) return;
    
    try {
      setIsMonitoring(true);
      await callMonitorService.startMonitoring(callIdToMonitor, userId);
      toast({
        title: "Monitoring Started",
        description: "Real-time call monitoring is now active",
      });
    } catch (error) {
      console.error('Failed to start monitoring:', error);
      toast({
        title: "Error",
        description: "Failed to start call monitoring",
        variant: "destructive",
      });
      setIsMonitoring(false);
    }
  }, [userId, toast]);

  const addTranscript = useCallback(async (content: string, speaker: 'user' | 'agent') => {
    if (!callId) return;
    
    try {
      await callMonitorService.addTranscript(
        callId, 
        content, 
        speaker, 
        Date.now() / 1000
      );
    } catch (error) {
      console.error('Failed to add transcript:', error);
    }
  }, [callId]);

  const updateCallStatus = useCallback(async (status: string, additionalData: any = {}) => {
    if (!callId || !userId) return;
    
    try {
      await callMonitorService.updateCallStatus(callId, status, {
        ...additionalData,
        user_id: userId
      });
    } catch (error) {
      console.error('Failed to update call status:', error);
      toast({
        title: "Error",
        description: "Failed to update call status",
        variant: "destructive",
      });
    }
  }, [callId, userId, toast]);

  const addNote = useCallback(async (note: string) => {
    if (!callId || !userId) return;
    
    try {
      await callMonitorService.addNote(callId, note, userId);
      toast({
        title: "Note Added",
        description: "Call note has been saved",
      });
    } catch (error) {
      console.error('Failed to add note:', error);
      toast({
        title: "Error",
        description: "Failed to add note",
        variant: "destructive",
      });
    }
  }, [callId, userId, toast]);

  const transferCall = useCallback(async (transferTo: string) => {
    if (!callId || !userId) return;
    
    try {
      await callMonitorService.transferCall(callId, transferTo, userId);
      toast({
        title: "Call Transferred",
        description: `Call transferred to ${transferTo}`,
      });
    } catch (error) {
      console.error('Failed to transfer call:', error);
      toast({
        title: "Error",
        description: "Failed to transfer call",
        variant: "destructive",
      });
    }
  }, [callId, userId, toast]);

  const terminateCall = useCallback(async (reason: string) => {
    if (!callId || !userId) return;
    
    try {
      await callMonitorService.terminateCall(callId, reason, userId);
      setIsMonitoring(false);
      toast({
        title: "Call Terminated",
        description: "Call has been terminated",
      });
    } catch (error) {
      console.error('Failed to terminate call:', error);
      toast({
        title: "Error",
        description: "Failed to terminate call",
        variant: "destructive",
      });
    }
  }, [callId, userId, toast]);

  return {
    activeCall,
    transcripts,
    isMonitoring,
    startMonitoring,
    addTranscript,
    updateCallStatus,
    addNote,
    transferCall,
    terminateCall
  };
}