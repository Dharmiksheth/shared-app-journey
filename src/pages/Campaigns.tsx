import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import { Plus, Search, Filter, MoreVertical, Play, Pause, Edit, Copy, Trash2, Calendar, Target, PhoneCall } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { campaignAPI, type CampaignWithRelations } from "@/lib/api";
import { toast } from "sonner";

export default function Campaigns() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [campaigns, setCampaigns] = useState<CampaignWithRelations[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [runningCampaignId, setRunningCampaignId] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      loadCampaigns();
    }
  }, [user]);

  const loadCampaigns = async () => {
    try {
      setIsLoading(true);
      const data = await campaignAPI.getAll();
      setCampaigns(data || []);
    } catch (error) {
      console.error("Error loading campaigns:", error);
      toast.error("Failed to load campaigns");
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusChange = async (campaignId: string, status: string) => {
    try {
      await campaignAPI.update(campaignId, { status });
      toast.success(`Campaign updated to ${status}`);
      loadCampaigns();
      // Starting or resuming a campaign dials its pending contacts straight away.
      if (status === "active") await handleRunDialer(campaignId);
    } catch (error) {
      console.error("Error updating campaign status:", error);
      toast.error("Failed to update campaign status");
    }
  };

  const handleDuplicate = async (campaign: CampaignWithRelations) => {
    try {
      await campaignAPI.create({
        name: `${campaign.name} (Copy)`,
        description: campaign.description,
        agent_id: campaign.agent_id,
        status: 'draft',
        scheduled_start: campaign.scheduled_start,
        scheduled_end: campaign.scheduled_end,
        success_criteria: campaign.success_criteria,
        compliance_settings: campaign.compliance_settings,
      });
      toast.success("Campaign duplicated as draft");
      loadCampaigns();
    } catch (error) {
      console.error("Error duplicating campaign:", error);
      toast.error("Failed to duplicate campaign");
    }
  };

  const handleRunDialer = async (campaignId: string) => {
    try {
      setRunningCampaignId(campaignId);
      const { data, error } = await supabase.functions.invoke('campaign-runner', {
        body: { campaignId, limit: 10 },
      });
      if (error) throw error;

      if (data?.error) throw new Error(data.error);

      if (data?.twilioConfigured && data.dialed === 0 && data.lastError) {
        toast.error("Twilio could not place the call", { description: data.lastError, duration: 15000 });
        loadCampaigns();
        return;
      }

      if (data?.twilioConfigured && data.dialed === 0 && data.skipped > 0) {
        toast.warning("No call was placed", {
          description: `${data.skipped} contact(s) skipped: they must be Active with a valid phone number (with country code).`,
          duration: 10000,
        });
        loadCampaigns();
        return;
      }

      if (data?.twilioConfigured) {
        toast.success(`Dialed ${data.dialed} contact(s)`, {
          description: data.skipped ? `${data.skipped} skipped (DNC or missing phone)` : undefined,
        });
      } else {
        toast.info(`Queued ${data?.queued ?? 0} call(s)`, {
          description: "Configure Twilio secrets in Supabase Edge Functions to place live calls.",
        });
      }
      loadCampaigns();
    } catch (error) {
      console.error("Error running campaign dialer:", error);
      toast.error("Failed to run campaign dialer", {
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setRunningCampaignId(null);
    }
  };

  const handleDelete = async (campaignId: string) => {
    if (!confirm("Are you sure you want to delete this campaign?")) return;

    try {
      await campaignAPI.delete(campaignId);
      toast.success("Campaign deleted successfully");
      loadCampaigns();
    } catch (error) {
      console.error("Error deleting campaign:", error);
      toast.error("Failed to delete campaign");
    }
  };

  const filteredCampaigns = campaigns.filter(campaign => {
    const query = searchTerm.toLowerCase();
    const matchesSearch = (campaign.name || "").toLowerCase().includes(query) ||
                         (campaign.description || "").toLowerCase().includes(query);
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

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <Calendar className="w-8 h-8 animate-pulse text-muted-foreground" />
      </div>
    );
  }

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
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="paused">Paused</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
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
                    <DropdownMenuItem onClick={() => handleDuplicate(campaign)}>
                      <Copy className="w-4 h-4 mr-2" />
                      Duplicate
                    </DropdownMenuItem>
                    {campaign.status === "active" ? (
                      <DropdownMenuItem onClick={() => handleStatusChange(campaign.id, "paused")}>
                        <Pause className="w-4 h-4 mr-2" />
                        Pause Campaign
                      </DropdownMenuItem>
                    ) : campaign.status === "paused" ? (
                      <DropdownMenuItem onClick={() => handleStatusChange(campaign.id, "active")}>
                        <Play className="w-4 h-4 mr-2" />
                        Resume Campaign
                      </DropdownMenuItem>
                    ) : null}
                    <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(campaign.id)}>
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
                  <span className="font-medium">{campaign.agents?.name || "N/A"}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Contacts</span>
                  <span className="font-medium">{campaign.campaign_contacts?.length || 0}</span>
                </div>
              </div>

              {/* Progress */}
              <div className="space-y-2">
                {(() => {
                  const total = campaign.campaign_contacts?.length || 0;
                  const done = campaign.campaign_contacts?.filter(cc => cc.status !== 'pending').length || 0;
                  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                  return (
                    <>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Dial Progress</span>
                        <span className="font-medium">{done}/{total} ({pct}%)</span>
                      </div>
                      <Progress value={pct} className="h-1.5" />
                    </>
                  );
                })()}
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-4 text-sm pt-2 border-t">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Created</span>
                  </div>
                  <span className="font-medium text-sm">{new Date(campaign.created_at).toLocaleDateString()}</span>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Target className="w-4 h-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Updated</span>
                  </div>
                  <span className="font-medium text-sm">{new Date(campaign.updated_at).toLocaleDateString()}</span>
                </div>
              </div>

              {/* Timing Info */}
              {campaign.scheduled_start && (
                <div className="space-y-2 text-sm pt-2 border-t">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Scheduled Start:</span>
                    <span className="font-medium">{new Date(campaign.scheduled_start).toLocaleDateString()}</span>
                  </div>
                  {campaign.scheduled_end && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Scheduled End:</span>
                      <span className="font-medium">{new Date(campaign.scheduled_end).toLocaleDateString()}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-2 pt-2">
                <Button variant="outline" size="sm" className="flex-1" onClick={() => navigate(`/campaigns/${campaign.id}/edit`)}>
                  <Edit className="w-4 h-4 mr-1" />
                  Edit
                </Button>
                {campaign.status === "active" ? (
                  <>
                    <Button
                      variant="default"
                      size="sm"
                      className="flex-1"
                      disabled={runningCampaignId === campaign.id}
                      onClick={() => handleRunDialer(campaign.id)}
                    >
                      <PhoneCall className="w-4 h-4 mr-1" />
                      {runningCampaignId === campaign.id ? "Dialing..." : "Dial Pending"}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleStatusChange(campaign.id, "paused")}>
                      <Pause className="w-4 h-4 mr-1" />
                      Pause
                    </Button>
                  </>
                ) : campaign.status === "paused" ? (
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => handleStatusChange(campaign.id, "active")}>
                    <Play className="w-4 h-4 mr-1" />
                    Resume
                  </Button>
                ) : campaign.status === "draft" ? (
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => handleStatusChange(campaign.id, "active")}>
                    <Play className="w-4 h-4 mr-1" />
                    Launch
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