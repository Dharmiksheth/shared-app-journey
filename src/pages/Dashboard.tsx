import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { TrendingUp, TrendingDown, Phone, Users, Clock, Target, Play, UserPlus, FileText } from "lucide-react";

const callVolumeData = [
  { time: '9:00', calls: 12 },
  { time: '10:00', calls: 25 },
  { time: '11:00', calls: 18 },
  { time: '12:00', calls: 35 },
  { time: '13:00', calls: 42 },
  { time: '14:00', calls: 28 },
  { time: '15:00', calls: 31 },
];

const campaignPerformanceData = [
  { name: 'Lead Generation', calls: 124, success: 89 },
  { name: 'Follow-up', calls: 76, success: 52 },
  { name: 'Survey', calls: 43, success: 38 },
  { name: 'Support', calls: 28, success: 24 },
];

const activeCallsData = [
  { id: 1, contact: "John Smith", agent: "AI Agent 1", duration: "03:24", status: "active", campaign: "Lead Gen Q4" },
  { id: 2, contact: "Sarah Johnson", agent: "AI Agent 2", duration: "01:47", status: "active", campaign: "Follow-up" },
  { id: 3, contact: "Mike Davis", agent: "AI Agent 1", duration: "05:12", status: "hold", campaign: "Support" },
];

const upcomingCalls = [
  { time: "15:30", contact: "Emma Wilson", campaign: "Lead Generation", agent: "AI Agent 3" },
  { time: "16:00", contact: "Robert Brown", campaign: "Follow-up", agent: "AI Agent 1" },
  { time: "16:15", contact: "Lisa Garcia", campaign: "Survey", agent: "AI Agent 2" },
];

export default function Dashboard() {
  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground">Welcome to AI Caller - Monitor your calling operations at a glance</p>
      </div>
      
      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="shadow-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Calls</CardTitle>
            <Phone className="h-4 w-4 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">12</div>
            <div className="flex items-center text-xs text-muted-foreground">
              <TrendingUp className="h-3 w-3 text-success mr-1" />
              +2 from yesterday
            </div>
          </CardContent>
        </Card>
        
        <Card className="shadow-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Daily Volume</CardTitle>
            <Target className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">247</div>
            <div className="flex items-center text-xs text-muted-foreground">
              <TrendingUp className="h-3 w-3 text-success mr-1" />
              +15% from yesterday
            </div>
          </CardContent>
        </Card>
        
        <Card className="shadow-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
            <Users className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">68%</div>
            <div className="flex items-center text-xs text-muted-foreground">
              <TrendingUp className="h-3 w-3 text-success mr-1" />
              +3% this week
            </div>
          </CardContent>
        </Card>
        
        <Card className="shadow-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversion Rate</CardTitle>
            <Clock className="h-4 w-4 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">24%</div>
            <div className="flex items-center text-xs text-muted-foreground">
              <TrendingDown className="h-3 w-3 text-destructive mr-1" />
              -1% this week
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Call Volume Today</CardTitle>
            <CardDescription>Real-time call activity throughout the day</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={callVolumeData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="calls" stroke="hsl(var(--primary))" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Campaign Performance</CardTitle>
            <CardDescription>Success rates by campaign type</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={campaignPerformanceData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="calls" fill="hsl(var(--secondary))" />
                <Bar dataKey="success" fill="hsl(var(--accent))" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Active Calls and Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Real-time Active Calls</CardTitle>
            <CardDescription>Currently ongoing conversations</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {activeCallsData.map((call) => (
              <div key={call.id} className="flex items-center justify-between p-3 border border-border rounded-lg">
                <div className="flex-1">
                  <div className="font-medium text-foreground">{call.contact}</div>
                  <div className="text-sm text-muted-foreground">{call.agent} • {call.campaign}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={call.status === 'active' ? 'default' : 'secondary'}>
                    {call.status}
                  </Badge>
                  <span className="text-sm font-mono">{call.duration}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
        
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Frequently used operations</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button className="w-full justify-start" size="lg">
              <Play className="mr-2 h-4 w-4" />
              Start New Campaign
            </Button>
            <Button variant="outline" className="w-full justify-start" size="lg">
              <UserPlus className="mr-2 h-4 w-4" />
              Create AI Agent
            </Button>
            <Button variant="outline" className="w-full justify-start" size="lg">
              <FileText className="mr-2 h-4 w-4" />
              Generate Report
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Calls and System Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Upcoming Scheduled Calls</CardTitle>
            <CardDescription>Next calls in the queue</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingCalls.map((call, index) => (
              <div key={index} className="flex items-center justify-between p-3 border border-border rounded-lg">
                <div className="flex-1">
                  <div className="font-medium text-foreground">{call.contact}</div>
                  <div className="text-sm text-muted-foreground">{call.campaign}</div>
                </div>
                <div className="text-right">
                  <div className="font-medium text-primary">{call.time}</div>
                  <div className="text-sm text-muted-foreground">{call.agent}</div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
        
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>System Status</CardTitle>
            <CardDescription>Service health indicators</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-foreground">API Status</span>
              <Badge className="bg-success text-success-foreground">Online</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-foreground">Voice Services</span>
              <Badge className="bg-success text-success-foreground">Active</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-foreground">AI Engine</span>
              <Badge className="bg-success text-success-foreground">Running</Badge>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Daily Quota Usage</span>
                <span>247/500</span>
              </div>
              <Progress value={49.4} className="h-2" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}