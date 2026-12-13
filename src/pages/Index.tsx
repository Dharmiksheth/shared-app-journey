import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, PhoneCall, Radio, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BrandMark } from "@/components/BrandMark";
import { useAuth } from "@/contexts/AuthContext";

const Index = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandMark size="sm" />
            <span className="font-semibold tracking-tight text-base">AI Caller</span>
            <span className="hidden sm:inline-block text-xs text-muted-foreground border border-border rounded px-1.5 py-0.5 font-medium">
              Voice Ops
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
            <a href="#capabilities" className="hover:text-foreground transition-colors">
              Capabilities
            </a>
            <a href="#architecture" className="hover:text-foreground transition-colors">
              Architecture
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <Link to="/dashboard">
                <Button size="sm" className="gap-1.5">
                  Open Console
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/auth">
                  <Button variant="ghost" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link to="/auth">
                  <Button size="sm" className="gap-1.5">
                    Get started
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-6 pt-16 pb-20 lg:pt-24 lg:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
                <span className="h-2 w-2 rounded-full bg-success" />
                Twilio Voice + Gemini Conversation Engine
              </div>

              <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-foreground leading-[1.12]">
                Autonomous voice operations with live human oversight.
              </h1>

              <p className="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
                Configure persona-driven AI calling agents, run compliant outbound campaigns,
                and monitor live Twilio calls with real-time transcripts, call transfer, and
                automatic opt-out enforcement.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {user ? (
                  <Link to="/dashboard">
                    <Button size="lg" className="gap-2">
                      Go to Dashboard
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                ) : (
                  <>
                    <Link to="/auth">
                      <Button size="lg" className="gap-2">
                        Launch Workspace
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Link to="/auth">
                      <Button variant="outline" size="lg">
                        Sign in to existing account
                      </Button>
                    </Link>
                  </>
                )}
              </div>

              <div className="grid grid-cols-3 gap-6 pt-6 border-t border-border max-w-lg">
                <div>
                  <div className="text-sm font-semibold text-foreground">E.164 Dialing</div>
                  <div className="text-xs text-muted-foreground mt-0.5">Twilio REST + TwiML</div>
                </div>
                <div>
                  <div className="text-sm font-semibold text-foreground">Live Transcripts</div>
                  <div className="text-xs text-muted-foreground mt-0.5">Supabase Realtime</div>
                </div>
                <div>
                  <div className="text-sm font-semibold text-foreground">DNC Guardrails</div>
                  <div className="text-xs text-muted-foreground mt-0.5">Auto opt-out & RLS</div>
                </div>
              </div>
            </div>

            {/* Live Call Telemetry Preview Panel */}
            <div className="lg:col-span-5">
              <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
                <div className="px-4 py-3 border-b border-border bg-muted/40 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Radio className="h-3.5 w-3.5 text-success" />
                    <span className="text-xs font-medium text-foreground">Live Call Monitor</span>
                  </div>
                  <Badge variant="secondary" className="text-[11px] font-mono">
                    IN_PROGRESS • 01:42
                  </Badge>
                </div>

                <div className="p-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between pb-3 border-b border-border/70">
                    <div>
                      <div className="font-medium text-foreground">Jordan Lee — Northstar Systems</div>
                      <div className="text-xs text-muted-foreground">+1 (415) 555-0192 • Agent: Inbound Qualifier</div>
                    </div>
                    <Badge className="bg-success/15 text-success hover:bg-success/20 border-0">
                      Connected
                    </Badge>
                  </div>

                  <div className="space-y-2.5">
                    <div className="rounded-lg bg-muted/60 p-3">
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1">
                        <span className="font-medium text-foreground">AI Agent</span>
                        <span className="font-mono">00:08</span>
                      </div>
                      <p className="text-xs text-foreground/90 leading-relaxed">
                        Hi Jordan, following up on your team’s inquiry about automated outbound qualification. Are you currently handling follow-ups manually?
                      </p>
                    </div>

                    <div className="rounded-lg border border-border bg-background p-3">
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1">
                        <span className="font-medium text-foreground">Contact</span>
                        <span className="font-mono">00:19</span>
                      </div>
                      <p className="text-xs text-foreground/90 leading-relaxed">
                        Yes, we have about 200 inbound leads a week and want an agent to screen them before routing to sales.
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-border/70 flex items-center justify-between text-xs text-muted-foreground">
                    <span>Lead Score: <strong className="text-foreground">86 / 100</strong></span>
                    <span className="text-primary font-medium">Transfer Ready</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities Strip */}
        <section id="capabilities" className="border-t border-border bg-card">
          <div className="mx-auto max-w-6xl px-6 py-16">
            <div className="mb-10">
              <h2 className="text-2xl font-semibold tracking-tight">Built for structured calling operations</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Every workflow connects directly to your Supabase database and Twilio Voice infrastructure.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="space-y-2.5">
                <div className="h-9 w-9 rounded-lg border border-border bg-muted/50 flex items-center justify-center">
                  <SlidersHorizontal className="h-4 w-4 text-primary" />
                </div>
                <h3 className="text-base font-semibold">Configurable Voice Agents</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Control first-message greetings, fallback responses, speaking pace, voice selection, and product knowledge bases per agent.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="h-9 w-9 rounded-lg border border-border bg-muted/50 flex items-center justify-center">
                  <PhoneCall className="h-4 w-4 text-primary" />
                </div>
                <h3 className="text-base font-semibold">Campaign Runner & Dialing</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Import contacts via CSV, assign target segments to campaigns, launch automated dialing, and track per-contact status.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="h-9 w-9 rounded-lg border border-border bg-muted/50 flex items-center justify-center">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                </div>
                <h3 className="text-base font-semibold">Live Monitoring & Compliance</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Stream transcripts in real time, transfer or terminate active calls, review call recordings, and enforce automatic DNC opt-outs.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Architecture Strip */}
        <section id="architecture" className="border-t border-border bg-background">
          <div className="mx-auto max-w-6xl px-6 py-12">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <h2 className="text-lg font-semibold">Call Pipeline Architecture</h2>
                <p className="text-sm text-muted-foreground">
                  End-to-end orchestration via Supabase Edge Functions and Twilio webhooks.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                  1. twilio-call
                </span>
                <span className="text-muted-foreground">→</span>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                  2. twilio-twiml
                </span>
                <span className="text-muted-foreground">→</span>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                  3. twilio-gather
                </span>
                <span className="text-muted-foreground">→</span>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                  4. webhook-handler
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Index;
