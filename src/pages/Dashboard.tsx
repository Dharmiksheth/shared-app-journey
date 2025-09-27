export default function Dashboard() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground">Welcome to AI Caller - Your intelligent calling platform</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Metrics Cards */}
        <div className="bg-card border border-border rounded-lg p-6 shadow-card">
          <h3 className="text-sm font-medium text-muted-foreground">Active Calls</h3>
          <p className="text-2xl font-bold text-foreground mt-2">12</p>
          <p className="text-xs text-success mt-1">+2 from yesterday</p>
        </div>
        
        <div className="bg-card border border-border rounded-lg p-6 shadow-card">
          <h3 className="text-sm font-medium text-muted-foreground">Daily Volume</h3>
          <p className="text-2xl font-bold text-foreground mt-2">247</p>
          <p className="text-xs text-success mt-1">+15% from yesterday</p>
        </div>
        
        <div className="bg-card border border-border rounded-lg p-6 shadow-card">
          <h3 className="text-sm font-medium text-muted-foreground">Success Rate</h3>
          <p className="text-2xl font-bold text-foreground mt-2">68%</p>
          <p className="text-xs text-success mt-1">+3% this week</p>
        </div>
        
        <div className="bg-card border border-border rounded-lg p-6 shadow-card">
          <h3 className="text-sm font-medium text-muted-foreground">Conversion Rate</h3>
          <p className="text-2xl font-bold text-foreground mt-2">24%</p>
          <p className="text-xs text-destructive mt-1">-1% this week</p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-lg p-6 shadow-card">
          <h2 className="text-lg font-semibold text-foreground mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <button className="w-full bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90 transition-colors">
              Start New Campaign
            </button>
            <button className="w-full bg-accent text-accent-foreground px-4 py-2 rounded-md hover:bg-accent/90 transition-colors">
              Create AI Agent
            </button>
            <button className="w-full bg-secondary text-secondary-foreground px-4 py-2 rounded-md hover:bg-secondary/90 transition-colors">
              View Reports
            </button>
          </div>
        </div>
        
        <div className="bg-card border border-border rounded-lg p-6 shadow-card">
          <h2 className="text-lg font-semibold text-foreground mb-4">System Status</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">API Status</span>
              <span className="text-xs bg-success text-success-foreground px-2 py-1 rounded-full">Online</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Voice Services</span>
              <span className="text-xs bg-success text-success-foreground px-2 py-1 rounded-full">Active</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">AI Engine</span>
              <span className="text-xs bg-success text-success-foreground px-2 py-1 rounded-full">Running</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}