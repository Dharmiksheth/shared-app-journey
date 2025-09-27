export default function Analytics() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-foreground">Analytics & Reports</h1>
        <p className="text-muted-foreground">Comprehensive insights and performance analytics</p>
      </div>
      
      <div className="bg-card border border-border rounded-lg p-8 shadow-card text-center">
        <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
          <span className="text-2xl">📈</span>
        </div>
        <h2 className="text-xl font-semibold text-foreground mb-2">Analytics Dashboard</h2>
        <p className="text-muted-foreground mb-4">Advanced reporting and performance metrics</p>
        <button className="bg-accent text-accent-foreground px-6 py-2 rounded-md hover:bg-accent/90 transition-colors">
          Generate Report
        </button>
      </div>
    </div>
  );
}