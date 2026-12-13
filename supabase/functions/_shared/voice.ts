// One voice mapping for the whole call (greeting in twilio-twiml and replies in twilio-gather).
// Amazon Polly "Generative" voices sound much more natural than the older Neural ones.
// To change the voice for every agent without redeploying code, set the Supabase secret
// TWILIO_VOICE (for example Polly.Matthew-Generative, Polly.Ruth-Generative or Google.en-US-Chirp3-HD-Charon).
export function mapTwilioVoice(voiceId?: string): string {
  const override = Deno.env.get('TWILIO_VOICE');
  if (override && override.trim()) return override.trim();

  switch (voiceId) {
    case 'echo':
    case 'onyx':
      return 'Polly.Matthew-Generative';
    case 'fable':
      return 'Polly.Stephen-Generative';
    case 'nova':
    case 'shimmer':
      return 'Polly.Joanna-Generative';
    case 'alloy':
    default:
      return 'Polly.Danielle-Generative';
  }
}
