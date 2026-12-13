import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Bot, Plus, Search, Filter, MoreVertical, Play, Edit, Trash2, Settings, Phone } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { agentAPI, type Agent } from "@/lib/api";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AIConversationPanel } from "@/components/integrations/AIConversationPanel";
import { TestCallDialog } from "@/components/TestCallDialog";

interface TestingAgent extends Agent {
  testCallId: string;
}

interface VoiceSettings {
  voice_id?: string;
  language?: string;
}

interface PersonalitySettings {
  tone?: number;
}

export default function Agents() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [agents, setAgents] = useState<Agent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isTestOpen, setIsTestOpen] = useState(false);
  const [testingAgent, setTestingAgent] = useState<TestingAgent | null>(null);
  const [isTestCallOpen, setIsTestCallOpen] = useState(false);
  const [testCallAgent, setTestCallAgent] = useState<Agent | null>(null);

  useEffect(() => {
    if (user) {
      loadAgents();
    }
  }, [user]);

  const loadAgents = async () => {
    try {
      setIsLoading(true);
      const data = await agentAPI.getAll();
      setAgents(data || []);
    } catch (error) {
      console.error("Error loading agents:", error);
      toast.error("Failed to load agents");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (agentId: string) => {
    if (!confirm("Are you sure you want to delete this agent?")) return;

    try {
      await agentAPI.delete(agentId);
      toast.success("Agent deleted successfully");
      loadAgents();
    } catch (error) {
      console.error("Error deleting agent:", error);
      toast.error("Failed to delete agent");
    }
  };

  const openTest = (agent: Agent) => {
    setTestingAgent({ ...agent, testCallId: (crypto?.randomUUID ? crypto.randomUUID() : `${agent.id}-test`) });
    setIsTestOpen(true);
  };

  const openTestCall = (agent: Agent) => {
    setTestCallAgent(agent);
    setIsTestCallOpen(true);
  };

  const filteredAgents = agents.filter(agent => {
    const matchesSearch = agent.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         agent.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || 
                         (statusFilter === "active" && agent.is_active) ||
                         (statusFilter === "inactive" && !agent.is_active);
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (isActive: boolean) => {
    return isActive 
      ? "bg-success text-success-foreground" 
      : "bg-muted text-muted-foreground";
  };

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <Bot className="w-8 h-8 animate-pulse text-muted-foreground" />
      </div>
    );
  }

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
                      <Badge className={getStatusColor(agent.is_active)} variant="secondary">
                        {agent.is_active ? "active" : "inactive"}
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
                    <DropdownMenuItem onClick={() => openTest(agent)}>
                      <Play className="w-4 h-4 mr-2" />
                      Test Chat
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => openTestCall(agent)}>
                      <Phone className="w-4 h-4 mr-2" />
                      Test Real Call
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate(`/agents/${agent.id}/edit`)}>
                      <Settings className="w-4 h-4 mr-2" />
                      Configure
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(agent.id)}>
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
                <span className="font-medium">{(agent.voice_settings as VoiceSettings | null)?.voice_id || "Not set"}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Language:</span>
                <span className="font-medium">{(agent.voice_settings as VoiceSettings | null)?.language || "English"}</span>
              </div>

              {/* Agent Details */}
              <div className="space-y-3 pt-2 border-t">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Personality Tone</span>
                  <span className="font-medium">
                    {((agent.personality_settings as PersonalitySettings | null)?.tone ?? 50) < 33 ? 'Serious' :
                     ((agent.personality_settings as PersonalitySettings | null)?.tone ?? 50) > 66 ? 'Casual' : 'Professional'}
                  </span>
                </div>
                
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Created:</span>
                  <span className="font-medium">
                    {new Date(agent.created_at).toLocaleDateString()}
                  </span>
                </div>
                
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Last Updated:</span>
                  <span className="font-medium">
                    {new Date(agent.updated_at).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-2">
                <Button variant="outline" size="sm" className="flex-1" onClick={() => openTest(agent)}>
                  <Play className="w-4 h-4 mr-1" />
                  Test Chat
                </Button>
                <Button variant="outline" size="sm" className="flex-1" onClick={() => openTestCall(agent)}>
                  <Phone className="w-4 h-4 mr-1" />
                  Real Call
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

      {/* Test Agent Dialog */}
      <Dialog open={isTestOpen} onOpenChange={setIsTestOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {`Test Agent${testingAgent ? `: ${testingAgent.name}` : ""}`}
            </DialogTitle>
            <DialogDescription>
              Chat with the agent to validate responses.
            </DialogDescription>
          </DialogHeader>
          {testingAgent && (
            <AIConversationPanel callId={testingAgent.testCallId} agentId={testingAgent.id} />
          )}
        </DialogContent>
      </Dialog>

      {/* Test Real Call Dialog */}
      {testCallAgent && (
        <TestCallDialog
          open={isTestCallOpen}
          onOpenChange={setIsTestCallOpen}
          agentId={testCallAgent.id}
          agentName={testCallAgent.name}
        />
      )}
    </div>
  );
}