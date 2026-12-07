import React, { useState, useEffect } from 'react';

interface Props {
  onLogin: () => void;
  onCancel?: () => void;
}

export const AuthGate: React.FC<Props> = ({ onLogin, onCancel }) => {
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // State for Credentials
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  // Load saved credentials when the component mounts
  useEffect(() => {
    chrome.storage.local.get(['saved_email', 'saved_password'], (result) => {
      if (result.saved_email) {
        setEmail(result.saved_email);
        setRememberMe(true);
      }
      if (result.saved_password) {
        setPassword(result.saved_password);
      }
    });
  }, []);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Send credentials to Background Script
      const response = await chrome.runtime.sendMessage({ 
        type: 'PERFORM_HANDSHAKE',
        credentials: { email: email.trim(), password }
      });

      if (response && response.success) {
        // Handle Remember Me logic on successful login
        if (rememberMe) {
          await chrome.storage.local.set({
            saved_email: email.trim(),
            saved_password: password
          });
        } else {
          await chrome.storage.local.remove(['saved_email', 'saved_password', 'saved_username']);
        }

        onLogin();
      } else {
        setError(response?.error || "Login failed.");
      }
    } catch (err) {
      setError("Extension error: Could not reach background service.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleConnect = async () => {
    setGoogleLoading(true);
    setError(null);
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'PERFORM_GOOGLE_HANDSHAKE'
      });
      if (response && response.success) {
        onLogin();
      } else if (!response?.cancelled) {
        setError(response?.error || "Google sign-in failed.");
      }
    } catch {
      setError("Extension error: Could not reach background service.");
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleCancelGoogle = async () => {
    await chrome.runtime.sendMessage({ type: 'CANCEL_GOOGLE_HANDSHAKE' }).catch(() => {});
    setGoogleLoading(false);
  };

  return (
    <div className="relative flex flex-col items-center justify-center h-screen p-6 bg-slate-50 text-center dark:bg-slate-950">
      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="absolute top-4 left-4 text-xs font-medium text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
        >
          &larr; Back to Sample Data
        </button>
      )}
      <div className="mb-6">
        <div className="w-16 h-16 bg-blue-600 rounded-full mx-auto flex items-center justify-center text-white text-2xl font-bold">
          B
        </div>
        <h2 className="mt-4 text-xl font-bold text-slate-800 dark:text-slate-100">Text Annotation Tool</h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Sign in with your{' '}
          <a
            href="https://bahai.chat"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            Bahai.chat
          </a>{' '}
          account
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 text-xs rounded border border-red-200 w-full dark:bg-red-900/20 dark:text-red-400 dark:border-red-800">
          {error}
        </div>
      )}

      <div className="w-full space-y-3 mb-3">
        <button
          type="button"
          onClick={handleGoogleConnect}
          disabled={loading || googleLoading}
          className="w-full py-2 px-4 bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-100 text-sm font-semibold rounded shadow-sm flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60"
        >
          <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.49 12.275c0-.85-.075-1.675-.215-2.475H12v4.69h6.45c-.28 1.5-1.125 2.775-2.395 3.625v3.01h3.875c2.265-2.085 3.56-5.16 3.56-8.85z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.955-1.075 7.94-2.91l-3.875-3.01c-1.075.72-2.45 1.15-4.065 1.15-3.125 0-5.77-2.11-6.715-4.945H1.28v3.105C3.255 21.31 7.31 24 12 24z" />
            <path fill="#FBBC05" d="M5.285 14.285A7.22 7.22 0 0 1 4.91 12c0-.795.135-1.565.375-2.285V6.61H1.28A11.995 11.995 0 0 0 0 12c0 1.935.465 3.765 1.28 5.39l4.005-3.105z" />
            <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.605 4.585 1.795l3.435-3.435C17.95 1.19 15.235 0 12 0 7.31 0 3.255 2.69 1.28 6.61l4.005 3.105C6.23 6.88 8.875 4.77 12 4.77z" />
          </svg>
          <span>{googleLoading ? 'Waiting for Google sign-in...' : 'Continue with Google'}</span>
        </button>

        {googleLoading && (
          <button
            type="button"
            onClick={handleCancelGoogle}
            className="text-[11px] text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 underline"
          >
            Cancel Google sign-in
          </button>
        )}

        <div className="relative flex items-center py-0.5">
          <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
          <span className="flex-shrink mx-2.5 text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500">
            or
          </span>
          <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
        </div>
      </div>

      <form onSubmit={handleConnect} autoComplete="on" className="w-full space-y-3">
        <label htmlFor="login-email" className="sr-only">Bahai.chat Email</label>
        <input 
          id="login-email"
          name="email"
          type="email" 
          autoComplete="email"
          placeholder="Bahai.chat Email"
          className="w-full p-2 text-sm border rounded dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200"
          value={email}
          onChange={e => setEmail(e.target.value)}
          required
        />
        <label htmlFor="login-password" className="sr-only">Password</label>
        <input 
          id="login-password"
          name="password"
          type="password" 
          autoComplete="current-password"
          placeholder="Password"
          className="w-full p-2 text-sm border rounded dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200"
          value={password}
          onChange={e => setPassword(e.target.value)}
          required
        />
        
        {/* Remember Me Checkbox & Forgot Password */}
        <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-400 mb-2">
          <div className="flex items-center">
            <input
              type="checkbox"
              id="rememberMe"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="mr-2 rounded border-slate-300 dark:border-slate-600"
            />
            <label htmlFor="rememberMe">Remember me</label>
          </div>
          <a
            href="https://bahai.chat/forgot-password"
            target="_blank"
            rel="noreferrer"
            className="text-xs text-slate-500 hover:text-blue-600 hover:underline dark:text-slate-400 dark:hover:text-blue-400"
          >
            Forgot password?
          </a>
        </div>
        
        <button
          type="submit"
          disabled={loading || googleLoading}
          className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded shadow-sm disabled:opacity-50"
        >
          {loading ? 'Signing in...' : 'Log In'}
        </button>
      </form>

      <div className="mt-6 text-xs text-slate-500 text-left dark:text-slate-400 w-full space-y-1.5">
        <p className="font-semibold text-slate-600 dark:text-slate-300">Need an account?</p>
        <p className="leading-relaxed">
          Use <span className="font-semibold text-slate-700 dark:text-slate-200">Continue with Google</span> above for instant setup, or create a free email account at{' '}
          <a
            href="https://bahai.chat/register"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            bahai.chat/register
          </a>
          .{' '}
          <a
            href="https://bahai.chat/privacy"
            target="_blank"
            rel="noreferrer"
            className="text-slate-400 hover:text-blue-600 hover:underline dark:hover:text-blue-400"
          >
            Privacy Policy
          </a>
        </p>
      </div>
    </div>
  );
};
