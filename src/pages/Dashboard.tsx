import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Phone, Users, Clock, Target, Play, UserPlus, FileText } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import {
  apiService,
  callAPI,
  campaignAPI,
  type CallWithRelations,
  type CampaignWithRelations,
  type DashboardMetrics,
} from "@/lib/api";
import { getLocalDayBounds, isActiveCallStatus } from "@/lib/constants";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

interface CampaignChartPoint {
  name: string;
  contacts: number;
  status: string | null;
}

interface CallVolumePoint {
  time: string;
  calls: number;
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [activeCalls, setActiveCalls] = useState<CallWithRelations[]>([]);
  const [upcomingCalls, setUpcomingCalls] = useState<CallWithRelations[]>([]);
  const [campaignData, setCampaignData] = useState<CampaignChartPoint[]>([]);
  const [callVolumeData, setCallVolumeData] = useState<CallVolumePoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadDashboardData();
    }
  }, [user]);

  const loadDashboardData = async () => {
    try {
      const [metricsData, callsData, campaignsData] = await Promise.all([
        apiService.analytics.getDashboardMetrics(),
        callAPI.getAll(),
        campaignAPI.getAll()
      ]);

      setMetrics(metricsData);

      // Filter active calls
      setActiveCalls(
        callsData.filter((call) => isActiveCallStatus(call.status)).slice(0, 5)
      );

      // Get scheduled/upcoming calls
      setUpcomingCalls(
        callsData
          .filter((call) => call.status === 'scheduled' && call.scheduled_at)
          .slice(0, 5)
      );

      // Process campaign performance data
      const campaignPerformance = campaignsData
        .map((campaign: CampaignWithRelations) => ({
          name: campaign.name?.substring(0, 15) || 'Campaign',
          contacts: campaign.campaign_contacts?.length || 0,
          status: campaign.status
        }))
        .slice(0, 4);
      setCampaignData(campaignPerformance);

      // Calculate call volume by hour from today's local calls
      const { startIso, endIso } = getLocalDayBounds();
      const startMs = Date.parse(startIso);
      const endMs = Date.parse(endIso);
      const todayCalls = callsData.filter((call) => {
        if (!call.created_at) return false;
        const createdMs = Date.parse(call.created_at);
        return createdMs >= startMs && createdMs < endMs;
      });

      const hourlyData: Record<string, number> = {};
      for (let i = 9; i <= 17; i++) {
        const hour = i.toString().padStart(2, '0');
        hourlyData[`${hour}:00`] = 0;
      }

      todayCalls.forEach((call) => {
        const hour = new Date(call.created_at).getHours();
        const hourKey = `${hour.toString().padStart(2, '0')}:00`;
        if (hourlyData[hourKey] !== undefined) {
          hourlyData[hourKey]++;
        }
      });

      const volumeData = Object.entries(hourlyData).map(([time, calls]) => ({
        time,
        calls
      }));
      setCallVolumeData(volumeData);

    } catch (error) {
      console.error("Error loading dashboard data:", error);
      toast.error("Failed to load dashboard data");
    } finally {
      setIsLoading(false);
    }
  };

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
            <div className="text-2xl font-bold">{isLoading ? "..." : metrics?.activeCallsCount || 0}</div>
            <div className="flex items-center text-xs text-muted-foreground">
              <Phone className="h-3 w-3 mr-1" />
              Currently active
            </div>
          </CardContent>
        </Card>
        
        <Card className="shadow-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Daily Volume</CardTitle>
            <Target className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? "..." : metrics?.dailyVolume || 0}</div>
            <div className="flex items-center text-xs text-muted-foreground">
              <Target className="h-3 w-3 mr-1" />
              Calls today
            </div>
          </CardContent>
        </Card>
        
        <Card className="shadow-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
            <Users className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? "..." : `${metrics?.successRate || 0}%`}</div>
            <div className="flex items-center text-xs text-muted-foreground">
              <Users className="h-3 w-3 mr-1" />
              Success rate
            </div>
          </CardContent>
        </Card>
        
        <Card className="shadow-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Calls</CardTitle>
            <Clock className="h-4 w-4 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? "..." : metrics?.totalCalls || 0}</div>
            <div className="flex items-center text-xs text-muted-foreground">
              <Clock className="h-3 w-3 mr-1" />
              All time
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
            <CardDescription>Contacts per campaign</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={campaignData.length > 0 ? campaignData : [{ name: 'No campaigns', contacts: 0 }]}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="contacts" fill="hsl(var(--primary))" />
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
            {isLoading ? (
              <div className="text-center py-4 text-muted-foreground">Loading...</div>
            ) : activeCalls.length === 0 ? (
              <div className="text-center py-4 text-muted-foreground">No active calls</div>
            ) : (
              activeCalls.map((call) => (
                <div key={call.id} className="flex items-center justify-between p-3 border border-border rounded-lg hover:bg-accent/5 cursor-pointer" onClick={() => navigate('/monitoring')}>
                  <div className="flex-1">
                    <div className="font-medium text-foreground">
                      {call.contacts ? `${call.contacts.first_name} ${call.contacts.last_name ?? ''}`.trim() : `Call ${call.id.slice(0, 8)}`}
                    </div>
                    <div className="text-sm text-muted-foreground">Agent: {call.agents?.name || 'Unknown'}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={isActiveCallStatus(call.status) ? 'default' : 'secondary'}>
                      {call.status}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
        
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Frequently used operations</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button className="w-full justify-start" size="lg" onClick={() => navigate('/campaigns/create')}>
              <Play className="mr-2 h-4 w-4" />
              Start New Campaign
            </Button>
            <Button variant="outline" className="w-full justify-start" size="lg" onClick={() => navigate('/agents/create')}>
              <UserPlus className="mr-2 h-4 w-4" />
              Create AI Agent
            </Button>
            <Button variant="outline" className="w-full justify-start" size="lg" onClick={() => navigate('/analytics')}>
              <FileText className="mr-2 h-4 w-4" />
              View Analytics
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
            {upcomingCalls.length === 0 ? (
              <div className="text-center py-4 text-muted-foreground">No upcoming calls scheduled</div>
            ) : (
              upcomingCalls.map((call) => (
                <div key={call.id} className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div className="flex-1">
                    <div className="font-medium text-foreground">
                      {call.contacts ? `${call.contacts.first_name} ${call.contacts.last_name}` : 'Unknown Contact'}
                    </div>
                    <div className="text-sm text-muted-foreground">{call.campaigns?.name || 'Direct Call'}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium text-primary">
                      {call.scheduled_at ? new Date(call.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                    </div>
                    <div className="text-sm text-muted-foreground">{call.agents?.name || 'Unknown'}</div>
                  </div>
                </div>
              ))
            )}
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
                <span>{metrics?.dailyVolume || 0}/500</span>
              </div>
              <Progress value={((metrics?.dailyVolume || 0) / 500) * 100} className="h-2" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
