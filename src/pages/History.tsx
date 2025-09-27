import { useState } from "react";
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

const callHistoryData = [
  {
    id: 1,
    date: "2024-03-15",
    time: "14:23",
    contact: "John Smith",
    phone: "+1 (555) 123-4567",
    agent: "AI Agent 1",
    campaign: "Lead Generation Q4",
    duration: "05:34",
    outcome: "qualified",
    status: "completed",
    recording: "recording_001.mp3",
    transcript: "Hello John, this is Sarah from TechCorp. I wanted to follow up on your recent inquiry about our software solutions. I understand you're looking for a CRM system that can integrate with your existing tools...",
    notes: "Qualified lead, interested in enterprise package, scheduled demo for next week"
  },
  {
    id: 2,
    date: "2024-03-15",
    time: "13:45",
    contact: "Sarah Johnson",
    phone: "+1 (555) 987-6543",
    agent: "AI Agent 2",
    campaign: "Follow-up Campaign",
    duration: "03:12",
    outcome: "not_interested",
    status: "completed",
    recording: "recording_002.mp3",
    transcript: "Hi Sarah, thanks for taking my call. I understand you downloaded our whitepaper last week about data analytics solutions...",
    notes: "Not currently in market, budget constraints, follow up in Q2"
  },
  {
    id: 3,
    date: "2024-03-15",
    time: "12:30",
    contact: "Mike Davis",
    phone: "+1 (555) 456-7890",
    agent: "AI Agent 1",
    campaign: "Customer Support",
    duration: "08:45",
    outcome: "resolved",
    status: "completed",
    recording: "recording_003.mp3",
    transcript: "Hi Mike, I see you're experiencing some issues with the software. Let me walk through the troubleshooting steps...",
    notes: "Issue resolved, provided additional training resources"
  },
  {
    id: 4,
    date: "2024-03-15",
    time: "11:15",
    contact: "Emma Wilson",
    phone: "+1 (555) 234-5678",
    agent: "AI Agent 3",
    campaign: "Survey Campaign",
    duration: "02:28",
    outcome: "completed",
    status: "completed",
    recording: "recording_004.mp3",
    transcript: "Hi Emma, I'm calling to get your feedback on our recent service...",
    notes: "Survey completed, very satisfied customer, provided testimonial"
  }
];

export default function History() {
  const [selectedCall, setSelectedCall] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterAgent, setFilterAgent] = useState("all");
  const [filterOutcome, setFilterOutcome] = useState("all");

  const getOutcomeColor = (outcome: string) => {
    switch (outcome) {
      case 'qualified': return 'bg-success text-success-foreground';
      case 'resolved': return 'bg-success text-success-foreground';
      case 'completed': return 'bg-accent text-accent-foreground';
      case 'not_interested': return 'bg-muted text-muted-foreground';
      default: return 'bg-secondary text-secondary-foreground';
    }
  };

  const filteredCalls = callHistoryData.filter(call => {
    const matchesSearch = call.contact.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         call.phone.includes(searchTerm) ||
                         call.campaign.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesAgent = filterAgent === "all" || call.agent === filterAgent;
    const matchesOutcome = filterOutcome === "all" || call.outcome === filterOutcome;
    
    return matchesSearch && matchesAgent && matchesOutcome;
  });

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
                <SelectItem value="AI Agent 1">AI Agent 1</SelectItem>
                <SelectItem value="AI Agent 2">AI Agent 2</SelectItem>
                <SelectItem value="AI Agent 3">AI Agent 3</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={filterOutcome} onValueChange={setFilterOutcome}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filter by Outcome" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Outcomes</SelectItem>
                <SelectItem value="qualified">Qualified</SelectItem>
                <SelectItem value="not_interested">Not Interested</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>
            
            <Button variant="outline">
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
              {filteredCalls.map((call) => (
                <TableRow key={call.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <div className="font-medium">{call.date}</div>
                        <div className="text-sm text-muted-foreground">{call.time}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>
                      <div className="font-medium">{call.contact}</div>
                      <div className="text-sm text-muted-foreground">{call.phone}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      {call.agent}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Tag className="h-4 w-4 text-muted-foreground" />
                      {call.campaign}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="font-mono">{call.duration}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={getOutcomeColor(call.outcome)}>
                      {call.outcome.replace('_', ' ')}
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
                            <DialogTitle>Call Details - {call.contact}</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <h4 className="font-medium mb-2">Call Information</h4>
                                <div className="space-y-1 text-sm">
                                  <div><span className="text-muted-foreground">Date:</span> {call.date} {call.time}</div>
                                  <div><span className="text-muted-foreground">Duration:</span> {call.duration}</div>
                                  <div><span className="text-muted-foreground">Agent:</span> {call.agent}</div>
                                  <div><span className="text-muted-foreground">Campaign:</span> {call.campaign}</div>
                                </div>
                              </div>
                              <div>
                                <h4 className="font-medium mb-2">Contact Information</h4>
                                <div className="space-y-1 text-sm">
                                  <div><span className="text-muted-foreground">Name:</span> {call.contact}</div>
                                  <div><span className="text-muted-foreground">Phone:</span> {call.phone}</div>
                                  <div><span className="text-muted-foreground">Outcome:</span> 
                                    <Badge className={`ml-2 ${getOutcomeColor(call.outcome)}`}>
                                      {call.outcome.replace('_', ' ')}
                                    </Badge>
                                  </div>
                                </div>
                              </div>
                            </div>
                            
                            <div>
                              <h4 className="font-medium mb-2">Full Transcript</h4>
                              <ScrollArea className="h-64 w-full border border-border rounded p-4">
                                <p className="text-sm leading-relaxed">{call.transcript}</p>
                              </ScrollArea>
                            </div>
                            
                            <div>
                              <h4 className="font-medium mb-2">Notes</h4>
                              <p className="text-sm text-muted-foreground bg-muted/30 p-3 rounded">{call.notes}</p>
                            </div>
                            
                            <div className="flex gap-2">
                              <Button variant="outline">
                                <Play className="h-4 w-4 mr-2" />
                                Play Recording
                              </Button>
                              <Button variant="outline">
                                <Download className="h-4 w-4 mr-2" />
                                Download Transcript
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}