import React, { useState, useEffect } from 'react';

interface Props {
  onLogin: () => void;
  onCancel?: () => void;
}

export const AuthGate: React.FC<Props> = ({ onLogin, onCancel }) => {
  const [loading, setLoading] = useState(false);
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
          disabled={loading}
          className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded shadow-sm disabled:opacity-50"
        >
          {loading ? 'Signing in...' : 'Log In'}
        </button>
      </form>

      <div className="mt-6 text-xs text-slate-500 text-left dark:text-slate-400 w-full space-y-1.5">
        <p className="font-semibold text-slate-600 dark:text-slate-300">Need an account?</p>
        <p className="leading-relaxed">
          Create a free account at{' '}
          <a
            href="https://bahai.chat/register"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            bahai.chat/register
          </a>{' '}
          and verify your email address, then sign in above.
        </p>
      </div>
    </div>
  );
};
