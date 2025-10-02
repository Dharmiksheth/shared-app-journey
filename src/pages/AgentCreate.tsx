import { useState } from "react";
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
import { ArrowLeft, Bot, Play, Upload, Save } from "lucide-react";
import { useNavigate } from "react-router-dom";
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

export default function AgentCreate() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [currentTab, setCurrentTab] = useState("basic");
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
    transcript: true
  });

  const handleSave = async () => {
    if (!user) {
      toast.error("You must be logged in to create an agent");
      return;
    }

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
      await agentAPI.create({
        name: formData.name,
        description: formData.description,
        is_active: true,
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
      toast.success("Agent created successfully!");
      navigate("/agents");
    } catch (error) {
      console.error("Error creating agent:", error);
      toast.error("Failed to create agent");
    } finally {
      setIsSaving(false);
    }
  };

  const handleTest = () => {
    toast.info("Test functionality coming soon");
  };

  const playVoiceSample = async (voiceId: string) => {
    try {
      setPlayingVoice(voiceId);
      const voiceInfo = voices.find(v => v.id === voiceId);
      const sampleText = `Hello! I'm ${voiceInfo?.name}. ${voiceInfo?.description}. I'm ready to help with your calls.`;

      // Get available system voices
      const availableVoices = window.speechSynthesis.getVoices();
      
      // Use browser's free Web Speech API
      const utterance = new SpeechSynthesisUtterance(sampleText);
      
      // Select the best quality voice based on gender and try to find neural/enhanced voices
      let selectedVoice = null;
      const gender = voiceInfo?.gender.toLowerCase() || 'neutral';
      
      // Priority: Google voices > Microsoft voices > Apple voices > Others
      const voicePriority = ['Google', 'Microsoft', 'Apple', 'enhanced', 'premium', 'neural'];
      
      if (gender === 'male') {
        selectedVoice = availableVoices.find(v => 
          voicePriority.some(p => v.name.includes(p)) && 
          (v.name.toLowerCase().includes('male') || v.name.toLowerCase().includes('david') || v.name.toLowerCase().includes('mark'))
        );
      } else if (gender === 'female') {
        selectedVoice = availableVoices.find(v => 
          voicePriority.some(p => v.name.includes(p)) && 
          (v.name.toLowerCase().includes('female') || v.name.toLowerCase().includes('zira') || v.name.toLowerCase().includes('samantha'))
        );
      }
      
      // Fallback to any high-quality voice
      if (!selectedVoice) {
        selectedVoice = availableVoices.find(v => 
          voicePriority.some(p => v.name.includes(p))
        ) || availableVoices[0];
      }
      
      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }
      
      // Map voice IDs to natural speech characteristics
      const voiceSettings: Record<string, { pitch: number; rate: number; volume: number }> = {
        alloy: { pitch: 1.0, rate: 0.95, volume: 0.9 },
        echo: { pitch: 0.85, rate: 0.92, volume: 0.95 },
        fable: { pitch: 1.05, rate: 0.88, volume: 0.9 },
        onyx: { pitch: 0.75, rate: 0.9, volume: 1.0 },
        nova: { pitch: 1.15, rate: 0.98, volume: 0.9 },
        shimmer: { pitch: 1.25, rate: 0.95, volume: 0.85 }
      };

      const settings = voiceSettings[voiceId] || { pitch: 1.0, rate: 0.95, volume: 0.9 };
      utterance.pitch = settings.pitch;
      utterance.rate = settings.rate;
      utterance.volume = settings.volume;

      utterance.onend = () => {
        setPlayingVoice(null);
      };

      utterance.onerror = () => {
        setPlayingVoice(null);
        toast.error("Failed to play voice sample");
      };

      window.speechSynthesis.speak(utterance);
    } catch (error) {
      console.error("Error playing voice sample:", error);
      toast.error("Failed to play voice sample");
      setPlayingVoice(null);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/agents")}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-foreground">Create New Agent</h1>
          <p className="text-muted-foreground">Configure your AI calling agent</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleTest}>
            <Play className="w-4 h-4 mr-2" />
            Test Agent
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            <Save className="w-4 h-4 mr-2" />
            {isSaving ? "Saving..." : "Save Agent"}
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
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Serious</span>
                      <span>Professional</span>
                      <span>Casual</span>
                    </div>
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
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Informal</span>
                      <span>Formal</span>
                      <span>Very Formal</span>
                    </div>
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
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Slow</span>
                      <span>Normal</span>
                      <span>Fast</span>
                    </div>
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
                Upload documents and configure the agent's knowledge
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
                <Label>Upload Documents</Label>
                <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
                  <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground mb-2">
                    Drag and drop files here, or click to browse
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Supports PDF, DOC, TXT files (max 10MB each)
                  </p>
                  <Button variant="outline" className="mt-4">
                    Choose Files
                  </Button>
                </div>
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
                Configure external integrations and call settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label>CRM Integration</Label>
                  <p className="text-sm text-muted-foreground">
                    Automatically sync call data and outcomes to your CRM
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
                    Automatically record all calls for quality and training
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
                    Create text transcripts of all conversations
                  </p>
                </div>
                <Switch
                  checked={formData.transcript}
                  onCheckedChange={(checked) => setFormData({...formData, transcript: checked})}
                />
              </div>

              <Separator />

              <div className="space-y-4">
                <Label>CRM Platform</Label>
                <Select disabled={!formData.crmIntegration}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select CRM platform" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="salesforce">Salesforce</SelectItem>
                    <SelectItem value="hubspot">HubSpot</SelectItem>
                    <SelectItem value="pipedrive">Pipedrive</SelectItem>
                    <SelectItem value="custom">Custom Integration</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}