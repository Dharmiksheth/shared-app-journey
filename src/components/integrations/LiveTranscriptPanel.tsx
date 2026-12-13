import React, { useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Mic, User } from 'lucide-react';

interface TranscriptEntry {
  id: string;
  content: string;
  speaker: string;
  timestamp_offset: number;
  confidence_score?: number;
  created_at: string;
}

interface LiveTranscriptPanelProps {
  transcripts: TranscriptEntry[];
  isLive?: boolean;
}

export function LiveTranscriptPanel({ transcripts, isLive = false }: LiveTranscriptPanelProps) {
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new transcripts arrive
  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [transcripts]);

  const formatTimestamp = (offsetSeconds: number) => {
    const minutes = Math.floor(offsetSeconds / 60);
    const seconds = Math.floor(offsetSeconds % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const getConfidenceColor = (confidence?: number) => {
    if (!confidence) return 'secondary';
    if (confidence >= 0.9) return 'default';
    if (confidence >= 0.7) return 'secondary';
    return 'destructive';
  };

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex-shrink-0">
        <CardTitle className="flex items-center gap-2">
          <Mic className="h-5 w-5" />
          Live Transcript
          {isLive && <Badge variant="destructive">LIVE</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 p-0">
        <ScrollArea 
          ref={scrollAreaRef}
          className="h-full px-6"
        >
          <div className="space-y-3 pb-4">
            {transcripts.length === 0 ? (
              <div className="flex items-center justify-center h-32 text-muted-foreground">
                <p className="text-sm">No transcript data yet...</p>
              </div>
            ) : (
              transcripts.map((transcript) => (
                <div
                  key={transcript.id}
                  className="flex gap-3 p-3 rounded-lg bg-muted/50"
                >
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-background flex items-center justify-center">
                    {transcript.speaker !== 'agent' ? (
                      <User className="h-4 w-4" />
                    ) : (
                      <Mic className="h-4 w-4" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium capitalize">
                          {transcript.speaker === 'agent' ? 'Agent' : 'Contact'}
                        </span>
                        <Badge 
                          variant={getConfidenceColor(transcript.confidence_score)}
                          className="text-xs"
                        >
                          {transcript.confidence_score 
                            ? `${Math.round(transcript.confidence_score * 100)}%`
                            : 'N/A'
                          }
                        </Badge>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {formatTimestamp(transcript.timestamp_offset)}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed">{transcript.content}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}