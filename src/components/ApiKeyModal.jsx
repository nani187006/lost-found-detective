import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Sparkles,
  Trash2,
  Wifi,
  X,
} from 'lucide-react';
import { getActiveGeminiApiKey, getStoredUserApiKey, isUsingEnvKey } from '../utils/apiKey';
import { callGeminiGenerateContent, PRIMARY_GEMINI_MODEL } from '../utils/geminiClient';

export function ApiKeyModal({ isOpen, onClose, onSaveKey }) {
  const [inputKey, setInputKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [testState, setTestState] = useState({ status: 'idle', message: '' });

  useEffect(() => {
    if (isOpen) {
      setInputKey(getStoredUserApiKey());
      setTestState({ status: 'idle', message: '' });
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const envActive = isUsingEnvKey();

  async function handleTestConnection() {
    const keyToTest = inputKey.trim() || getActiveGeminiApiKey();
    if (!keyToTest) {
      setTestState({
        status: 'error',
        message: 'Enter a Gemini API key first (or keep blank to use Smart Offline AI Mode).',
      });
      return;
    }

    setTestState({ status: 'testing', message: `Contacting ${PRIMARY_GEMINI_MODEL}...` });
    try {
      const { modelUsed } = await callGeminiGenerateContent({
        apiKey: keyToTest,
        body: {
          contents: [{ parts: [{ text: 'Reply with OK' }] }],
          generationConfig: { maxOutputTokens: 8, temperature: 0 },
        },
      });

      setTestState({
        status: 'success',
        message: `Connected! ${modelUsed} responded successfully.`,
      });
    } catch (err) {
      setTestState({
        status: 'error',
        message: `Connection failed (${err?.message || 'Network or key error'}). Smart Offline Fallback remains active.`,
      });
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    onSaveKey(inputKey.trim());
    onClose();
  }

  function handleClear() {
    setInputKey('');
    onSaveKey('');
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Configure Gemini API Key"
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-[#171C2B]">
        <div className="flex items-start justify-between gap-3 border-b border-line pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-ink text-cream dark:bg-cream dark:text-ink">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-serif text-xl text-ink dark:text-cream">Set Gemini API Key</h2>
              <p className="text-xs text-gray-500 dark:text-slate-400">
                Optional live key for {PRIMARY_GEMINI_MODEL}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Gemini API Key modal"
            className="rounded-full p-1.5 text-gray-400 transition hover:bg-cream hover:text-ink focus:outline-none focus:ring-2 focus:ring-ink dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="rounded-xl border border-teal/25 bg-teal/10 p-3 text-xs text-ink dark:text-cream">
            <div className="flex items-center gap-1.5 font-semibold text-teal">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Smart Offline AI Fallback Built-In</span>
            </div>
            <p className="mt-1 opacity-90">
              You can test the full app with zero API key. Entering a Gemini key here stores it only in
              your browser&apos;s localStorage.
              {envActive && ' (Currently falling back to VITE_GEMINI_API_KEY from .env.)'}
            </p>
          </div>

          <div>
            <label htmlFor="gemini-api-key-input" className="mb-1.5 block text-sm font-medium text-ink dark:text-cream">
              Google Gemini API Key
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <input
                  id="gemini-api-key-input"
                  type={showKey ? 'text' : 'password'}
                  value={inputKey}
                  onChange={(e) => {
                    setInputKey(e.target.value);
                    setTestState({ status: 'idle', message: '' });
                  }}
                  placeholder="AIzaSy... (leave blank for offline)"
                  autoComplete="off"
                  className="w-full rounded-xl border border-line bg-cream py-2.5 pl-3.5 pr-10 text-sm text-ink placeholder:text-gray-400 focus:border-teal focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#111520] dark:text-cream"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  aria-label={showKey ? 'Hide API key' : 'Show API key'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 hover:text-ink dark:hover:text-white"
                >
                  {showKey ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testState.status === 'testing'}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-line bg-cream px-3.5 py-2.5 text-xs font-semibold text-ink transition hover:bg-ink hover:text-cream disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-ink dark:border-slate-700 dark:bg-[#111520] dark:text-cream"
              >
                {testState.status === 'testing' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Wifi className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
                )}
                <span>Test Key</span>
              </button>
            </div>

            {testState.status !== 'idle' && (
              <div
                role="status"
                className={`mt-2 flex items-start gap-2 rounded-xl border p-2.5 text-xs ${
                  testState.status === 'success'
                    ? 'border-teal/30 bg-teal/10 text-ink dark:text-cream'
                    : testState.status === 'error'
                      ? 'border-vermilion/30 bg-vermilion/10 text-vermilion'
                      : 'border-line bg-cream text-ink'
                }`}
              >
                {testState.status === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden="true" />
                ) : testState.status === 'error' ? (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-vermilion" aria-hidden="true" />
                ) : (
                  <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-teal" aria-hidden="true" />
                )}
                <span className="break-words">{testState.message}</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-2 text-xs font-medium text-gray-600 hover:bg-cream focus:outline-none focus:ring-2 focus:ring-ink dark:border-slate-700 dark:text-slate-300"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Use Offline Fallback</span>
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-line px-4 py-2 text-sm font-medium text-ink hover:bg-cream focus:outline-none focus:ring-2 focus:ring-ink dark:border-slate-700 dark:text-cream"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-vermilion px-5 py-2 text-sm font-semibold text-white hover:brightness-95 focus:outline-none focus:ring-2 focus:ring-vermilion"
              >
                Save Key
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
