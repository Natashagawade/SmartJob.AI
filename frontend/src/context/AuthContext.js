import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, signInWithGoogle, logOut } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { loginUser } from '../services/api';
import toast from 'react-hot-toast';

const Ctx = createContext({});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [dbUser, setDbUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => onAuthStateChanged(auth, async fu => {
    setUser(fu);
    if (fu) {
      try { const r = await loginUser(); setDbUser(r.data.user); }
      catch (e) { console.error('DB sync:', e.message); }
    } else setDbUser(null);
    setLoading(false);
  }), []);

  const login = async () => { try { await signInWithGoogle(); } catch { toast.error('Sign in failed'); } };
  const logout = async () => { await logOut(); setDbUser(null); toast.success('Signed out'); };
  const refreshUser = async () => { if (auth.currentUser) { const r = await loginUser(); setDbUser(r.data.user); } };

  return <Ctx.Provider value={{ user, dbUser, loading, login, logout, refreshUser }}>{children}</Ctx.Provider>;
}
export const useAuth = () => useContext(Ctx);
