import { describe, it, expect, vi } from 'vitest';
import { startVoiceInput, type SpeechEngine } from '@/lib/voice-input';
function setup(base = '') {
  const engine: SpeechEngine = {
    lang: '', continuous: false, interimResults: false,
    onstart: null, onresult: null, onerror: null, onend: null,
    start: vi.fn(), stop: vi.fn(), abort: vi.fn(),
  };
  const callbacks = { input: vi.fn(), active: vi.fn(), status: vi.fn() };
  const session = startVoiceInput(engine, base, callbacks);
  return { engine, callbacks, session };
}
describe('Assistant voice input', () => {
  it('waits for the speech service before reporting listening', () => {
    const { engine, callbacks } = setup();
    expect(engine.continuous).toBe(true);
    expect(engine.interimResults).toBe(true);
    expect(callbacks.status).toHaveBeenLastCalledWith('Starting microphone… Allow access if your browser asks.');
    engine.onstart?.();
    expect(callbacks.status).toHaveBeenLastCalledWith('Listening… Speak your concern, then select Stop voice input.');
  });
  it('preserves typed text and replaces revised interim words without duplicating them', () => {
    const { engine, callbacks } = setup('My concern:');
    engine.onresult?.({ results: [[{ transcript: 'I need academic' }]] });
    expect(callbacks.input).toHaveBeenLastCalledWith('My concern: I need academic');
    engine.onresult?.({ results: [[{ transcript: 'I need academic support.' }], [{ transcript: 'My exams are soon.' }]] });
    expect(callbacks.input).toHaveBeenLastCalledWith('My concern: I need academic support. My exams are soon.');
  });
  it('retains late final results after Stop and allows review only when ended', () => {
    const { engine, callbacks, session } = setup();
    session.stop(); session.stop();
    expect(engine.stop).toHaveBeenCalledTimes(1);
    expect(callbacks.active).toHaveBeenLastCalledWith(true);
    engine.onresult?.({ results: [[{ transcript: 'Please help with fees.' }]] });
    engine.onend?.();
    expect(callbacks.input).toHaveBeenLastCalledWith('Please help with fees.');
    expect(callbacks.active).toHaveBeenLastCalledWith(false);
    expect(engine.onresult).toBeNull();
  });
  it('keeps dictated text within the concern limit and stops recording', () => {
    const { engine, callbacks } = setup('x'.repeat(2995));
    engine.onresult?.({ results: [[{ transcript: 'extra words' }]] });
    expect(callbacks.input.mock.lastCall?.[0]).toHaveLength(3000);
    expect(engine.stop).toHaveBeenCalledOnce();
  });
  it.each(['not-allowed', 'audio-capture', 'network', 'no-speech'])('ends a failed %s session and retains the draft', error => {
    const { engine, callbacks } = setup('Keep this');
    engine.onerror?.({ error });
    expect(callbacks.active).toHaveBeenLastCalledWith(false);
    expect(callbacks.status.mock.lastCall?.[0]).not.toContain('Recognized speech is ready');
    expect(callbacks.input).not.toHaveBeenCalled();
    expect(engine.onresult).toBeNull();
    expect(engine.abort).toHaveBeenCalledOnce();
  });
  it('does not report success when no speech arrives', () => {
    const { engine, callbacks } = setup();
    engine.onend?.();
    expect(callbacks.status).toHaveBeenLastCalledWith('No speech was detected. Try again and speak clearly, or type your concern.');
  });
  it('aborts on navigation without updating an unmounted screen', () => {
    const { engine, callbacks, session } = setup();
    const result = engine.onresult;
    session.dispose();
    result?.({ results: [[{ transcript: 'Late words' }]] });
    expect(callbacks.input).not.toHaveBeenCalled();
    expect(engine.abort).toHaveBeenCalledOnce();
    expect(engine.onend).toBeNull();
  });
  it('cleans up when starting the microphone throws', () => {
    const { engine } = setup();
    engine.start = () => { throw new Error('Cannot start'); };
    const callbacks = { input: vi.fn(), active: vi.fn(), status: vi.fn() };
    startVoiceInput(engine, '', callbacks);
    expect(callbacks.active).toHaveBeenLastCalledWith(false);
    expect(engine.onresult).toBeNull();
  });
});
