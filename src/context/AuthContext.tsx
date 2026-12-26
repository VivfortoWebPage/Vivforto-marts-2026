import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  GoogleAuthProvider,
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { ADMIN_EMAIL, auth } from '../firebase';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  authError: string | null;
  authBusy: boolean;
  clearAuthError: () => void;
  signInAsAdmin: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isVerifiedAdminUser(candidate: User | null): boolean {
  if (!candidate) return false;
  return (
    candidate.emailVerified === true &&
    typeof candidate.email === 'string' &&
    candidate.email.toLowerCase() === ADMIN_EMAIL
  );
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (nextUser && !isVerifiedAdminUser(nextUser)) {
        const attemptedEmail = nextUser.email ?? 'ukendt konto';
        setUser(null);
        setAuthError(
          `Adgang nægtet for ${attemptedEmail}. Kun administratoren (${ADMIN_EMAIL}) må logge ind her.`,
        );
        try {
          await signOut(auth);
        } catch {
          // Ignore sign-out errors for rejected sessions
        }
        setAuthReady(true);
        return;
      }

      setUser(nextUser);
      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  const signInAsAdmin = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({
        prompt: 'select_account',
        login_hint: ADMIN_EMAIL,
      });
      const result = await signInWithPopup(auth, provider);
      if (!isVerifiedAdminUser(result.user)) {
        const attemptedEmail = result.user.email ?? 'ukendt konto';
        await signOut(auth);
        setUser(null);
        setAuthError(
          `Adgang nægtet for ${attemptedEmail}. Kun administratoren (${ADMIN_EMAIL}) må logge ind her.`,
        );
      }
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError(null);
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Browseren blokerede login-vinduet. Tillad venligst pop-op-vinduer for denne side og prøv igen.',
        );
      } else {
        setAuthError('Login mislykkedes. Prøv igen om et øjeblik.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const logout = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signOut(auth);
      setUser(null);
    } catch {
      setAuthError('Kunne ikke logge ud. Prøv venligst igen.');
    } finally {
      setAuthBusy(false);
    }
  };

  const value: AuthContextValue = {
    user,
    authReady,
    isAdmin: isVerifiedAdminUser(user),
    authError,
    authBusy,
    clearAuthError: () => setAuthError(null),
    signInAsAdmin,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth skal bruges inden for AuthProvider');
  }
  return ctx;
}
