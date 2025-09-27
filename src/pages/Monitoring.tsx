import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { 
  Phone, 
  PhoneOff, 
  Pause, 
  Play, 
  MessageSquare, 
  User, 
  Clock, 
  Mic, 
  MicOff,
  MoreVertical,
  AlertCircle
} from "lucide-react";

const activeCalls = [
  {
    id: 1,
    contact: "John Smith",
    phone: "+1 (555) 123-4567",
    agent: "AI Agent 1",
    duration: "03:24",
    status: "active",
    campaign: "Lead Generation Q4",
    transcript: "Hello John, this is Sarah from TechCorp. I wanted to follow up on your recent inquiry about our software solutions...",
    sentiment: "positive",
    stage: "qualification"
  },
  {
    id: 2,
    contact: "Sarah Johnson",
    phone: "+1 (555) 987-6543",
    agent: "AI Agent 2", 
    duration: "01:47",
    status: "active",
    campaign: "Follow-up Campaign",
    transcript: "Hi Sarah, thanks for taking my call. I understand you downloaded our whitepaper last week...",
    sentiment: "neutral",
    stage: "introduction"
  },
  {
    id: 3,
    contact: "Mike Davis",
    phone: "+1 (555) 456-7890",
    agent: "AI Agent 1",
    duration: "05:12",
    status: "hold",
    campaign: "Customer Support",
    transcript: "I see you're experiencing some issues with the software. Let me connect you with our technical team...",
    sentiment: "negative",
    stage: "escalation"
  }
];

const agentPerformance = [
  { name: "AI Agent 1", activeCalls: 2, totalToday: 45, successRate: 72, avgDuration: "4:23" },
  { name: "AI Agent 2", activeCalls: 1, totalToday: 38, successRate: 68, avgDuration: "3:45" },
  { name: "AI Agent 3", activeCalls: 0, totalToday: 42, successRate: 75, avgDuration: "4:01" },
];

const callQueue = [
  { contact: "Emma Wilson", phone: "+1 (555) 234-5678", campaign: "Lead Gen", scheduled: "15:30", priority: "high" },
  { contact: "Robert Brown", phone: "+1 (555) 345-6789", campaign: "Follow-up", scheduled: "15:45", priority: "medium" },
  { contact: "Lisa Garcia", phone: "+1 (555) 567-8901", campaign: "Survey", scheduled: "16:00", priority: "low" },
];

export default function Monitoring() {
  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return 'text-success';
      case 'negative': return 'text-destructive';
      default: return 'text-muted-foreground';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-destructive text-destructive-foreground';
      case 'medium': return 'bg-warning text-warning-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground">Live Call Monitoring</h1>
        <p className="text-muted-foreground">Monitor active calls and agent performance in real-time</p>
      </div>

      {/* Real-time Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Calls</p>
                <p className="text-2xl font-bold text-foreground">3</p>
              </div>
              <Phone className="h-8 w-8 text-success" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Queue Size</p>
                <p className="text-2xl font-bold text-foreground">12</p>
              </div>
              <Clock className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Agents Online</p>
                <p className="text-2xl font-bold text-foreground">3</p>
              </div>
              <User className="h-8 w-8 text-accent" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Success Rate</p>
                <p className="text-2xl font-bold text-foreground">72%</p>
              </div>
              <AlertCircle className="h-8 w-8 text-warning" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Active Calls Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Active Calls</CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-96">
              <div className="space-y-4">
                {activeCalls.map((call) => (
                  <div key={call.id} className="border border-border rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-foreground">{call.contact}</h3>
                        <p className="text-sm text-muted-foreground">{call.phone}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={call.status === 'active' ? 'default' : 'secondary'}>
                          {call.status}
                        </Badge>
                        <Button size="sm" variant="ghost">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">Agent: </span>
                        <span className="text-foreground">{call.agent}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Duration: </span>
                        <span className="font-mono text-foreground">{call.duration}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Campaign: </span>
                        <span className="text-foreground">{call.campaign}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Sentiment: </span>
                        <span className={getSentimentColor(call.sentiment)}>{call.sentiment}</span>
                      </div>
                    </div>
                    
                    <div className="bg-muted/30 p-3 rounded text-sm">
                      <p className="text-muted-foreground mb-1">Live Transcript:</p>
                      <p className="text-foreground">{call.transcript}</p>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline">
                        <Mic className="h-4 w-4 mr-1" />
                        Listen
                      </Button>
                      <Button size="sm" variant="outline">
                        <MessageSquare className="h-4 w-4 mr-1" />
                        Note
                      </Button>
                      {call.status === 'active' ? (
                        <Button size="sm" variant="outline">
                          <Pause className="h-4 w-4 mr-1" />
                          Hold
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline">
                          <Play className="h-4 w-4 mr-1" />
                          Resume
                        </Button>
                      )}
                      <Button size="sm" variant="destructive">
                        <PhoneOff className="h-4 w-4 mr-1" />
                        End
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        <div className="space-y-6">
          {/* Agent Performance */}
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle>Agent Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {agentPerformance.map((agent, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="font-medium text-foreground">{agent.name}</h3>
                      <Badge variant={agent.activeCalls > 0 ? 'default' : 'secondary'}>
                        {agent.activeCalls} active
                      </Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-sm">
                      <div>
                        <span className="text-muted-foreground">Today: </span>
                        <span className="text-foreground">{agent.totalToday}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Success: </span>
                        <span className="text-foreground">{agent.successRate}%</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Avg: </span>
                        <span className="font-mono text-foreground">{agent.avgDuration}</span>
                      </div>
                    </div>
                    <Progress value={agent.successRate} className="h-2" />
                    <Separator />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Call Queue */}
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle>Call Queue</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-64">
                <div className="space-y-3">
                  {callQueue.map((call, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border border-border rounded-lg">
                      <div className="flex-1">
                        <h4 className="font-medium text-foreground">{call.contact}</h4>
                        <p className="text-sm text-muted-foreground">{call.campaign}</p>
                      </div>
                      <div className="text-right space-y-1">
                        <Badge className={getPriorityColor(call.priority)}>
                          {call.priority}
                        </Badge>
                        <p className="text-sm font-mono text-foreground">{call.scheduled}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}