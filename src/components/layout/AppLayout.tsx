import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/contexts/AuthContext";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { LogOut, Plus, Settings } from "lucide-react";

const ROUTE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/agents": "AI Agents",
  "/campaigns": "Campaigns",
  "/contacts": "Contacts",
  "/monitoring": "Live Monitoring",
  "/history": "Call History",
  "/analytics": "Analytics",
  "/settings": "Settings",
};

function getPageTitle(pathname: string): string {
  const match = Object.keys(ROUTE_TITLES).find(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  return match ? ROUTE_TITLES[match] : "Workspace";
}

function getInitials(email?: string): string {
  if (!email) return "U";
  const namePart = email.split("@")[0];
  return namePart.slice(0, 2).toUpperCase();
}

export function AppLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  const handleSignOut = async () => {
    const { error } = await signOut();
    if (error) {
      toast({
        title: "Error signing out",
        description: error.message,
        variant: "destructive"
      });
    } else {
      toast({
        title: "Signed out successfully",
        description: "You have been signed out of your account."
      });
      navigate('/auth');
    }
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full font-inter bg-background">
        <AppSidebar />

        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Bar */}
          <header className="h-14 border-b border-border bg-card/90 backdrop-blur flex items-center justify-between px-4 sm:px-6 sticky top-0 z-20">
            <div className="flex items-center gap-3">
              <SidebarTrigger />
              <div className="h-4 w-px bg-border hidden sm:block" />
              <span className="text-sm font-medium text-foreground">
                {getPageTitle(location.pathname)}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                className="hidden sm:inline-flex gap-1.5 h-8"
                onClick={() => navigate("/campaigns/create")}
              >
                <Plus className="h-3.5 w-3.5" />
                New Campaign
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 gap-2 px-2 rounded-full border border-border bg-background"
                  >
                    <span className="h-6 w-6 rounded-full bg-primary/10 text-primary text-xs font-semibold flex items-center justify-center">
                      {getInitials(user?.email)}
                    </span>
                    <span className="hidden md:inline text-xs font-medium text-foreground max-w-[160px] truncate">
                      {user?.email}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <div className="px-2 py-1.5">
                    <p className="text-xs font-medium text-foreground truncate">{user?.email}</p>
                    <p className="text-[11px] text-muted-foreground">Authenticated session</p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate("/settings")}>
                    <Settings className="mr-2 h-4 w-4" />
                    Workspace Settings
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleSignOut} className="text-destructive focus:text-destructive">
                    <LogOut className="mr-2 h-4 w-4" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          {/* Main Content Area */}
          <main className="flex-1 bg-background">
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
