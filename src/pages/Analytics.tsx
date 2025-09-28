import { useState } from "react";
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
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Area,
  AreaChart
} from "recharts";
import { 
  TrendingUp, 
  TrendingDown, 
  BarChart3, 
  Users, 
  Phone, 
  Target, 
  DollarSign,
  Calendar as CalendarIcon,
  Download,
  Filter,
  RefreshCw,
  Share
} from "lucide-react";
import { format } from "date-fns";

const callVolumeData = [
  { name: "Mon", calls: 145, successful: 89 },
  { name: "Tue", calls: 167, successful: 102 },
  { name: "Wed", calls: 134, successful: 78 },
  { name: "Thu", calls: 189, successful: 134 },
  { name: "Fri", calls: 201, successful: 145 },
  { name: "Sat", calls: 89, successful: 45 },
  { name: "Sun", calls: 67, successful: 34 }
];

const campaignPerformanceData = [
  { name: "Q4 Lead Gen", calls: 750, success: 112, rate: 14.9 },
  { name: "Customer Survey", calls: 320, success: 256, rate: 80.0 },
  { name: "Product Demo", calls: 500, success: 85, rate: 17.0 },
  { name: "Renewals", calls: 0, success: 0, rate: 0 }
];

const agentPerformanceData = [
  { name: "Sales Pro", calls: 1247, success: 972, rate: 78 },
  { name: "Support Helper", calls: 892, success: 758, rate: 85 },
  { name: "Survey Collector", calls: 543, success: 391, rate: 72 }
];

const conversionFunnelData = [
  { name: "Total Calls", value: 2500, percentage: 100 },
  { name: "Answered", value: 1875, percentage: 75 },
  { name: "Engaged", value: 1250, percentage: 50 },
  { name: "Qualified", value: 625, percentage: 25 },
  { name: "Converted", value: 125, percentage: 5 }
];

const sourceDistributionData = [
  { name: "Website", value: 35, color: "#8884d8" },
  { name: "Referral", value: 25, color: "#82ca9d" }, 
  { name: "LinkedIn", value: 20, color: "#ffc658" },
  { name: "Cold Email", value: 15, color: "#ff7300" },
  { name: "Other", value: 5, color: "#00ff00" }
];

export default function Analytics() {
  const [dateRange, setDateRange] = useState("7d");
  const [selectedMetric, setSelectedMetric] = useState("calls");
  const [date, setDate] = useState<Date>();

  const metrics = [
    {
      title: "Total Calls",
      value: "2,547", 
      change: "+12.5%",
      trend: "up",
      icon: Phone,
      description: "vs last period"
    },
    {
      title: "Success Rate",
      value: "78.2%",
      change: "+3.1%", 
      trend: "up",
      icon: Target,
      description: "average across all campaigns"
    },
    {
      title: "Active Contacts",
      value: "12,431",
      change: "+8.7%",
      trend: "up", 
      icon: Users,
      description: "qualified leads"
    },
    {
      title: "Revenue Impact",
      value: "$127K",
      change: "-2.3%",
      trend: "down",
      icon: DollarSign,
      description: "attributed to AI calls"
    }
  ];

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
              <SelectItem value="custom">Custom Range</SelectItem>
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
          <Button variant="outline">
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
        {metrics.map((metric) => (
          <Card key={metric.title}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">{metric.title}</p>
                  <p className="text-3xl font-bold">{metric.value}</p>
                  <div className="flex items-center gap-2">
                    {metric.trend === "up" ? (
                      <TrendingUp className="w-4 h-4 text-success" />
                    ) : (
                      <TrendingDown className="w-4 h-4 text-destructive" />
                    )}
                    <span className={`text-sm font-medium ${
                      metric.trend === "up" ? "text-success" : "text-destructive"
                    }`}>
                      {metric.change}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{metric.description}</p>
                </div>
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                  <metric.icon className="w-6 h-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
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
              <BarChart data={campaignPerformanceData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="rate" fill="hsl(var(--primary))" />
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
            {agentPerformanceData.map((agent) => (
              <div key={agent.name} className="space-y-2">
                <div className="flex justify-between">
                  <span className="font-medium">{agent.name}</span>
                  <span className="text-sm text-muted-foreground">
                    {agent.success}/{agent.calls} ({agent.rate}%)
                  </span>
                </div>
                <Progress value={agent.rate} className="h-2" />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Lead Source Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Lead Source Distribution</CardTitle>
            <CardDescription>Contact sources breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={sourceDistributionData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percentage }) => `${name} ${percentage}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {sourceDistributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Conversion Funnel */}
      <Card>
        <CardHeader>
          <CardTitle>Conversion Funnel</CardTitle>
          <CardDescription>Call progression and conversion rates</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {conversionFunnelData.map((stage, index) => (
              <div key={stage.name} className="space-y-2">
                <div className="flex justify-between">
                  <span className="font-medium">{stage.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">
                      {stage.value.toLocaleString()} ({stage.percentage}%)
                    </span>
                    {index > 0 && (
                      <Badge variant="secondary" className="text-xs">
                        {Math.round((stage.value / conversionFunnelData[index-1].value) * 100)}%
                      </Badge>
                    )}
                  </div>
                </div>
                <Progress value={stage.percentage} className="h-3" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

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
                <SelectItem value="revenue">Revenue Impact</SelectItem>
              </SelectContent>
            </Select>
            <Select>
              <SelectTrigger>
                <SelectValue placeholder="Group by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="agent">Agent</SelectItem>
                <SelectItem value="campaign">Campaign</SelectItem>
                <SelectItem value="source">Lead Source</SelectItem>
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
                <SelectItem value="table">Data Table</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            <Button>
              <BarChart3 className="w-4 h-4 mr-2" />
              Generate Report
            </Button>
            <Button variant="outline">
              <Share className="w-4 h-4 mr-2" />
              Share Report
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