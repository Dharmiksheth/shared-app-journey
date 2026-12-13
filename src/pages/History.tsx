import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Play, 
  Download, 
  FileText, 
  Search, 
  Filter,
  Calendar,
  Phone,
  Clock,
  User,
  Tag
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { CallTranscript, CallWithRelations } from "@/lib/api";
import { downloadTextFile, toCsv } from "@/lib/csv";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export default function History() {
  const { user } = useAuth();
  const [calls, setCalls] = useState<CallWithRelations[]>([]);
  const [transcripts, setTranscripts] = useState<CallTranscript[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCall, setSelectedCall] = useState<CallWithRelations | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterAgent, setFilterAgent] = useState("all");
  const [filterOutcome, setFilterOutcome] = useState("all");

  useEffect(() => {
    if (user) {
      loadCalls();
    }
  }, [user]);

  useEffect(() => {
    if (selectedCall) {
      loadTranscripts(selectedCall.id);
    }
  }, [selectedCall]);

  const loadCalls = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('calls')
        .select(`
          *,
          campaigns:campaign_id(name),
          agents:agent_id(name),
          contacts:contact_id(first_name, last_name, email, phone)
        `)
        .in('status', ['completed', 'failed', 'cancelled'])
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCalls((data as CallWithRelations[]) || []);
    } catch (error) {
      console.error('Error loading calls:', error);
      toast.error('Failed to load call history');
    } finally {
      setIsLoading(false);
    }
  };

  const loadTranscripts = async (callId: string) => {
    try {
      const { data, error } = await supabase
        .from('call_transcripts')
        .select('*')
        .eq('call_id', callId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setTranscripts(data || []);
    } catch (error) {
      console.error('Error loading transcripts:', error);
      toast.error('Failed to load transcripts');
    }
  };

  const getOutcomeColor = (outcome: string | null) => {
    switch (outcome) {
      case 'answered': return 'bg-success text-success-foreground';
      case 'completed': return 'bg-accent text-accent-foreground';
      case 'no_answer':
      case 'voicemail':
      case 'busy': return 'bg-muted text-muted-foreground';
      case 'failed': return 'bg-destructive text-destructive-foreground';
      default: return 'bg-secondary text-secondary-foreground';
    }
  };

  const agentNames = Array.from(
    new Set(calls.map(c => c.agents?.name).filter((name): name is string => Boolean(name)))
  );

  const handleExportHistory = () => {
    if (filteredCalls.length === 0) {
      toast.error('No calls to export');
      return;
    }

    const csv = toCsv(
      ['date', 'contact', 'phone', 'agent', 'campaign', 'duration_seconds', 'status', 'outcome'],
      filteredCalls.map(call => [
        call.created_at,
        call.contacts ? `${call.contacts.first_name} ${call.contacts.last_name ?? ''}`.trim() : 'Unknown',
        call.contacts?.phone ?? '',
        call.agents?.name ?? '',
        call.campaigns?.name ?? '',
        call.duration_seconds ?? 0,
        call.status ?? '',
        call.outcome ?? '',
      ])
    );
    downloadTextFile('call-history.csv', csv);
    toast.success(`Exported ${filteredCalls.length} call record(s)`);
  };

  const handleDownloadTranscript = (call: CallWithRelations) => {
    if (transcripts.length === 0) {
      toast.error('No transcript lines to download');
      return;
    }
    const content = transcripts
      .map(t => `[${t.speaker === 'agent' ? 'Agent' : 'Contact'}] ${t.content}`)
      .join('\n');
    downloadTextFile(`transcript-${call.id.slice(0, 8)}.txt`, content, 'text/plain;charset=utf-8;');
  };

  const filteredCalls = calls.filter(call => {
    const contactName = call.contacts ? `${call.contacts.first_name} ${call.contacts.last_name ?? ''}` : '';
    const agentName = call.agents?.name || '';
    const campaignName = call.campaigns?.name || '';
    const matchesSearch = contactName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (call.contacts?.phone || '').includes(searchTerm) ||
                         campaignName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesAgent = filterAgent === "all" || agentName === filterAgent;
    const matchesOutcome = filterOutcome === "all" || call.outcome === filterOutcome;

    return matchesSearch && matchesAgent && matchesOutcome;
  });

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="text-center py-8">Loading call history...</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground">Call History</h1>
        <p className="text-muted-foreground">Review past calls, recordings, and transcripts</p>
      </div>

      {/* Filters and Search */}
      <Card className="shadow-card">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by contact name, phone, or campaign..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <Select value={filterAgent} onValueChange={setFilterAgent}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filter by Agent" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Agents</SelectItem>
                {agentNames.map((agentName) => (
                  <SelectItem key={agentName} value={agentName}>
                    {agentName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filterOutcome} onValueChange={setFilterOutcome}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filter by Outcome" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Outcomes</SelectItem>
                <SelectItem value="answered">Answered</SelectItem>
                <SelectItem value="no_answer">No Answer</SelectItem>
                <SelectItem value="busy">Busy</SelectItem>
                <SelectItem value="voicemail">Voicemail</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
            
            <Button variant="outline" onClick={handleExportHistory}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Call History Table */}
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle>Call Records ({filteredCalls.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date & Time</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Agent</TableHead>
                <TableHead>Campaign</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Outcome</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCalls.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No call history found
                  </TableCell>
                </TableRow>
              ) : (
                filteredCalls.map((call) => (
                  <TableRow key={call.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <div className="font-medium">{new Date(call.created_at).toLocaleDateString()}</div>
                          <div className="text-sm text-muted-foreground">{new Date(call.created_at).toLocaleTimeString()}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">
                          {call.contacts ? `${call.contacts.first_name} ${call.contacts.last_name}` : 'Unknown'}
                        </div>
                        <div className="text-sm text-muted-foreground">{call.contacts?.phone || '-'}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        {call.agents?.name || 'Unknown'}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Tag className="h-4 w-4 text-muted-foreground" />
                        {call.campaigns?.name || call.campaign_id || '-'}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span className="font-mono">{Math.floor((call.duration_seconds || 0) / 60)}:{((call.duration_seconds || 0) % 60).toString().padStart(2, '0')}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getOutcomeColor(call.outcome || call.status)}>
                        {(call.outcome || call.status || 'unknown').replace('_', ' ')}
                      </Badge>
                    </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="ghost">
                        <Play className="h-4 w-4" />
                      </Button>
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button size="sm" variant="ghost" onClick={() => setSelectedCall(call)}>
                            <FileText className="h-4 w-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-4xl max-h-[80vh]">
                          <DialogHeader>
                            <DialogTitle>
                              Call Details - {call.contacts ? `${call.contacts.first_name} ${call.contacts.last_name}` : 'Unknown'}
                            </DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <h4 className="font-medium mb-2">Call Information</h4>
                                <div className="space-y-1 text-sm">
                                  <div><span className="text-muted-foreground">Date:</span> {new Date(call.created_at).toLocaleString()}</div>
                                  <div><span className="text-muted-foreground">Duration:</span> {Math.floor((call.duration_seconds || 0) / 60)}:{((call.duration_seconds || 0) % 60).toString().padStart(2, '0')}</div>
                                  <div><span className="text-muted-foreground">Agent:</span> {call.agents?.name || 'Unknown'}</div>
                                  <div><span className="text-muted-foreground">Status:</span> {call.status}</div>
                                </div>
                              </div>
                              <div>
                                <h4 className="font-medium mb-2">Contact Information</h4>
                                <div className="space-y-1 text-sm">
                                  <div><span className="text-muted-foreground">Name:</span> {call.contacts ? `${call.contacts.first_name} ${call.contacts.last_name}` : 'Unknown'}</div>
                                  <div><span className="text-muted-foreground">Phone:</span> {call.contacts?.phone || '-'}</div>
                                  <div><span className="text-muted-foreground">Outcome:</span> 
                                    <Badge className={`ml-2 ${getOutcomeColor(call.outcome || call.status)}`}>
                                      {(call.outcome || call.status || 'unknown').replace('_', ' ')}
                                    </Badge>
                                  </div>
                                </div>
                              </div>
                            </div>
                            
                            <div>
                              <h4 className="font-medium mb-2">Full Transcript</h4>
                              <ScrollArea className="h-64 w-full border border-border rounded p-4">
                                {transcripts.length === 0 ? (
                                  <p className="text-sm text-muted-foreground">No transcript available</p>
                                ) : (
                                  <div className="space-y-2">
                                    {transcripts.map((transcript, idx) => (
                                      <div key={idx} className="text-sm">
                                        <span className="font-medium">{transcript.speaker === 'agent' ? 'Agent' : 'Customer'}:</span> {transcript.content}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </ScrollArea>
                            </div>
                            
                            <div>
                              <h4 className="font-medium mb-2">Notes</h4>
                              <p className="text-sm text-muted-foreground bg-muted/30 p-3 rounded">{call.notes || 'No notes available'}</p>
                            </div>
                            
                            <div className="space-y-3">
                              {call.recording_url && call.recording_url.startsWith('http') && (
                                <div>
                                  <h4 className="font-medium mb-2 text-sm">Call Recording</h4>
                                  <audio controls className="w-full" src={call.recording_url} />
                                </div>
                              )}
                              <div className="flex gap-2">
                                <Button variant="outline" onClick={() => handleDownloadTranscript(call)}>
                                  <Download className="h-4 w-4 mr-2" />
                                  Download Transcript
                                </Button>
                              </div>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}