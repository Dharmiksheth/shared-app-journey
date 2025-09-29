import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Phone, Bot, Megaphone, Users, Activity, BarChart3 } from "lucide-react";

const Index = () => {
  const { user } = useAuth();

  if (user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-8">
        <Card className="w-full max-w-4xl">
          <CardHeader className="text-center">
            <div className="flex items-center justify-center gap-2 mb-4">
              <div className="p-2 bg-primary rounded-lg">
                <Phone className="h-6 w-6 text-primary-foreground" />
              </div>
              <Bot className="h-8 w-8 text-primary" />
            </div>
            <CardTitle className="text-4xl font-bold">
              Welcome back to AI Caller
            </CardTitle>
            <CardDescription className="text-xl mt-4">
              Continue managing your intelligent calling campaigns
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <div className="flex justify-center mb-8">
              <Link to="/dashboard">
                <Button size="lg" className="text-lg px-8">
                  Go to Dashboard
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Link to="/agents" className="group">
                <Card className="hover:shadow-md transition-shadow cursor-pointer">
                  <CardContent className="p-4 text-center">
                    <Bot className="h-8 w-8 mx-auto mb-2 text-primary group-hover:scale-110 transition-transform" />
                    <p className="font-medium">AI Agents</p>
                  </CardContent>
                </Card>
              </Link>
              <Link to="/campaigns" className="group">
                <Card className="hover:shadow-md transition-shadow cursor-pointer">
                  <CardContent className="p-4 text-center">
                    <Megaphone className="h-8 w-8 mx-auto mb-2 text-primary group-hover:scale-110 transition-transform" />
                    <p className="font-medium">Campaigns</p>
                  </CardContent>
                </Card>
              </Link>
              <Link to="/contacts" className="group">
                <Card className="hover:shadow-md transition-shadow cursor-pointer">
                  <CardContent className="p-4 text-center">
                    <Users className="h-8 w-8 mx-auto mb-2 text-primary group-hover:scale-110 transition-transform" />
                    <p className="font-medium">Contacts</p>
                  </CardContent>
                </Card>
              </Link>
              <Link to="/analytics" className="group">
                <Card className="hover:shadow-md transition-shadow cursor-pointer">
                  <CardContent className="p-4 text-center">
                    <BarChart3 className="h-8 w-8 mx-auto mb-2 text-primary group-hover:scale-110 transition-transform" />
                    <p className="font-medium">Analytics</p>
                  </CardContent>
                </Card>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-8">
      <Card className="w-full max-w-4xl">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="p-2 bg-primary rounded-lg">
              <Phone className="h-6 w-6 text-primary-foreground" />
            </div>
            <Bot className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="text-4xl font-bold">
            Welcome to AI Caller
          </CardTitle>
          <CardDescription className="text-xl mt-4">
            Your intelligent calling agent platform for InfoTech companies
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center">
          <p className="text-lg mb-8">
            Automate your customer outreach, lead qualification, and support operations 
            with AI-powered calling agents that conduct natural, human-like conversations.
          </p>
          
          <div className="flex justify-center gap-4 mb-8">
            <Link to="/auth">
              <Button size="lg" className="text-lg px-8">
                Get Started
              </Button>
            </Link>
            <Link to="/auth">
              <Button variant="outline" size="lg" className="text-lg px-8">
                Sign In
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="border-0 shadow-sm">
              <CardContent className="p-6 text-center">
                <Bot className="h-12 w-12 mx-auto mb-4 text-primary" />
                <h3 className="text-xl font-semibold mb-2">AI Voice Agents</h3>
                <p className="text-muted-foreground">Create and customize intelligent calling agents with specific personas and conversation flows</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm">
              <CardContent className="p-6 text-center">
                <Megaphone className="h-12 w-12 mx-auto mb-4 text-primary" />
                <h3 className="text-xl font-semibold mb-2">Campaign Management</h3>
                <p className="text-muted-foreground">Schedule and manage multiple calling campaigns with different objectives and targeting</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm">
              <CardContent className="p-6 text-center">
                <Activity className="h-12 w-12 mx-auto mb-4 text-primary" />
                <h3 className="text-xl font-semibold mb-2">Real-time Monitoring</h3>
                <p className="text-muted-foreground">Monitor live calls, track performance, and analyze conversation outcomes in real-time</p>
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Index;
