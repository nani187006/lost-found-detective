import { useEffect, useState } from 'react';
import { Building2, Eye, EyeOff, Info, Loader2, Lock, X } from 'lucide-react';
import { CAMPUS_LOCATIONS } from '../data/demoItems';
import { authenticateDeskStaff, getConfiguredDeskCredentials } from '../utils/deskAuth';
import { isFirebaseConfigured, signInDeskWithFirebase } from '../utils/firebaseClient';

export function DeskLoginModal({ isOpen, onClose, onLoginSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [assignedDesk, setAssignedDesk] = useState('All Campus Desks');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setError('');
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

  const firebaseActive = isFirebaseConfigured();
  const demoCreds = getConfiguredDeskCredentials();

  async function handleSubmit(e) {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');
    try {
      const res = firebaseActive
        ? await signInDeskWithFirebase({ email: username, password, assignedDesk })
        : authenticateDeskStaff({ username, password, assignedDesk });

      if (!res.ok) {
        setError(res.error);
        return;
      }
      setUsername('');
      setPassword('');
      onLoginSuccess(res.session);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleFillDemo() {
    setUsername(demoCreds.username);
    setPassword(demoCreds.password);
    setError('');
  }

  const inputClass =
    'w-full rounded-xl border border-line bg-cream px-3.5 py-2.5 text-sm text-ink placeholder:text-gray-400 focus:border-teal focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#111520] dark:text-cream';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Campus Desk Staff Login"
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-[#171C2B]">
        <div className="flex items-start justify-between gap-3 border-b border-line pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal/10 text-teal">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-serif text-xl text-ink dark:text-cream">
                Campus Desk Staff Login
              </h2>
              <p className="text-xs text-gray-500 dark:text-slate-400">
                For representative desk staff only (no login needed for students)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Campus Desk login modal"
            className="rounded-full p-1.5 text-gray-400 transition hover:bg-cream hover:text-ink focus:outline-none focus:ring-2 focus:ring-ink dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {firebaseActive ? (
            <div className="rounded-xl border border-teal/30 bg-teal/10 p-3 text-xs text-ink dark:text-cream">
              <strong>Firebase Auth Enabled:</strong> Sign in with your campus desk staff Firebase account.
            </div>
          ) : (
            demoCreds.isDefaultDemo && (
              <div className="rounded-xl border border-teal/25 bg-teal/10 p-3 text-xs text-ink dark:text-cream">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-teal">
                    <Info className="h-3.5 w-3.5" aria-hidden="true" />
                    Demo Desk Credentials
                  </span>
                  <button
                    type="button"
                    onClick={handleFillDemo}
                    className="rounded-full bg-teal px-2.5 py-0.5 text-[11px] font-semibold text-white hover:brightness-95 focus:outline-none focus:ring-2 focus:ring-teal"
                  >
                    Auto-fill
                  </button>
                </div>
                <p className="mt-1 font-mono text-[11px]">
                  Username: <strong>{demoCreds.username}</strong> &bull; Password:{' '}
                  <strong>{demoCreds.password}</strong>
                </p>
              </div>
            )
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-vermilion/30 bg-vermilion/10 px-3.5 py-2.5 text-xs font-medium text-vermilion"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="desk-username" className="mb-1.5 block text-sm font-medium text-ink dark:text-cream">
              Desk Staff Username / Email
            </label>
            <input
              id="desk-username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="desk@campus.edu"
              autoComplete="username"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="desk-password" className="mb-1.5 block text-sm font-medium text-ink dark:text-cream">
              Staff Password
            </label>
            <div className="relative">
              <input
                id="desk-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter staff password"
                autoComplete="current-password"
                className="w-full rounded-xl border border-line bg-cream py-2.5 pl-3.5 pr-10 text-sm text-ink placeholder:text-gray-400 focus:border-teal focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#111520] dark:text-cream"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide staff password' : 'Show staff password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 hover:text-ink dark:hover:text-white"
              >
                {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="desk-assigned-location" className="mb-1.5 block text-sm font-medium text-ink dark:text-cream">
              Representative Desk Location
            </label>
            <select
              id="desk-assigned-location"
              value={assignedDesk}
              onChange={(e) => setAssignedDesk(e.target.value)}
              className={inputClass}
            >
              <option value="All Campus Desks">All Campus Desks (Central Admin)</option>
              {CAMPUS_LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-line px-4 py-2 text-sm font-medium text-ink hover:bg-cream focus:outline-none focus:ring-2 focus:ring-ink dark:border-slate-700 dark:text-cream"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2 text-sm font-semibold text-cream hover:opacity-90 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-ink dark:bg-cream dark:text-ink"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Lock className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{isSubmitting ? 'Signing In...' : 'Sign In to Desk'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
