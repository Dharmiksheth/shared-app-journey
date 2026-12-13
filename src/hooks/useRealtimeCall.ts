import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { realtimeService, callMonitorService, type CallStatusUpdateData } from '@/lib/integrations';
import type { Call, CallTranscript } from '@/lib/api';
import { useToast } from '@/components/ui/use-toast';

export function useRealtimeCall(callId?: string, userId?: string) {
  const [activeCall, setActiveCall] = useState<Call | null>(null);
  const [transcripts, setTranscripts] = useState<CallTranscript[]>([]);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const monitoringStartedAtRef = useRef<number>(Date.now());
  const { toast } = useToast();

  // Subscribe to call updates
  useEffect(() => {
    if (!userId) return;

    const channel = realtimeService.subscribeToCalls(userId, (payload) => {
      if (payload.eventType === 'UPDATE' && payload.new.id === callId) {
        setActiveCall(payload.new);

        if (payload.old && 'status' in payload.old && payload.old.status !== payload.new.status) {
          toast({
            title: "Call Status Updated",
            description: `Call is now ${payload.new.status}`,
          });
        }
      }
    });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, callId, toast]);

  // Subscribe to transcript updates
  useEffect(() => {
    if (!callId) {
      setTranscripts([]);
      return;
    }

    const channel = realtimeService.subscribeToTranscripts(callId, (payload) => {
      if (payload.eventType === 'INSERT') {
        setTranscripts(prev =>
          prev.some(item => item.id === payload.new.id) ? prev : [...prev, payload.new]
        );
      }
    });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [callId]);

  const startMonitoring = useCallback(async (callIdToMonitor: string) => {
    if (!userId) return;

    try {
      setIsMonitoring(true);
      monitoringStartedAtRef.current = Date.now();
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

  const addTranscript = useCallback(async (content: string, speaker: 'user' | 'agent' | 'contact') => {
    if (!callId) return;

    try {
      const offsetSeconds = Math.max(
        0,
        Math.round((Date.now() - monitoringStartedAtRef.current) / 1000)
      );
      await callMonitorService.addTranscript(callId, content, speaker, offsetSeconds);
    } catch (error) {
      console.error('Failed to add transcript:', error);
    }
  }, [callId]);

  const updateCallStatus = useCallback(async (status: string, additionalData: CallStatusUpdateData = {}) => {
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
