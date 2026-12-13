import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Bot, Play, Save, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { agentAPI } from "@/lib/api";
import { toast } from "sonner";

const voices = [
  { id: "alloy", name: "Alloy", gender: "Neutral", accent: "American", description: "Balanced and versatile" },
  { id: "echo", name: "Echo", gender: "Male", accent: "American", description: "Clear and professional" },
  { id: "fable", name: "Fable", gender: "Male", accent: "British", description: "Warm and storytelling" },
  { id: "onyx", name: "Onyx", gender: "Male", accent: "American", description: "Deep and authoritative" },
  { id: "nova", name: "Nova", gender: "Female", accent: "American", description: "Energetic and friendly" },
  { id: "shimmer", name: "Shimmer", gender: "Female", accent: "American", description: "Soft and welcoming" }
];

export default function AgentEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [currentTab, setCurrentTab] = useState("basic");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [playingVoice, setPlayingVoice] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    voice: "",
    language: "english",
    tone: [50],
    formality: [50],
    speakingPace: [50],
    knowledgeBase: "",
    firstMessage: "",
    fallbackResponse: "",
    crmIntegration: false,
    recordCalls: true,
    transcript: true,
    isActive: true
  });

  const loadAgent = useCallback(async () => {
    try {
      const agent = await agentAPI.getById(id!);
      if (agent) {
        const voiceSettings = agent.voice_settings as { voice_id?: string; language?: string } | null;
        const personalitySettings = agent.personality_settings as {
          tone?: number;
          formality?: number;
          speaking_pace?: number;
          first_message?: string;
          fallback_response?: string;
        } | null;
        const conversationFlow = agent.conversation_flow as {
          crm_integration?: boolean;
          record_calls?: boolean;
          generate_transcript?: boolean;
        } | null;

        setFormData({
          name: agent.name || "",
          description: agent.description || "",
          voice: voiceSettings?.voice_id || "",
          language: voiceSettings?.language || "english",
          tone: [personalitySettings?.tone || 50],
          formality: [personalitySettings?.formality || 50],
          speakingPace: [personalitySettings?.speaking_pace || 50],
          knowledgeBase: agent.knowledge_base || "",
          firstMessage: personalitySettings?.first_message || "",
          fallbackResponse: personalitySettings?.fallback_response || "",
          crmIntegration: conversationFlow?.crm_integration || false,
          recordCalls: conversationFlow?.record_calls !== false,
          transcript: conversationFlow?.generate_transcript !== false,
          isActive: agent.is_active !== false
        });
      }
    } catch (error) {
      console.error("Error loading agent:", error);
      toast.error("Failed to load agent");
      navigate("/agents");
    } finally {
      setIsLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    if (id && user) {
      loadAgent();
    }
  }, [id, user, loadAgent]);

  const handleSave = async () => {
    if (!formData.name) {
      toast.error("Please enter an agent name");
      return;
    }

    if (!formData.voice) {
      toast.error("Please select a voice");
      return;
    }

    try {
      setIsSaving(true);
      await agentAPI.update(id!, {
        name: formData.name,
        description: formData.description,
        is_active: formData.isActive,
        knowledge_base: formData.knowledgeBase,
        voice_settings: {
          voice_id: formData.voice,
          language: formData.language
        },
        personality_settings: {
          tone: formData.tone[0],
          formality: formData.formality[0],
          speaking_pace: formData.speakingPace[0],
          first_message: formData.firstMessage,
          fallback_response: formData.fallbackResponse
        },
        conversation_flow: {
          crm_integration: formData.crmIntegration,
          record_calls: formData.recordCalls,
          generate_transcript: formData.transcript
        }
      });
      toast.success("Agent updated successfully!");
      navigate("/agents");
    } catch (error) {
      console.error("Error updating agent:", error);
      toast.error("Failed to update agent");
    } finally {
      setIsSaving(false);
    }
  };

  const playVoiceSample = (voiceId: string) => {
    try {
      setPlayingVoice(voiceId);
      const voiceInfo = voices.find(v => v.id === voiceId);
      const sampleText = `Hello! I'm ${voiceInfo?.name}. ${voiceInfo?.description}.`;
      
      const utterance = new SpeechSynthesisUtterance(sampleText);
      utterance.onend = () => setPlayingVoice(null);
      utterance.onerror = () => {
        setPlayingVoice(null);
        toast.error("Failed to play voice sample");
      };
      
      window.speechSynthesis.speak(utterance);
    } catch (error) {
      setPlayingVoice(null);
      toast.error("Failed to play voice sample");
    }
  };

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
        <Button variant="ghost" size="icon" onClick={() => navigate("/agents")}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-foreground">Edit Agent</h1>
          <p className="text-muted-foreground">Update your AI calling agent configuration</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleSave} disabled={isSaving}>
            <Save className="w-4 h-4 mr-2" />
            {isSaving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>

      <Tabs value={currentTab} onValueChange={setCurrentTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="basic">Basic Info</TabsTrigger>
          <TabsTrigger value="voice">Voice & Personality</TabsTrigger>
          <TabsTrigger value="knowledge">Knowledge Base</TabsTrigger>
          <TabsTrigger value="integrations">Integrations</TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bot className="w-5 h-5" />
                Agent Information
              </CardTitle>
              <CardDescription>
                Basic configuration for your AI agent
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label>Agent Active</Label>
                  <p className="text-sm text-muted-foreground">Enable or disable this agent</p>
                </div>
                <Switch
                  checked={formData.isActive}
                  onCheckedChange={(checked) => setFormData({...formData, isActive: checked})}
                />
              </div>
              
              <Separator />

              <div className="space-y-2">
                <Label htmlFor="name">Agent Name</Label>
                <Input
                  id="name"
                  placeholder="e.g., Sales Pro, Support Helper"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Describe what this agent does and its purpose..."
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="language">Language</Label>
                <Select value={formData.language} onValueChange={(value) => setFormData({...formData, language: value})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="english">English</SelectItem>
                    <SelectItem value="spanish">Spanish</SelectItem>
                    <SelectItem value="french">French</SelectItem>
                    <SelectItem value="german">German</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="firstMessage">First Message</Label>
                <Textarea
                  id="firstMessage"
                  placeholder="Hello! This is [Agent Name] from [Company]. How are you today?"
                  value={formData.firstMessage}
                  onChange={(e) => setFormData({...formData, firstMessage: e.target.value})}
                  rows={2}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="voice" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Voice Selection</CardTitle>
              <CardDescription>
                Choose the voice and personality for your agent
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Voice</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {voices.map((voice) => (
                    <div
                      key={voice.id}
                      className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                        formData.voice === voice.id 
                          ? 'border-primary bg-primary/5' 
                          : 'border-border hover:border-primary/50'
                      }`}
                      onClick={() => setFormData({...formData, voice: voice.id})}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-medium">{voice.name}</h4>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            playVoiceSample(voice.id);
                          }}
                          disabled={playingVoice === voice.id}
                        >
                          <Play className={`w-3 h-3 ${playingVoice === voice.id ? 'animate-pulse' : ''}`} />
                        </Button>
                      </div>
                      <p className="text-sm text-muted-foreground mb-1">{voice.gender} • {voice.accent}</p>
                      <p className="text-sm text-muted-foreground">{voice.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              <div className="space-y-6">
                <h4 className="font-medium">Personality Settings</h4>
                
                <div className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <Label>Tone</Label>
                      <span className="text-sm text-muted-foreground">
                        {formData.tone[0] < 33 ? 'Serious' : formData.tone[0] > 66 ? 'Casual' : 'Professional'}
                      </span>
                    </div>
                    <Slider
                      value={formData.tone}
                      onValueChange={(value) => setFormData({...formData, tone: value})}
                      max={100}
                      step={1}
                    />
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <Label>Formality</Label>
                      <span className="text-sm text-muted-foreground">
                        {formData.formality[0] < 33 ? 'Informal' : formData.formality[0] > 66 ? 'Very Formal' : 'Formal'}
                      </span>
                    </div>
                    <Slider
                      value={formData.formality}
                      onValueChange={(value) => setFormData({...formData, formality: value})}
                      max={100}
                      step={1}
                    />
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <Label>Speaking Pace</Label>
                      <span className="text-sm text-muted-foreground">
                        {formData.speakingPace[0] < 33 ? 'Slow' : formData.speakingPace[0] > 66 ? 'Fast' : 'Normal'}
                      </span>
                    </div>
                    <Slider
                      value={formData.speakingPace}
                      onValueChange={(value) => setFormData({...formData, speakingPace: value})}
                      max={100}
                      step={1}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="knowledge" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Knowledge Base</CardTitle>
              <CardDescription>
                Configure the agent's knowledge
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Knowledge Base Content</Label>
                <Textarea
                  placeholder="Enter information that the agent should know about your company, products, services, etc..."
                  value={formData.knowledgeBase}
                  onChange={(e) => setFormData({...formData, knowledgeBase: e.target.value})}
                  rows={8}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="fallback">Fallback Response</Label>
                <Textarea
                  id="fallback"
                  placeholder="What should the agent say when it doesn't know how to respond?"
                  value={formData.fallbackResponse}
                  onChange={(e) => setFormData({...formData, fallbackResponse: e.target.value})}
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="integrations" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Integration Settings</CardTitle>
              <CardDescription>
                Configure external service connections
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label>CRM Integration</Label>
                  <p className="text-sm text-muted-foreground">
                    Sync call data with your CRM
                  </p>
                </div>
                <Switch
                  checked={formData.crmIntegration}
                  onCheckedChange={(checked) => setFormData({...formData, crmIntegration: checked})}
                />
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label>Record Calls</Label>
                  <p className="text-sm text-muted-foreground">
                    Save call recordings for review
                  </p>
                </div>
                <Switch
                  checked={formData.recordCalls}
                  onCheckedChange={(checked) => setFormData({...formData, recordCalls: checked})}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label>Generate Transcripts</Label>
                  <p className="text-sm text-muted-foreground">
                    Automatically transcribe conversations
                  </p>
                </div>
                <Switch
                  checked={formData.transcript}
                  onCheckedChange={(checked) => setFormData({...formData, transcript: checked})}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
