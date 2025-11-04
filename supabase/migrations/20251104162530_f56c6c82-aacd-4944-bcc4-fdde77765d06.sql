-- Phase 8: Security & RLS Policy Improvements

-- Add missing DELETE policy for profiles table
CREATE POLICY "Users can delete their own profile"
ON public.profiles
FOR DELETE
USING (auth.uid() = user_id);

-- Add missing UPDATE and DELETE policies for analytics table
CREATE POLICY "Users can update their own analytics"
ON public.analytics
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own analytics"
ON public.analytics
FOR DELETE
USING (auth.uid() = user_id);

-- Add missing UPDATE and DELETE policies for call_transcripts table
CREATE POLICY "Users can update transcripts for their calls"
ON public.call_transcripts
FOR UPDATE
USING (EXISTS (
  SELECT 1 FROM calls
  WHERE calls.id = call_transcripts.call_id
  AND calls.user_id = auth.uid()
));

CREATE POLICY "Users can delete transcripts for their calls"
ON public.call_transcripts
FOR DELETE
USING (EXISTS (
  SELECT 1 FROM calls
  WHERE calls.id = call_transcripts.call_id
  AND calls.user_id = auth.uid()
));

-- Add indexes for performance optimization
CREATE INDEX IF NOT EXISTS idx_calls_user_id ON public.calls(user_id);
CREATE INDEX IF NOT EXISTS idx_calls_status ON public.calls(status);
CREATE INDEX IF NOT EXISTS idx_calls_created_at ON public.calls(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contacts_user_id ON public.contacts(user_id);
CREATE INDEX IF NOT EXISTS idx_agents_user_id ON public.agents(user_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_user_id ON public.campaigns(user_id);
CREATE INDEX IF NOT EXISTS idx_call_transcripts_call_id ON public.call_transcripts(call_id);
CREATE INDEX IF NOT EXISTS idx_analytics_user_id ON public.analytics(user_id, recorded_at DESC);