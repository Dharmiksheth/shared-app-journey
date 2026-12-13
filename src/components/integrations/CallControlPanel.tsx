import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { 
  Phone, 
  PhoneOff, 
  UserPlus, 
  StickyNote, 
  AlertTriangle,
  Timer,
  Volume2
} from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { isActiveCallStatus } from '@/lib/constants';

interface CallControlPanelProps {
  callId: string;
  callStatus: string;
  duration?: number;
  onTransferCall: (transferTo: string) => void;
  onTerminateCall: (reason: string) => void;
  onAddNote: (note: string) => void;
}

export function CallControlPanel({
  callId,
  callStatus,
  duration = 0,
  onTransferCall,
  onTerminateCall,
  onAddNote
}: CallControlPanelProps) {
  const [transferTo, setTransferTo] = useState('');
  const [note, setNote] = useState('');
  const [isTransferring, setIsTransferring] = useState(false);
  const [isTerminating, setIsTerminating] = useState(false);
  const { toast } = useToast();

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const getStatusColor = (status: string) => {
    if (isActiveCallStatus(status)) return 'default';
    switch (status) {
      case 'completed':
        return 'secondary';
      case 'failed':
      case 'cancelled':
      case 'terminated':
        return 'destructive';
      case 'scheduled':
        return 'outline';
      default:
        return 'secondary';
    }
  };

  const handleTransfer = async () => {
    if (!transferTo.trim()) {
      toast({
        title: "Error",
        description: "Please enter a transfer destination",
        variant: "destructive",
      });
      return;
    }

    setIsTransferring(true);
    try {
      await onTransferCall(transferTo.trim());
      setTransferTo('');
    } catch (error) {
      console.error('Transfer failed:', error);
    } finally {
      setIsTransferring(false);
    }
  };

  const handleTerminate = async (reason: string) => {
    setIsTerminating(true);
    try {
      await onTerminateCall(reason);
    } catch (error) {
      console.error('Termination failed:', error);
    } finally {
      setIsTerminating(false);
    }
  };

  const handleAddNote = async () => {
    if (!note.trim()) return;

    try {
      await onAddNote(note.trim());
      setNote('');
      toast({
        title: "Note Added",
        description: "Your note has been saved to the call record",
      });
    } catch (error) {
      console.error('Add note failed:', error);
    }
  };

  const canControl = isActiveCallStatus(callStatus);

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Phone className="h-5 w-5" />
            Call Controls
          </div>
          <Badge variant={getStatusColor(callStatus)}>
            {callStatus.replace(/[_-]/g, ' ').toUpperCase()}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Call Status Info */}
        <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
          <div className="flex items-center gap-2">
            <Timer className="h-4 w-4" />
            <span className="text-sm font-medium">Duration</span>
          </div>
          <span className="text-lg font-mono">{formatDuration(duration)}</span>
        </div>

        {/* Transfer Controls */}
        {canControl && (
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <UserPlus className="h-4 w-4" />
              Transfer Call
            </label>
            <div className="flex gap-2">
              <Input
                placeholder="Enter phone number or extension"
                value={transferTo}
                onChange={(e) => setTransferTo(e.target.value)}
                disabled={isTransferring}
              />
              <Button 
                onClick={handleTransfer}
                disabled={!transferTo.trim() || isTransferring}
                variant="outline"
              >
                Transfer
              </Button>
            </div>
          </div>
        )}

        {/* Quick Notes */}
        <div className="space-y-2">
          <label className="text-sm font-medium flex items-center gap-2">
            <StickyNote className="h-4 w-4" />
            Add Note
          </label>
          <Textarea
            placeholder="Enter call notes..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
          />
          <Button 
            onClick={handleAddNote}
            disabled={!note.trim()}
            variant="outline"
            size="sm"
            className="w-full"
          >
            Add Note
          </Button>
        </div>

        {/* Terminate Controls */}
        {canControl && (
          <div className="space-y-2 pt-4 border-t">
            <label className="text-sm font-medium text-destructive flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Emergency Controls
            </label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                onClick={() => handleTerminate('technical_issue')}
                disabled={isTerminating}
                variant="destructive"
                size="sm"
              >
                <PhoneOff className="h-4 w-4 mr-1" />
                Technical Issue
              </Button>
              <Button
                onClick={() => handleTerminate('inappropriate_content')}
                disabled={isTerminating}
                variant="destructive"
                size="sm"
              >
                <AlertTriangle className="h-4 w-4 mr-1" />
                Inappropriate
              </Button>
            </div>
            <Button
              onClick={() => handleTerminate('operator_intervention')}
              disabled={isTerminating}
              variant="destructive"
              size="sm"
              className="w-full"
            >
              End Call Now
            </Button>
          </div>
        )}

        {/* Audio Controls Placeholder */}
        <div className="space-y-2 pt-4 border-t">
          <label className="text-sm font-medium flex items-center gap-2">
            <Volume2 className="h-4 w-4" />
            Audio Controls
          </label>
          <div className="text-xs text-muted-foreground p-2 bg-muted rounded">
            Audio controls will be available when voice integration is active
          </div>
        </div>
      </CardContent>
    </Card>
  );
}