import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Phone, Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface TestCallDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agentId: string;
  agentName: string;
}

export function TestCallDialog({ open, onOpenChange, agentId, agentName }: TestCallDialogProps) {
  const { user } = useAuth();
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isInitiating, setIsInitiating] = useState(false);

  const handleInitiateCall = async () => {
    if (!phoneNumber) {
      toast.error("Please enter a phone number");
      return;
    }

    // Validate phone number format (basic E.164 validation)
    if (!/^\+[1-9]\d{1,14}$/.test(phoneNumber)) {
      toast.error("Please enter a valid phone number in E.164 format (e.g., +14155552671)");
      return;
    }

    setIsInitiating(true);

    try {
      // Create a test contact
      const { data: contact, error: contactError } = await supabase
        .from('contacts')
        .insert({
          first_name: 'Test',
          last_name: 'Call',
          phone: phoneNumber,
          user_id: user?.id,
          status: 'active'
        })
        .select()
        .single();

      if (contactError) throw contactError;

      // Create a call record
      const { data: call, error: callError } = await supabase
        .from('calls')
        .insert({
          contact_id: contact.id,
          agent_id: agentId,
          user_id: user?.id,
          status: 'scheduled',
          scheduled_at: new Date().toISOString()
        })
        .select()
        .single();

      if (callError) throw callError;

      // Initiate the call via Twilio
      const { data, error } = await supabase.functions.invoke('twilio-call', {
        body: {
          action: 'initiate_call',
          callId: call.id,
          contactPhone: phoneNumber,
          agentId: agentId
        }
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      toast.success(`Call initiated to ${phoneNumber}!`, {
        description: "The AI agent will call this number shortly."
      });

      onOpenChange(false);
      setPhoneNumber("");
    } catch (error) {
      console.error("Error initiating call:", error);
      toast.error("Failed to initiate call", {
        description: error instanceof Error ? error.message : "Unknown error"
      });
    } finally {
      setIsInitiating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Test Call with {agentName}</DialogTitle>
          <DialogDescription>
            Enter a phone number to receive a test call from this AI agent. Make sure to include the country code (e.g., +1 for US).
          </DialogDescription>
        </DialogHeader>

        <Alert className="border-amber-200 bg-amber-50 dark:bg-amber-950 dark:border-amber-800">
          <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-500" />
          <AlertTitle className="text-amber-900 dark:text-amber-100">Twilio Trial Account</AlertTitle>
          <AlertDescription className="text-amber-800 dark:text-amber-200">
            Recipients will hear: "You have a call from a Twilio trial account. Press any key to accept." 
            This is normal for trial accounts and will be removed when you upgrade to a paid Twilio account.
          </AlertDescription>
        </Alert>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number</Label>
            <Input
              id="phone"
              placeholder="+14155552671"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              disabled={isInitiating}
            />
            <p className="text-xs text-muted-foreground">
              Format: +[country code][number] (E.164 format)
            </p>
          </div>

          <Button
            onClick={handleInitiateCall}
            disabled={isInitiating || !phoneNumber}
            className="w-full"
          >
            {isInitiating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Initiating Call...
              </>
            ) : (
              <>
                <Phone className="w-4 h-4 mr-2" />
                Initiate Test Call
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
