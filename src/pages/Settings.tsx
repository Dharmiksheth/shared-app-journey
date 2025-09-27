export default function Settings() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-foreground">Settings</h1>
        <p className="text-muted-foreground">Configure your account, integrations, and preferences</p>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-lg p-6 shadow-card">
          <h2 className="text-lg font-semibold text-foreground mb-4">Account Settings</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-foreground">Profile Information</span>
              <button className="text-xs text-primary hover:text-primary/80">Edit</button>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-foreground">Security Settings</span>
              <button className="text-xs text-primary hover:text-primary/80">Manage</button>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-foreground">Notifications</span>
              <button className="text-xs text-primary hover:text-primary/80">Configure</button>
            </div>
          </div>
        </div>
        
        <div className="bg-card border border-border rounded-lg p-6 shadow-card">
          <h2 className="text-lg font-semibold text-foreground mb-4">Integrations</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-foreground">CRM Integration</span>
              <span className="text-xs bg-muted text-muted-foreground px-2 py-1 rounded-full">Not Connected</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-foreground">Voice Services</span>
              <span className="text-xs bg-success text-success-foreground px-2 py-1 rounded-full">Connected</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-foreground">Calendar Sync</span>
              <span className="text-xs bg-muted text-muted-foreground px-2 py-1 rounded-full">Not Connected</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}