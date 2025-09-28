import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import { Plus, Search, Filter, MoreVertical, Play, Pause, Edit, Copy, Trash2, Calendar, Users, Target } from "lucide-react";
import { useNavigate } from "react-router-dom";

const mockCampaigns = [
  {
    id: "1",
    name: "Q4 Lead Generation",
    description: "Outbound sales campaign for enterprise leads",
    status: "active",
    agent: "Sales Pro",
    totalContacts: 1500,
    completed: 750,
    successful: 112,
    scheduled: "2024-01-15",
    estimatedCompletion: "2024-01-22",
    successRate: 14.9,
    avgCallDuration: "4:32"
  },
  {
    id: "2",
    name: "Customer Satisfaction Survey",
    description: "Post-purchase feedback collection campaign",
    status: "paused",
    agent: "Survey Collector", 
    totalContacts: 800,
    completed: 320,
    successful: 256,
    scheduled: "2024-01-10",
    estimatedCompletion: "2024-01-25",
    successRate: 80.0,
    avgCallDuration: "3:18"
  },
  {
    id: "3",
    name: "Product Demo Outreach",
    description: "Schedule demos for new product features",
    status: "completed",
    agent: "Sales Pro",
    totalContacts: 500,
    completed: 500,
    successful: 85,
    scheduled: "2024-01-05",
    estimatedCompletion: "2024-01-12",
    successRate: 17.0,
    avgCallDuration: "5:45"
  },
  {
    id: "4",
    name: "Renewal Reminders",
    description: "Proactive outreach for subscription renewals",
    status: "scheduled",
    agent: "Support Helper",
    totalContacts: 1200,
    completed: 0,
    successful: 0,
    scheduled: "2024-01-20",
    estimatedCompletion: "2024-01-30",
    successRate: 0,
    avgCallDuration: "0:00"
  }
];

export default function Campaigns() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const filteredCampaigns = mockCampaigns.filter(campaign => {
    const matchesSearch = campaign.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         campaign.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || campaign.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active": return "bg-success text-success-foreground";
      case "paused": return "bg-warning text-warning-foreground";
      case "completed": return "bg-muted text-muted-foreground";
      case "scheduled": return "bg-primary text-primary-foreground";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active": return <Play className="w-3 h-3" />;
      case "paused": return <Pause className="w-3 h-3" />;
      case "completed": return <Target className="w-3 h-3" />;
      case "scheduled": return <Calendar className="w-3 h-3" />;
      default: return null;
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Campaigns</h1>
          <p className="text-muted-foreground">Create and manage your calling campaigns</p>
        </div>
        <Button onClick={() => navigate("/campaigns/create")} className="gap-2">
          <Plus className="w-4 h-4" />
          Create Campaign
        </Button>
      </div>

      {/* Search and Filters */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            placeholder="Search campaigns..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40 gap-2">
            <Filter className="w-4 h-4" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="paused">Paused</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="scheduled">Scheduled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Campaign Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredCampaigns.map((campaign) => (
          <Card key={campaign.id} className="hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <CardTitle className="text-lg">{campaign.name}</CardTitle>
                    <Badge className={`${getStatusColor(campaign.status)} gap-1`} variant="secondary">
                      {getStatusIcon(campaign.status)}
                      {campaign.status}
                    </Badge>
                  </div>
                  <CardDescription>{campaign.description}</CardDescription>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => navigate(`/campaigns/${campaign.id}/edit`)}>
                      <Edit className="w-4 h-4 mr-2" />
                      Edit Campaign
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <Copy className="w-4 h-4 mr-2" />
                      Duplicate
                    </DropdownMenuItem>
                    {campaign.status === "active" ? (
                      <DropdownMenuItem>
                        <Pause className="w-4 h-4 mr-2" />
                        Pause Campaign
                      </DropdownMenuItem>
                    ) : campaign.status === "paused" ? (
                      <DropdownMenuItem>
                        <Play className="w-4 h-4 mr-2" />
                        Resume Campaign
                      </DropdownMenuItem>
                    ) : null}
                    <DropdownMenuItem className="text-destructive">
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-4">
              {/* Agent and Basic Info */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground block">Agent</span>
                  <span className="font-medium">{campaign.agent}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Success Rate</span>
                  <span className="font-medium">{campaign.successRate}%</span>
                </div>
              </div>

              {/* Progress */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Progress</span>
                  <span className="font-medium">
                    {campaign.completed} / {campaign.totalContacts}
                  </span>
                </div>
                <Progress 
                  value={(campaign.completed / campaign.totalContacts) * 100} 
                  className="h-2" 
                />
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-4 text-sm pt-2 border-t">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Total Contacts</span>
                  </div>
                  <span className="font-medium text-lg">{campaign.totalContacts.toLocaleString()}</span>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Target className="w-4 h-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Successful</span>
                  </div>
                  <span className="font-medium text-lg">{campaign.successful}</span>
                </div>
              </div>

              {/* Timing Info */}
              <div className="space-y-2 text-sm pt-2 border-t">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Started:</span>
                  <span className="font-medium">{campaign.scheduled}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Est. Completion:</span>
                  <span className="font-medium">{campaign.estimatedCompletion}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-2">
                <Button variant="outline" size="sm" className="flex-1" onClick={() => navigate(`/campaigns/${campaign.id}/edit`)}>
                  <Edit className="w-4 h-4 mr-1" />
                  Edit
                </Button>
                {campaign.status === "active" ? (
                  <Button variant="outline" size="sm" className="flex-1">
                    <Pause className="w-4 h-4 mr-1" />
                    Pause
                  </Button>
                ) : campaign.status === "paused" ? (
                  <Button variant="outline" size="sm" className="flex-1">
                    <Play className="w-4 h-4 mr-1" />
                    Resume
                  </Button>
                ) : campaign.status === "scheduled" ? (
                  <Button variant="outline" size="sm" className="flex-1">
                    <Play className="w-4 h-4 mr-1" />
                    Start Now
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Empty State */}
      {filteredCampaigns.length === 0 && (
        <div className="text-center py-12">
          <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No campaigns found</h3>
          <p className="text-muted-foreground mb-4">
            {searchTerm || statusFilter !== "all" 
              ? "Try adjusting your search or filters" 
              : "Create your first campaign to get started"}
          </p>
          {(!searchTerm && statusFilter === "all") && (
            <Button onClick={() => navigate("/campaigns/create")}>
              <Plus className="w-4 h-4 mr-2" />
              Create Campaign
            </Button>
          )}
        </div>
      )}
    </div>
  );
}