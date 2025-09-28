import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Bot, Plus, Search, Filter, MoreVertical, Play, Edit, Trash2, Settings } from "lucide-react";
import { useNavigate } from "react-router-dom";

const mockAgents = [
  {
    id: "1",
    name: "Sales Pro",
    description: "High-converting sales agent for lead qualification",
    status: "active",
    voice: "Sarah",
    language: "English",
    totalCalls: 1247,
    successRate: 78,
    avgCallDuration: "4:32",
    lastUsed: "2 hours ago",
    campaigns: 3
  },
  {
    id: "2", 
    name: "Support Helper",
    description: "Customer support agent for technical inquiries",
    status: "active",
    voice: "Charlie",
    language: "English",
    totalCalls: 892,
    successRate: 85,
    avgCallDuration: "6:45",
    lastUsed: "30 minutes ago",
    campaigns: 2
  },
  {
    id: "3",
    name: "Survey Collector",
    description: "Automated survey and feedback collection agent",
    status: "inactive",
    voice: "Alice",
    language: "English", 
    totalCalls: 543,
    successRate: 72,
    avgCallDuration: "3:18",
    lastUsed: "1 day ago",
    campaigns: 1
  }
];

export default function Agents() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const filteredAgents = mockAgents.filter(agent => {
    const matchesSearch = agent.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         agent.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || agent.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active": return "bg-success text-success-foreground";
      case "inactive": return "bg-muted text-muted-foreground";
      default: return "bg-muted text-muted-foreground";
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">AI Agents</h1>
          <p className="text-muted-foreground">Manage your AI calling agents and their configurations</p>
        </div>
        <Button onClick={() => navigate("/agents/create")} className="gap-2">
          <Plus className="w-4 h-4" />
          Create New Agent
        </Button>
      </div>

      {/* Search and Filters */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            placeholder="Search agents..."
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
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Agent Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredAgents.map((agent) => (
          <Card key={agent.id} className="hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <Avatar className="w-10 h-10">
                    <AvatarFallback className="bg-primary/10 text-primary">
                      <Bot className="w-5 h-5" />
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <CardTitle className="text-lg">{agent.name}</CardTitle>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge className={getStatusColor(agent.status)} variant="secondary">
                        {agent.status}
                      </Badge>
                    </div>
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => navigate(`/agents/${agent.id}/edit`)}>
                      <Edit className="w-4 h-4 mr-2" />
                      Edit Agent
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <Play className="w-4 h-4 mr-2" />
                      Test Agent
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <Settings className="w-4 h-4 mr-2" />
                      Configure
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-destructive">
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <CardDescription className="mt-2">{agent.description}</CardDescription>
            </CardHeader>
            
            <CardContent className="space-y-4">
              {/* Voice and Language */}
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Voice:</span>
                <span className="font-medium">{agent.voice}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Language:</span>
                <span className="font-medium">{agent.language}</span>
              </div>

              {/* Performance Metrics */}
              <div className="space-y-3 pt-2 border-t">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Success Rate</span>
                  <span className="font-medium">{agent.successRate}%</span>
                </div>
                <Progress value={agent.successRate} className="h-2" />
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground block">Total Calls</span>
                    <span className="font-medium">{agent.totalCalls.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Avg Duration</span>
                    <span className="font-medium">{agent.avgCallDuration}</span>
                  </div>
                </div>
                
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Active Campaigns:</span>
                  <span className="font-medium">{agent.campaigns}</span>
                </div>
                
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Last Used:</span>
                  <span className="font-medium">{agent.lastUsed}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-2">
                <Button variant="outline" size="sm" className="flex-1">
                  <Play className="w-4 h-4 mr-1" />
                  Test
                </Button>
                <Button variant="outline" size="sm" className="flex-1" onClick={() => navigate(`/agents/${agent.id}/edit`)}>
                  <Edit className="w-4 h-4 mr-1" />
                  Edit
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Empty State */}
      {filteredAgents.length === 0 && (
        <div className="text-center py-12">
          <Bot className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No agents found</h3>
          <p className="text-muted-foreground mb-4">
            {searchTerm || statusFilter !== "all" 
              ? "Try adjusting your search or filters" 
              : "Create your first AI agent to get started"}
          </p>
          {(!searchTerm && statusFilter === "all") && (
            <Button onClick={() => navigate("/agents/create")}>
              <Plus className="w-4 h-4 mr-2" />
              Create New Agent
            </Button>
          )}
        </div>
      )}
    </div>
  );
}