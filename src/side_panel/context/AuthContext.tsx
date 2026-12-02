import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';

const API_BASE = "https://digitalbahairesources.org";

export interface StoredUserInfo {
  uid?: number;
  email?: string;
  username: string;
  role: string;
  is_showcase_owner?: boolean;
  allow_tag_ai_training?: boolean;
}

interface AuthContextType {
  isAuthenticated: boolean;
  userInfo: StoredUserInfo | null;
  showcaseMode: boolean;
  isShowcaseOwner: boolean;
  isReadOnly: boolean;
  showLogin: boolean;
  workspaceKey: number;
  allowTagAiTraining: boolean;
  openLogin: () => void;
  closeLogin: () => void;
  setShowcaseMode: (enabled: boolean) => Promise<void>;
  setAllowTagAiTraining: (enabled: boolean) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userInfo, setUserInfo] = useState<StoredUserInfo | null>(null);
  const [showcaseMode, setShowcaseModeState] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [workspaceKey, setWorkspaceKey] = useState(0);

  const hydrateSessionMeta = async (token: string, existingInfo?: StoredUserInfo | null) => {
    if (
      existingInfo &&
      typeof existingInfo.is_showcase_owner === 'boolean' &&
      typeof existingInfo.allow_tag_ai_training === 'boolean'
    ) {
      return;
    }
    try {
      const manifest = chrome.runtime.getManifest();
      const res = await fetch(`${API_BASE}/api/session`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'X-Client-Version': manifest.version
        }
      });
      if (!res.ok) return;
      const data = await res.json();
      const displayEmail = data.email || existingInfo?.email || existingInfo?.username || 'User';
      const updated: StoredUserInfo = {
        email: displayEmail,
        username: displayEmail,
        role: existingInfo?.role || 'user',
        uid: data.uid,
        is_showcase_owner: Boolean(data.is_showcase_owner),
        allow_tag_ai_training: data.allow_tag_ai_training !== false
      };
      setUserInfo(updated);
      await chrome.storage.local.set({ user_info: updated });
    } catch (e) {
      console.warn("Could not hydrate session info", e);
    }
  };

  useEffect(() => {
    chrome.storage.local.get(['api_token', 'user_info', 'showcase_mode'], (res) => {
      const hasToken = Boolean(res.api_token);
      setIsAuthenticated(hasToken);
      setUserInfo(res.user_info || null);
      setShowcaseModeState(Boolean(res.showcase_mode));

      if (hasToken) {
        hydrateSessionMeta(res.api_token, res.user_info || null);
      }
    });

    const handleStorage = (changes: { [key: string]: chrome.storage.StorageChange }, area: string) => {
      if (area !== 'local') return;

      let workspaceChanged = false;

      if (changes.api_token) {
        const nextToken = changes.api_token.newValue;
        setIsAuthenticated(Boolean(nextToken));
        workspaceChanged = true;
        if (nextToken) {
          setShowLogin(false);
        }
      }

      if (changes.user_info) {
        setUserInfo(changes.user_info.newValue || null);
      }

      if (changes.showcase_mode) {
        setShowcaseModeState(Boolean(changes.showcase_mode.newValue));
        workspaceChanged = true;
      }

      if (workspaceChanged) {
        setWorkspaceKey(prev => prev + 1);
      }
    };

    chrome.storage.onChanged.addListener(handleStorage);
    return () => chrome.storage.onChanged.removeListener(handleStorage);
  }, []);

  const isShowcaseOwner = Boolean(
    isAuthenticated && (userInfo?.is_showcase_owner || userInfo?.role === 'admin')
  );

  const isReadOnly = !isAuthenticated || (showcaseMode && !isShowcaseOwner);
  const allowTagAiTraining = userInfo?.allow_tag_ai_training !== false;

  const setShowcaseMode = async (enabled: boolean) => {
    await chrome.storage.local.set({ showcase_mode: enabled });
    await chrome.storage.local.remove(['linkerState']);
    chrome.runtime.sendMessage({ type: 'REFRESH_HIGHLIGHTS' }).catch(() => {});
  };

  const setAllowTagAiTraining = async (enabled: boolean) => {
    const storage = await chrome.storage.local.get(['api_token', 'user_info']);
    const token = storage.api_token;
    if (!token) return;

    const prevInfo: StoredUserInfo | null = storage.user_info || userInfo;
    const optimistic: StoredUserInfo = {
      ...(prevInfo || { username: 'User', role: 'user' }),
      allow_tag_ai_training: enabled
    };
    setUserInfo(optimistic);

    try {
      const manifest = chrome.runtime.getManifest();
      const res = await fetch(`${API_BASE}/api/user/preferences`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'X-Client-Version': manifest.version
        },
        body: JSON.stringify({ allow_tag_ai_training: enabled })
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Failed to save preference (${res.status})`);
      }
      const data = await res.json();
      const confirmed: StoredUserInfo = {
        ...optimistic,
        allow_tag_ai_training: data.allow_tag_ai_training !== false
      };
      setUserInfo(confirmed);
      await chrome.storage.local.set({ user_info: confirmed });
    } catch (err) {
      if (prevInfo) setUserInfo(prevInfo);
      throw err;
    }
  };

  const logout = async () => {
    await chrome.storage.local.remove(['api_token', 'user_info', 'showcase_mode', 'linkerState']);
    chrome.runtime.sendMessage({ type: 'REFRESH_HIGHLIGHTS' }).catch(() => {});
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        userInfo,
        showcaseMode,
        isShowcaseOwner,
        isReadOnly,
        showLogin,
        workspaceKey,
        allowTagAiTraining,
        openLogin: () => setShowLogin(true),
        closeLogin: () => setShowLogin(false),
        setShowcaseMode,
        setAllowTagAiTraining,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
};
