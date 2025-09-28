import { useState } from "react";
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
import { ArrowLeft, Calendar as CalendarIcon, Users, Target, Clock, Save, Play } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";

const mockAgents = [
  { id: "1", name: "Sales Pro", status: "active" },
  { id: "2", name: "Support Helper", status: "active" },
  { id: "3", name: "Survey Collector", status: "inactive" }
];

const mockContactLists = [
  { id: "1", name: "Q4 Prospects", count: 1500, lastUpdated: "2024-01-15" },
  { id: "2", name: "Existing Customers", count: 800, lastUpdated: "2024-01-10" },
  { id: "3", name: "Trial Users", count: 350, lastUpdated: "2024-01-12" }
];

export default function CampaignCreate() {
  const navigate = useNavigate();
  const [currentTab, setCurrentTab] = useState("basic");
  const [date, setDate] = useState<Date>();
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    objective: "",
    agent: "",
    contactLists: [] as string[],
    scheduleType: "immediate", // immediate, scheduled, recurring
    scheduledDate: null as Date | null,
    timeZone: "UTC",
    callHours: {
      start: "09:00",
      end: "17:00"
    },
    maxCallsPerDay: 100,
    callInterval: 60, // minutes between calls
    successCriteria: "",
    maxAttempts: 3,
    complianceSettings: {
      respectDnc: true,
      optOutKeyword: "STOP",
      recordingConsent: true
    }
  });

  const handleSave = () => {
    console.log("Saving campaign:", formData);
    navigate("/campaigns");
  };

  const handleLaunch = () => {
    console.log("Launching campaign:", formData);
    navigate("/campaigns");
  };

  const toggleContactList = (listId: string) => {
    setFormData(prev => ({
      ...prev,
      contactLists: prev.contactLists.includes(listId)
        ? prev.contactLists.filter(id => id !== listId)
        : [...prev.contactLists, listId]
    }));
  };

  const selectedContactsCount = mockContactLists
    .filter(list => formData.contactLists.includes(list.id))
    .reduce((total, list) => total + list.count, 0);

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/campaigns")}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-foreground">Create Campaign</h1>
          <p className="text-muted-foreground">Set up your calling campaign</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleSave}>
            <Save className="w-4 h-4 mr-2" />
            Save Draft
          </Button>
          <Button onClick={handleLaunch}>
            <Play className="w-4 h-4 mr-2" />
            Launch Campaign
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
                <Label htmlFor="name">Campaign Name</Label>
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
                <Label htmlFor="agent">Assigned Agent</Label>
                <Select value={formData.agent} onValueChange={(value) => setFormData({...formData, agent: value})}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select an AI agent" />
                  </SelectTrigger>
                  <SelectContent>
                    {mockAgents.map((agent) => (
                      <SelectItem key={agent.id} value={agent.id} disabled={agent.status === "inactive"}>
                        {agent.name} {agent.status === "inactive" && "(Inactive)"}
                      </SelectItem>
                    ))}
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
                Contact Lists
              </CardTitle>
              <CardDescription>
                Select the contact lists for this campaign
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                {mockContactLists.map((list) => (
                  <div
                    key={list.id}
                    className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                      formData.contactLists.includes(list.id)
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50'
                    }`}
                    onClick={() => toggleContactList(list.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium">{list.name}</h4>
                        <p className="text-sm text-muted-foreground">
                          {list.count.toLocaleString()} contacts • Last updated {list.lastUpdated}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className={`w-4 h-4 rounded border-2 ${
                          formData.contactLists.includes(list.id)
                            ? 'bg-primary border-primary'
                            : 'border-border'
                        }`} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {formData.contactLists.length > 0 && (
                <div className="p-4 bg-accent rounded-lg">
                  <h4 className="font-medium mb-2">Campaign Summary</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Total Contacts:</span>
                      <span className="font-medium ml-2">{selectedContactsCount.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Selected Lists:</span>
                      <span className="font-medium ml-2">{formData.contactLists.length}</span>
                    </div>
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
                    onChange={(e) => setFormData({...formData, maxCallsPerDay: parseInt(e.target.value)})}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="interval">Call Interval (minutes)</Label>
                  <Input
                    id="interval"
                    type="number"
                    value={formData.callInterval}
                    onChange={(e) => setFormData({...formData, callInterval: parseInt(e.target.value)})}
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
                      Ask for consent before recording calls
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
                  <Label htmlFor="optOut">Opt-out Keyword</Label>
                  <Input
                    id="optOut"
                    placeholder="e.g., STOP, REMOVE"
                    value={formData.complianceSettings.optOutKeyword}
                    onChange={(e) => setFormData({
                      ...formData,
                      complianceSettings: {...formData.complianceSettings, optOutKeyword: e.target.value}
                    })}
                  />
                  <p className="text-sm text-muted-foreground">
                    Keyword that contacts can say to be removed from the campaign
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}