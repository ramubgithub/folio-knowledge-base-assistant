import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, jsonBody, setApiToken } from '../lib/api';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  ready: boolean;
  signIn(email: string, password: string): Promise<void>;
  signUp(name: string, email: string, password: string): Promise<void>;
  signOut(): void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const onUnauthorized = () => { if (active) setUser(null); };
    window.addEventListener('folio:unauthorized', onUnauthorized);
    api<{ user: User }>('/auth/me')
      .then((result) => { if (active) setUser(result.user); })
      .catch(() => { if (active) { setApiToken(null); setUser(null); } })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; window.removeEventListener('folio:unauthorized', onUnauthorized); };
  }, []);

  const signIn = async (email: string, password: string) => {
    const result = await api<{ token: string; user: User }>('/auth/login', jsonBody({ email, password }));
    setApiToken(result.token);
    setUser(result.user);
  };

  const signUp = async (name: string, email: string, password: string) => {
    const result = await api<{ token: string; user: User }>('/auth/signup', jsonBody({ name, email, password }));
    setApiToken(result.token);
    setUser(result.user);
  };

  const signOut = () => { setApiToken(null); setUser(null); };
  const value = useMemo(() => ({ user, ready, signIn, signUp, signOut }), [user, ready]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
