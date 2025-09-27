export default function History() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-foreground">Call History</h1>
        <p className="text-muted-foreground">Review past calls, recordings, and transcripts</p>
      </div>
      
      <div className="bg-card border border-border rounded-lg p-8 shadow-card text-center">
        <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
          <span className="text-2xl">🕐</span>
        </div>
        <h2 className="text-xl font-semibold text-foreground mb-2">Call History</h2>
        <p className="text-muted-foreground mb-4">Access recordings, transcripts, and call analytics</p>
        <button className="bg-secondary text-secondary-foreground px-6 py-2 rounded-md hover:bg-secondary/90 transition-colors">
          View All Calls
        </button>
      </div>
    </div>
  );
}