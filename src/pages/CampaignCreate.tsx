import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ArrowLeft, Calendar as CalendarIcon, Users, Target, Clock, Save, Play, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { agentAPI, contactAPI, campaignAPI, type Agent, type CampaignDetail, type Contact } from "@/lib/api";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

interface CampaignCreateProps {
  campaignId?: string;
}

export default function CampaignCreate({ campaignId }: CampaignCreateProps = {}) {
  const isEditMode = Boolean(campaignId);
  const navigate = useNavigate();
  const { user } = useAuth();
  const [currentTab, setCurrentTab] = useState("basic");
  const [date, setDate] = useState<Date>();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    objective: "",
    agent: "",
    selectedContacts: [] as string[],
    scheduleType: "immediate",
    scheduledDate: null as Date | null,
    timeZone: "UTC",
    callHours: {
      start: "09:00",
      end: "17:00"
    },
    maxCallsPerDay: 100,
    callInterval: 60,
    successCriteria: "",
    maxAttempts: 3,
    complianceSettings: {
      respectDnc: true,
      optOutKeyword: "STOP",
      recordingConsent: true
    }
  });

  const loadData = useCallback(async () => {
    try {
      const [agentsData, contactsData, existingCampaign] = await Promise.all([
        agentAPI.getAll(),
        contactAPI.getAll(),
        campaignId ? campaignAPI.getById(campaignId) : Promise.resolve<CampaignDetail | null>(null),
      ]);
      setAgents(agentsData || []);
      setContacts(contactsData || []);

      if (existingCampaign) {
        const successCriteria = existingCampaign.success_criteria as {
          criteria?: string;
          maxAttempts?: number;
        } | null;
        const compliance = existingCampaign.compliance_settings as {
          respectDnc?: boolean;
          optOutKeyword?: string;
          recordingConsent?: boolean;
        } | null;

        if (existingCampaign.scheduled_start) {
          setDate(new Date(existingCampaign.scheduled_start));
        }

        setFormData(prev => ({
          ...prev,
          name: existingCampaign.name || "",
          description: existingCampaign.description || "",
          agent: existingCampaign.agent_id || "",
          selectedContacts: existingCampaign.campaign_contacts
            ?.map(cc => cc.contacts?.id)
            .filter((id): id is string => Boolean(id)) || [],
          scheduleType: existingCampaign.scheduled_start ? "scheduled" : "immediate",
          successCriteria: successCriteria?.criteria || "",
          maxAttempts: successCriteria?.maxAttempts ?? 3,
          complianceSettings: {
            respectDnc: compliance?.respectDnc ?? true,
            optOutKeyword: compliance?.optOutKeyword ?? "STOP",
            recordingConsent: compliance?.recordingConsent ?? true,
          },
        }));
      }
    } catch (error) {
      console.error("Error loading data:", error);
      toast.error("Failed to load campaign data");
    } finally {
      setIsLoading(false);
    }
  }, [campaignId]);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user, loadData]);

  const handleSave = async (launch = false) => {
    if (!formData.name) {
      toast.error("Please enter a campaign name");
      return;
    }
    if (!formData.agent) {
      toast.error("Please select an agent");
      return;
    }

    setIsSaving(true);
    let launchedCampaignId: string | null = null;
    try {
      const payload = {
        name: formData.name,
        description: formData.description,
        agent_id: formData.agent,
        status: launch ? 'active' : 'draft',
        scheduled_start: formData.scheduleType === 'scheduled' && date ? date.toISOString() : null,
        scheduled_end: null as string | null,
        success_criteria: { criteria: formData.successCriteria, maxAttempts: formData.maxAttempts },
        compliance_settings: formData.complianceSettings
      };

      if (isEditMode && campaignId) {
        await campaignAPI.update(campaignId, payload);
        await campaignAPI.syncContacts(campaignId, formData.selectedContacts);
        toast.success(launch ? "Campaign updated and launched!" : "Campaign updated successfully");
      } else {
        const campaign = await campaignAPI.create(payload);
        launchedCampaignId = campaign?.id ?? null;
        if (formData.selectedContacts.length > 0 && campaign) {
          await campaignAPI.addContacts(campaign.id, formData.selectedContacts);
        }
        toast.success(launch ? "Campaign launched successfully!" : "Campaign saved as draft");
      }

      // Launch now (not scheduled): start dialing the campaign's contacts immediately.
      if (launch && !(formData.scheduleType === 'scheduled' && date)) {
        const id = isEditMode && campaignId ? campaignId : launchedCampaignId;
        if (id) {
          const { data, error } = await supabase.functions.invoke('campaign-runner', { body: { campaignId: id, limit: 10 } });
          if (error || data?.error) {
            toast.error("Campaign saved, but dialing failed", { description: data?.error || error?.message, duration: 15000 });
          } else if (data?.lastError) {
            toast.error("Twilio could not place the call", { description: data.lastError, duration: 15000 });
          } else {
            toast.success(`Dialing started: ${data?.dialed ?? 0} call(s) placed`);
          }
        }
      }

      navigate("/campaigns");
    } catch (error) {
      console.error("Error saving campaign:", error);
      toast.error("Failed to save campaign");
    } finally {
      setIsSaving(false);
    }
  };

  const toggleContactSelection = (contactId: string) => {
    setFormData(prev => ({
      ...prev,
      selectedContacts: prev.selectedContacts.includes(contactId)
        ? prev.selectedContacts.filter(id => id !== contactId)
        : [...prev.selectedContacts, contactId]
    }));
  };

  const selectedContactsCount = formData.selectedContacts.length;

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/campaigns")}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-foreground">
            {isEditMode ? "Edit Campaign" : "Create Campaign"}
          </h1>
          <p className="text-muted-foreground">
            {isEditMode ? "Update your calling campaign" : "Set up your calling campaign"}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => handleSave(false)} disabled={isSaving}>
            <Save className="w-4 h-4 mr-2" />
            {isSaving ? "Saving..." : "Save Draft"}
          </Button>
          <Button onClick={() => handleSave(true)} disabled={isSaving}>
            <Play className="w-4 h-4 mr-2" />
            {isSaving ? "Launching..." : "Launch Campaign"}
          </Button>
        </div>
      </div>

      <Tabs value={currentTab} onValueChange={setCurrentTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="basic">Basic Info</TabsTrigger>
          <TabsTrigger value="contacts">Contacts</TabsTrigger>
          <TabsTrigger value="schedule">Schedule</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5" />
                Campaign Information
              </CardTitle>
              <CardDescription>
                Basic configuration for your campaign
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Campaign Name *</Label>
                <Input
                  id="name"
                  placeholder="e.g., Q4 Lead Generation, Customer Satisfaction Survey"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Describe the purpose and goals of this campaign..."
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="objective">Campaign Objective</Label>
                <Select value={formData.objective} onValueChange={(value) => setFormData({...formData, objective: value})}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select campaign objective" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="lead-generation">Lead Generation</SelectItem>
                    <SelectItem value="lead-qualification">Lead Qualification</SelectItem>
                    <SelectItem value="customer-support">Customer Support</SelectItem>
                    <SelectItem value="survey">Survey & Feedback</SelectItem>
                    <SelectItem value="appointment">Appointment Setting</SelectItem>
                    <SelectItem value="follow-up">Follow-up Calls</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="agent">Assigned Agent *</Label>
                <Select value={formData.agent} onValueChange={(value) => setFormData({...formData, agent: value})}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select an AI agent" />
                  </SelectTrigger>
                  <SelectContent>
                    {agents.length === 0 ? (
                      <SelectItem value="none" disabled>No agents available - create one first</SelectItem>
                    ) : (
                      agents.map((agent) => (
                        <SelectItem key={agent.id} value={agent.id} disabled={!agent.is_active}>
                          {agent.name} {!agent.is_active && "(Inactive)"}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="success">Success Criteria</Label>
                <Textarea
                  id="success"
                  placeholder="Define what constitutes a successful call (e.g., appointment booked, lead qualified, survey completed)..."
                  value={formData.successCriteria}
                  onChange={(e) => setFormData({...formData, successCriteria: e.target.value})}
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="contacts" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Select Contacts
              </CardTitle>
              <CardDescription>
                Choose contacts to include in this campaign
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {contacts.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No contacts available. Add contacts first to include them in campaigns.
                  <Button variant="link" onClick={() => navigate('/contacts')}>Go to Contacts</Button>
                </div>
              ) : (
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {contacts.map((contact) => (
                    <div
                      key={contact.id}
                      className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                        formData.selectedContacts.includes(contact.id)
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/50'
                      }`}
                      onClick={() => toggleContactSelection(contact.id)}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-medium">{contact.first_name} {contact.last_name}</h4>
                          <p className="text-sm text-muted-foreground">
                            {contact.email || contact.phone || 'No contact info'} • {contact.company || 'No company'}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className={`w-4 h-4 rounded border-2 ${
                            formData.selectedContacts.includes(contact.id)
                              ? 'bg-primary border-primary'
                              : 'border-border'
                          }`} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {selectedContactsCount > 0 && (
                <div className="p-4 bg-accent rounded-lg">
                  <h4 className="font-medium mb-2">Campaign Summary</h4>
                  <div className="text-sm">
                    <span className="text-muted-foreground">Selected Contacts:</span>
                    <span className="font-medium ml-2">{selectedContactsCount}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="schedule" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Schedule Settings
              </CardTitle>
              <CardDescription>
                Configure when and how calls are made
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <Label>Campaign Start</Label>
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <input
                      type="radio"
                      id="immediate"
                      checked={formData.scheduleType === "immediate"}
                      onChange={() => setFormData({...formData, scheduleType: "immediate"})}
                    />
                    <Label htmlFor="immediate">Start Immediately</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input
                      type="radio"
                      id="scheduled"
                      checked={formData.scheduleType === "scheduled"}
                      onChange={() => setFormData({...formData, scheduleType: "scheduled"})}
                    />
                    <Label htmlFor="scheduled">Schedule for Later</Label>
                  </div>
                </div>

                {formData.scheduleType === "scheduled" && (
                  <div className="ml-6">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="gap-2">
                          <CalendarIcon className="w-4 h-4" />
                          {date ? format(date, "PPP") : "Pick a date"}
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
                  </div>
                )}
              </div>

              <Separator />

              <div className="space-y-4">
                <Label>Call Hours</Label>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="startTime">Start Time</Label>
                    <Input
                      id="startTime"
                      type="time"
                      value={formData.callHours.start}
                      onChange={(e) => setFormData({
                        ...formData,
                        callHours: {...formData.callHours, start: e.target.value}
                      })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="endTime">End Time</Label>
                    <Input
                      id="endTime"
                      type="time"
                      value={formData.callHours.end}
                      onChange={(e) => setFormData({
                        ...formData,
                        callHours: {...formData.callHours, end: e.target.value}
                      })}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="timezone">Time Zone</Label>
                <Select value={formData.timeZone} onValueChange={(value) => setFormData({...formData, timeZone: value})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UTC">UTC</SelectItem>
                    <SelectItem value="EST">Eastern Time (EST)</SelectItem>
                    <SelectItem value="CST">Central Time (CST)</SelectItem>
                    <SelectItem value="MST">Mountain Time (MST)</SelectItem>
                    <SelectItem value="PST">Pacific Time (PST)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="maxCalls">Max Calls per Day</Label>
                  <Input
                    id="maxCalls"
                    type="number"
                    value={formData.maxCallsPerDay}
                    onChange={(e) => setFormData({...formData, maxCallsPerDay: parseInt(e.target.value) || 100})}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="interval">Call Interval (minutes)</Label>
                  <Input
                    id="interval"
                    type="number"
                    value={formData.callInterval}
                    onChange={(e) => setFormData({...formData, callInterval: parseInt(e.target.value) || 60})}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Campaign Settings</CardTitle>
              <CardDescription>
                Configure call behavior and compliance settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="maxAttempts">Maximum Call Attempts</Label>
                <Select 
                  value={formData.maxAttempts.toString()} 
                  onValueChange={(value) => setFormData({...formData, maxAttempts: parseInt(value)})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 attempt</SelectItem>
                    <SelectItem value="2">2 attempts</SelectItem>
                    <SelectItem value="3">3 attempts</SelectItem>
                    <SelectItem value="5">5 attempts</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-medium">Compliance Settings</h4>
                
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label>Respect Do Not Call List</Label>
                    <p className="text-sm text-muted-foreground">
                      Automatically exclude numbers on DNC lists
                    </p>
                  </div>
                  <Switch
                    checked={formData.complianceSettings.respectDnc}
                    onCheckedChange={(checked) => setFormData({
                      ...formData,
                      complianceSettings: {...formData.complianceSettings, respectDnc: checked}
                    })}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label>Recording Consent</Label>
                    <p className="text-sm text-muted-foreground">
                      Announce that calls are being recorded
                    </p>
                  </div>
                  <Switch
                    checked={formData.complianceSettings.recordingConsent}
                    onCheckedChange={(checked) => setFormData({
                      ...formData,
                      complianceSettings: {...formData.complianceSettings, recordingConsent: checked}
                    })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="optOut">Opt-Out Keyword</Label>
                  <Input
                    id="optOut"
                    value={formData.complianceSettings.optOutKeyword}
                    onChange={(e) => setFormData({
                      ...formData,
                      complianceSettings: {...formData.complianceSettings, optOutKeyword: e.target.value}
                    })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
