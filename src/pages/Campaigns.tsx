export default function Campaigns() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-foreground">Campaigns</h1>
        <p className="text-muted-foreground">Create and manage your calling campaigns</p>
      </div>
      
      <div className="bg-card border border-border rounded-lg p-8 shadow-card text-center">
        <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
          <span className="text-2xl">📢</span>
        </div>
        <h2 className="text-xl font-semibold text-foreground mb-2">Campaign Management</h2>
        <p className="text-muted-foreground mb-4">Launch and monitor your calling campaigns</p>
        <button className="bg-primary text-primary-foreground px-6 py-2 rounded-md hover:bg-primary/90 transition-colors">
          Create Campaign
        </button>
      </div>
    </div>
  );
}