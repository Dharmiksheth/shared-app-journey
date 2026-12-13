import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Phone, Clock, User, Activity, Monitor, Eye } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { useRealtimeCall } from '@/hooks/useRealtimeCall';
import { AIConversationPanel } from '@/components/integrations/AIConversationPanel';
import { LiveTranscriptPanel } from '@/components/integrations/LiveTranscriptPanel';
import { CallControlPanel } from '@/components/integrations/CallControlPanel';
import { callAPI, type CallWithRelations } from '@/lib/api';
import { isActiveCallStatus } from '@/lib/constants';

export default function Monitoring() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [activeCalls, setActiveCalls] = useState<CallWithRelations[]>([]);
  const [selectedCall, setSelectedCall] = useState<CallWithRelations | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [monitoringDialog, setMonitoringDialog] = useState(false);

  const {
    activeCall,
    transcripts,
    isMonitoring,
    startMonitoring,
    addTranscript,
    transferCall,
    terminateCall,
    addNote
  } = useRealtimeCall(selectedCall?.id, user?.id);

  useEffect(() => {
    const fetchActiveCalls = async () => {
      if (!user) return;
      try {
        setIsLoading(true);
        const calls = await callAPI.getAll();
        const activeCallsFiltered = calls.filter(call => isActiveCallStatus(call.status));
        setActiveCalls(activeCallsFiltered);
      } catch (error) {
        console.error('Failed to fetch active calls:', error);
        toast({
          title: "Error",
          description: "Failed to load active calls",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchActiveCalls();
    const interval = setInterval(fetchActiveCalls, 30000);
    return () => clearInterval(interval);
  }, [user, toast]);

  const handleMonitorCall = async (call: CallWithRelations) => {
    setSelectedCall(call);
    setMonitoringDialog(true);
    if (user) {
      await startMonitoring(call.id);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Live Call Monitoring</h1>
        <div className="text-center py-8">Loading active calls...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Live Call Monitoring</h1>
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-green-500" />
          <span className="text-sm text-muted-foreground">
            {activeCalls.length} active calls
          </span>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Calls</CardTitle>
            <Phone className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeCalls.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monitoring</CardTitle>
            <Monitor className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isMonitoring ? 1 : 0}</div>
          </CardContent>
        </Card>
      </div>

      {/* Active Calls List */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Active Calls</h2>
        {activeCalls.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center">
              <p className="text-muted-foreground">No active calls at the moment</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {activeCalls.map((call) => (
              <Card key={call.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                        <User className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold">
                          {call.contacts
                            ? `${call.contacts.first_name} ${call.contacts.last_name ?? ''}`.trim()
                            : `Contact ${call.contact_id}`}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          Agent: {call.agents?.name || call.agent_id}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      <Badge variant="default">{call.status}</Badge>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleMonitorCall(call)}
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        Monitor
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Live Monitoring Dialog */}
      <Dialog open={monitoringDialog} onOpenChange={setMonitoringDialog}>
        <DialogContent className="max-w-7xl h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Monitor className="h-5 w-5" />
              Live Call Monitoring
            </DialogTitle>
          </DialogHeader>
          
          {selectedCall && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-full">
              <AIConversationPanel
                callId={selectedCall.id}
                agentId={selectedCall.agent_id}
                onTranscriptUpdate={addTranscript}
              />
              <LiveTranscriptPanel
                transcripts={transcripts}
                isLive={isMonitoring}
              />
              <CallControlPanel
                callId={selectedCall.id}
                callStatus={activeCall?.status || selectedCall.status || 'in_progress'}
                duration={activeCall?.duration_seconds ?? selectedCall.duration_seconds ?? undefined}
                onTransferCall={transferCall}
                onTerminateCall={terminateCall}
                onAddNote={addNote}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}