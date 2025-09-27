export default function Monitoring() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-foreground">Live Monitoring</h1>
        <p className="text-muted-foreground">Monitor active calls and agent performance in real-time</p>
      </div>
      
      <div className="bg-card border border-border rounded-lg p-8 shadow-card text-center">
        <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
          <span className="text-2xl">📊</span>
        </div>
        <h2 className="text-xl font-semibold text-foreground mb-2">Live Call Monitoring</h2>
        <p className="text-muted-foreground mb-4">Real-time dashboard for active calls and performance</p>
        <div className="bg-success/10 text-success px-4 py-2 rounded-md inline-block">
          No active calls at the moment
        </div>
      </div>
    </div>
  );
}