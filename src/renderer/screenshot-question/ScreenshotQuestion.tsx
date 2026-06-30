import { useCallback, useEffect, useState } from 'react';
import { APP_DISPLAY_NAME } from '../../shared/app-branding';

type ExplainState = 'idle' | 'capturing' | 'explaining' | 'ready' | 'error' | 'no-ai';

interface ExplanationResult {
  explanation: string;
  followUpHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
}

function getErrorMessage(error: unknown): string {
  const ipcErrorPrefix = /^Error invoking remote method '[^']+': Error:\s*/;
  if (error instanceof Error && error.message.trim()) return error.message.replace(ipcErrorPrefix, '');
  if (typeof error === 'string' && error.trim()) return error.replace(ipcErrorPrefix, '');
  return `${APP_DISPLAY_NAME} could not explain this screen right now.`;
}

export function ScreenshotQuestion(): JSX.Element {
  const [state, setState] = useState<ExplainState>('idle');
  const [result, setResult] = useState<ExplanationResult | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [followUpInput, setFollowUpInput] = useState('');
  const [isFollowingUp, setIsFollowingUp] = useState(false);

  const explainScreen = useCallback(async () => {
    setResult(null);
    setErrorMessage('');
    setFollowUpInput('');
    setState('capturing');

    try {
      setState('explaining');
      const response = await window.ayati.explainScreen();
      if (response.error) {
        if (response.error === 'no_ai_provider') {
          setState('no-ai');
        } else {
          setErrorMessage(response.error);
          setState('error');
        }
        return;
      }
      setResult({ explanation: response.explanation ?? '', followUpHistory: [] });
      setState('ready');
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      setState('error');
    }
  }, []);

  const goDeeper = useCallback(async () => {
    if (!result || isFollowingUp) return;
    setIsFollowingUp(true);
    try {
      const response = await window.ayati.explainScreenFollowUp('Explain in more detail.');
      const explanation = response.explanation;
      if (explanation) {
        setResult((prev) => prev ? {
          explanation,
          followUpHistory: [...prev.followUpHistory, { role: 'assistant' as const, content: explanation }],
        } : null);
      }
    } catch {
      // ignore
    } finally {
      setIsFollowingUp(false);
    }
  }, [result, isFollowingUp]);

  const askCustomQuestion = useCallback(async () => {
    if (!result || isFollowingUp || !followUpInput.trim()) return;
    const question = followUpInput.trim();
    setFollowUpInput('');
    setIsFollowingUp(true);
    try {
      const response = await window.ayati.explainScreenFollowUp(question);
      const explanation = response.explanation;
      if (explanation) {
        setResult((prev) => prev ? {
          explanation,
          followUpHistory: [...prev.followUpHistory, { role: 'user' as const, content: question }, { role: 'assistant' as const, content: explanation }],
        } : null);
      } else if (response.error) {
        setErrorMessage(response.error);
      }
    } catch {
      // ignore
    } finally {
      setIsFollowingUp(false);
    }
  }, [result, isFollowingUp, followUpInput]);

  useEffect(() => {
    void explainScreen();
  }, [explainScreen]);

  const close = () => window.ayati.closeScreenshotQuestion();

  return (
    <div className="w-full h-full bg-[#0f1117] text-white flex flex-col rounded-xl overflow-hidden font-sans" data-window-drag>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/8 shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-neutral-200">Screen Explainer</span>
        </div>
        <button onClick={close} className="text-neutral-500 hover:text-neutral-200 transition-colors text-lg leading-none">✕</button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {(state === 'capturing' || state === 'explaining') && (
          <div className="flex items-center gap-3 text-sm text-neutral-400">
            <span className="animate-spin inline-block w-4 h-4 border-2 border-[#67E0A3] border-t-transparent rounded-full"></span>
            {state === 'capturing' ? 'Capturing screen…' : 'Explaining…'}
          </div>
        )}

        {state === 'no-ai' && (
          <div className="rounded-lg bg-amber-950/40 border border-amber-500/30 p-3 text-sm text-amber-200">
            No AI provider configured. Add an API key in{' '}
            <button onClick={() => window.ayati.openAssistant()} className="underline hover:text-amber-100">Settings</button>.
          </div>
        )}

        {state === 'error' && (
          <div className="rounded-lg bg-red-950/40 border border-red-500/30 p-3 text-sm text-red-200">
            {errorMessage}
            <button onClick={explainScreen} className="ml-2 underline hover:text-red-100">Try again</button>
          </div>
        )}

        {result && (
          <>
            <div className="text-sm text-neutral-200 leading-relaxed whitespace-pre-wrap">{result.explanation}</div>

            {result.followUpHistory.length > 0 && (
              <div className="space-y-2 border-t border-white/8 pt-3">
                {result.followUpHistory.map((msg, i) => (
                  <div key={i} className={`text-sm leading-relaxed ${msg.role === 'user' ? 'text-[#67E0A3] font-medium' : 'text-neutral-200'}`}>
                    {msg.role === 'user' ? `→ ${msg.content}` : msg.content}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Actions */}
      {state === 'ready' && result && (
        <div className="shrink-0 px-4 pb-4 pt-2 space-y-2 border-t border-white/8">
          <div className="flex gap-2">
            <button
              onClick={goDeeper}
              disabled={isFollowingUp}
              className="flex-1 px-3 py-2 rounded-lg text-xs font-medium bg-white/8 text-neutral-300 hover:bg-white/12 hover:text-white transition-colors disabled:opacity-50"
            >
              {isFollowingUp ? '…' : 'Go Deeper'}
            </button>
            <button
              onClick={explainScreen}
              className="flex-1 px-3 py-2 rounded-lg text-xs font-medium bg-white/8 text-neutral-300 hover:bg-white/12 hover:text-white transition-colors"
            >
              Re-capture
            </button>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={followUpInput}
              onChange={(e) => setFollowUpInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') void askCustomQuestion(); }}
              placeholder="Ask about this slide…"
              className="flex-1 bg-white/6 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-neutral-200 placeholder-neutral-500 focus:outline-none focus:border-[#67E0A3]/40"
            />
            <button
              onClick={askCustomQuestion}
              disabled={isFollowingUp || !followUpInput.trim()}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#67E0A3]/20 text-[#67E0A3] hover:bg-[#67E0A3]/30 transition-colors disabled:opacity-50"
            >
              Ask
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
