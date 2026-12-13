/** Browser speech adapter. No browser APIs are read until the user starts input. */
export type SpeechResult = ArrayLike<{ transcript: string }>;
export type SpeechEngine = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: { results: ArrayLike<SpeechResult> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
export type VoiceSession = { stop: () => void; dispose: () => void };
export function voiceError(error: string): string {
  switch (error) {
    case 'not-allowed': case 'service-not-allowed':
      return 'Microphone access was blocked. Allow microphone access for this site in your browser settings, then try again. If the preview blocks access, open it in a separate tab. You can also type your concern.';
    case 'audio-capture':
      return 'No microphone is available. Connect a microphone and check that another app is not using it, then try again.';
    case 'no-speech':
      return 'No speech was detected. Try again and speak clearly, or type your concern.';
    case 'network':
      return 'The browser’s speech service could not connect. Check your connection and try again, or type your concern.';
    case 'language-not-supported':
      return 'English voice recognition is unavailable in this browser. Try another supported browser, or type your concern.';
    default:
      return 'Voice input could not finish. Your text is preserved. Try again, or type your concern.';
  }
}
export function startVoiceInput(engine: SpeechEngine, base: string, callbacks: {
  input: (value: string) => void;
  active: (value: boolean) => void;
  status: (value: string) => void;
}): VoiceSession {
  let disposed = false;
  let stopping = false;
  let failed = false;
  let transcript = '';
  const detach = () => { engine.onstart = null; engine.onresult = null; engine.onerror = null; engine.onend = null; };
  const session: VoiceSession = {
    stop() {
      if (disposed || stopping) return;
      stopping = true;
      callbacks.status('Finishing voice input…');
      try { engine.stop(); } catch { engine.onend?.(); }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      detach();
      try { engine.abort(); } catch { /* Already stopped. */ }
    },
  };
  engine.lang = 'en-US';
  engine.continuous = true;
  engine.interimResults = true;
  engine.onstart = () => {
    if (!disposed && !stopping) callbacks.status('Listening… Speak your concern, then select Stop voice input.');
  };
  engine.onresult = event => {
    if (disposed || failed) return;
    // The result list contains the complete session, including revised interim words.
    // Rebuild it instead of appending events (which duplicates interim/final results).
    transcript = Array.from(event.results, result => result[0]?.transcript.trim() ?? '').filter(Boolean).join(' ');
    const combined = [base.trimEnd(), transcript].filter(Boolean).join(' ');
    callbacks.input(combined.slice(0, 3000));
    if (combined.length > 3000) { session.stop(); }
  };
  engine.onerror = event => {
    if (disposed) return;
    if (event.error === 'aborted' && stopping) return;
    failed = true;
    callbacks.active(false);
    callbacks.status(voiceError(event.error));
    // End the failed session so late results cannot overwrite the next attempt.
    session.dispose();
  };
  engine.onend = () => {
    if (disposed) return;
    callbacks.active(false);
    if (!failed) callbacks.status(transcript
      ? 'Recognized speech is ready. Review and edit it before sending.'
      : voiceError('no-speech'));
    disposed = true;
    detach();
  };
  callbacks.active(true);
  callbacks.status('Starting microphone… Allow access if your browser asks.');
  try { engine.start(); } catch {
    callbacks.active(false);
    callbacks.status('Your microphone could not start. Check microphone access in your browser and try again, or type your concern.');
    session.dispose();
  }
  return session;
}
