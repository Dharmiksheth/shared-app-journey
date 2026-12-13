import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area
} from "recharts";
import { 
  TrendingUp, 
  TrendingDown, 
  BarChart3, 
  Users, 
  Phone, 
  Target, 
  Calendar as CalendarIcon,
  Download,
  RefreshCw,
  Loader2
} from "lucide-react";
import { format } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";
import { callAPI, campaignAPI, agentAPI, contactAPI } from "@/lib/api";
import { getLocalDayBounds, isSuccessfulCall } from "@/lib/constants";
import { toast } from "sonner";

const COLORS = ['hsl(var(--primary))', 'hsl(var(--success))', 'hsl(var(--warning))', 'hsl(var(--accent))', 'hsl(var(--secondary))'];

interface CallVolumePoint {
  name: string;
  calls: number;
  successful: number;
}

interface PerformancePoint {
  name: string;
  calls: number;
  success: number;
  rate: number;
}

interface OutcomePoint {
  name: string;
  value: number;
  color: string;
}

export default function Analytics() {
  const { user } = useAuth();
  const [dateRange, setDateRange] = useState("7d");
  const [date, setDate] = useState<Date>();
  const [isLoading, setIsLoading] = useState(true);
  const [metrics, setMetrics] = useState({
    totalCalls: 0,
    successRate: 0,
    activeContacts: 0,
    dailyVolume: 0
  });
  const [callVolumeData, setCallVolumeData] = useState<CallVolumePoint[]>([]);
  const [campaignPerformanceData, setCampaignPerformanceData] = useState<PerformancePoint[]>([]);
  const [agentPerformanceData, setAgentPerformanceData] = useState<PerformancePoint[]>([]);
  const [outcomeDistribution, setOutcomeDistribution] = useState<OutcomePoint[]>([]);

  useEffect(() => {
    if (user) {
      loadAnalytics();
    }
  }, [user, dateRange]);

  const loadAnalytics = async () => {
    setIsLoading(true);
    try {
      const [calls, campaigns, agents, contacts] = await Promise.all([
        callAPI.getAll(),
        campaignAPI.getAll(),
        agentAPI.getAll(),
        contactAPI.getAll(),
      ]);

      const { startIso, endIso } = getLocalDayBounds();
      const startMs = Date.parse(startIso);
      const endMs = Date.parse(endIso);
      const dailyVolume = calls.filter((c) => {
        const createdMs = Date.parse(c.created_at);
        return createdMs >= startMs && createdMs < endMs;
      }).length;
      const successfulTotal = calls.filter(isSuccessfulCall).length;
      const successRate = calls.length > 0 ? Math.round((successfulTotal / calls.length) * 100) : 0;

      // Set metrics
      setMetrics({
        totalCalls: calls.length,
        successRate,
        activeContacts: contacts.length,
        dailyVolume
      });

      // Calculate call volume by day
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const callsByDay: Record<string, { calls: number; successful: number }> = {};
      dayNames.forEach(day => { callsByDay[day] = { calls: 0, successful: 0 }; });

      calls.forEach((call) => {
        const day = dayNames[new Date(call.created_at).getDay()];
        callsByDay[day].calls++;
        if (isSuccessfulCall(call)) {
          callsByDay[day].successful++;
        }
      });

      setCallVolumeData(dayNames.map(day => ({
        name: day,
        calls: callsByDay[day].calls,
        successful: callsByDay[day].successful
      })));

      // Calculate campaign performance
      const campaignStats = campaigns.map((campaign) => {
        const campaignCalls = calls.filter((c) => c.campaign_id === campaign.id);
        const successfulCalls = campaignCalls.filter(isSuccessfulCall);
        return {
          name: campaign.name?.substring(0, 12) || 'Campaign',
          calls: campaignCalls.length,
          success: successfulCalls.length,
          rate: campaignCalls.length > 0
            ? Math.round((successfulCalls.length / campaignCalls.length) * 100)
            : 0
        };
      }).slice(0, 5);
      setCampaignPerformanceData(campaignStats);

      // Calculate agent performance
      const agentStats = agents.map((agent) => {
        const agentCalls = calls.filter((c) => c.agent_id === agent.id);
        const successfulCalls = agentCalls.filter(isSuccessfulCall);
        return {
          name: agent.name || 'Agent',
          calls: agentCalls.length,
          success: successfulCalls.length,
          rate: agentCalls.length > 0
            ? Math.round((successfulCalls.length / agentCalls.length) * 100)
            : 0
        };
      });
      setAgentPerformanceData(agentStats);

      // Calculate outcome distribution
      const outcomes: Record<string, number> = {};
      calls.forEach((call) => {
        const outcome = call.outcome || call.status || 'unknown';
        outcomes[outcome] = (outcomes[outcome] || 0) + 1;
      });

      const outcomeData = Object.entries(outcomes).map(([name, value], index) => ({
        name: name.replace(/_/g, ' ').replace(/-/g, ' '),
        value,
        color: COLORS[index % COLORS.length]
      }));
      setOutcomeDistribution(outcomeData);

    } catch (error) {
      console.error("Error loading analytics:", error);
      toast.error("Failed to load analytics");
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Analytics & Reports</h1>
          <p className="text-muted-foreground">Performance insights and data visualization</p>
        </div>
        <div className="flex gap-2">
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1d">Last 24h</SelectItem>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline">
                <CalendarIcon className="w-4 h-4 mr-2" />
                {date ? format(date, "MMM dd") : "Select date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={date}
                onSelect={setDate}
                initialFocus
              />
            </PopoverContent>
          </Popover>
          <Button variant="outline" onClick={loadAnalytics}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
          <Button>
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Total Calls</p>
                <p className="text-3xl font-bold">{metrics.totalCalls.toLocaleString()}</p>
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-success" />
                  <span className="text-sm font-medium text-success">All time</span>
                </div>
              </div>
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                <Phone className="w-6 h-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Success Rate</p>
                <p className="text-3xl font-bold">{metrics.successRate}%</p>
                <div className="flex items-center gap-2">
                  {metrics.successRate >= 50 ? (
                    <TrendingUp className="w-4 h-4 text-success" />
                  ) : (
                    <TrendingDown className="w-4 h-4 text-destructive" />
                  )}
                  <span className={`text-sm font-medium ${metrics.successRate >= 50 ? 'text-success' : 'text-destructive'}`}>
                    Average
                  </span>
                </div>
              </div>
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                <Target className="w-6 h-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Active Contacts</p>
                <p className="text-3xl font-bold">{metrics.activeContacts.toLocaleString()}</p>
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-success" />
                  <span className="text-sm font-medium text-success">In database</span>
                </div>
              </div>
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                <Users className="w-6 h-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Today's Calls</p>
                <p className="text-3xl font-bold">{metrics.dailyVolume}</p>
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-success" />
                  <span className="text-sm font-medium text-success">Today</span>
                </div>
              </div>
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                <BarChart3 className="w-6 h-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Call Volume Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Call Volume Trend
            </CardTitle>
            <CardDescription>Daily call volume and success rates</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={callVolumeData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Area 
                  type="monotone" 
                  dataKey="calls" 
                  stackId="1"
                  stroke="hsl(var(--primary))" 
                  fill="hsl(var(--primary))"
                  fillOpacity={0.3}
                />
                <Area 
                  type="monotone" 
                  dataKey="successful" 
                  stackId="2"
                  stroke="hsl(var(--success))" 
                  fill="hsl(var(--success))"
                  fillOpacity={0.6}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Campaign Performance */}
        <Card>
          <CardHeader>
            <CardTitle>Campaign Performance</CardTitle>
            <CardDescription>Success rates by campaign</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={campaignPerformanceData.length > 0 ? campaignPerformanceData : [{ name: 'No data', rate: 0 }]}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="rate" fill="hsl(var(--primary))" name="Success Rate %" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Agent Performance */}
        <Card>
          <CardHeader>
            <CardTitle>Agent Performance</CardTitle>
            <CardDescription>Success rates by AI agent</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {agentPerformanceData.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No agent data available</p>
            ) : (
              agentPerformanceData.map((agent) => (
                <div key={agent.name} className="space-y-2">
                  <div className="flex justify-between">
                    <span className="font-medium">{agent.name}</span>
                    <span className="text-sm text-muted-foreground">
                      {agent.success}/{agent.calls} ({agent.rate}%)
                    </span>
                  </div>
                  <Progress value={agent.rate} className="h-2" />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Outcome Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Call Outcomes</CardTitle>
            <CardDescription>Distribution of call results</CardDescription>
          </CardHeader>
          <CardContent>
            {outcomeDistribution.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No outcome data available</p>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={outcomeDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ${value}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {outcomeDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Custom Reports */}
      <Card>
        <CardHeader>
          <CardTitle>Custom Report Builder</CardTitle>
          <CardDescription>Create custom reports with specific metrics and filters</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <Select>
              <SelectTrigger>
                <SelectValue placeholder="Select metrics" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="calls">Call Volume</SelectItem>
                <SelectItem value="success">Success Rate</SelectItem>
                <SelectItem value="duration">Avg Duration</SelectItem>
              </SelectContent>
            </Select>
            <Select>
              <SelectTrigger>
                <SelectValue placeholder="Group by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="agent">Agent</SelectItem>
                <SelectItem value="campaign">Campaign</SelectItem>
                <SelectItem value="date">Date</SelectItem>
              </SelectContent>
            </Select>
            <Select>
              <SelectTrigger>
                <SelectValue placeholder="Chart type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="bar">Bar Chart</SelectItem>
                <SelectItem value="line">Line Chart</SelectItem>
                <SelectItem value="pie">Pie Chart</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            <Button>
              <BarChart3 className="w-4 h-4 mr-2" />
              Generate Report
            </Button>
            <Button variant="outline">
              <Download className="w-4 h-4 mr-2" />
              Export Data
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
