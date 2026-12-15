"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from "firebase/auth";
import {
  getFirebaseClientAuth,
  isFirebaseClientConfigured,
} from "@/lib/auth/firebase-client";
import type { UserRole } from "@/lib/db/collections";
import type { Locale } from "@/lib/i18n";
import { useHydrated } from "@/lib/hooks/use-hydrated";

export interface AppUser {
  id: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: UserRole;
  accountType?: "customer" | "retailer";
  preferredLanguage: Locale;
  phone?: string;
  location?: string;
  registrationCompleted?: boolean;
  artisanOnboardingCompleted?: boolean;
  artisanApprovalStatus?: "pending" | "approved" | "rejected" | null;
  savedArtisanIds: string[];
}

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  appUser: AppUser | null;
  status: AuthStatus;
  loading: boolean;
  sessionError: string | null;
  firebaseConfigured: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  firebaseUser: null,
  appUser: null,
  status: "loading",
  loading: true,
  sessionError: null,
  firebaseConfigured: false,
  signInWithGoogle: async () => {},
  signInWithEmail: async () => {},
  signUpWithEmail: async () => {},
  resetPassword: async () => {},
  signOut: async () => {},
  getIdToken: async () => null,
  refreshProfile: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  const firebaseConfigured = isFirebaseClientConfigured();
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  // Deterministic initial loading state across SSR and initial client hydration.
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const activeUidRef = useRef<string | null>(null);

  const syncWithBackend = useCallback(
    async (fbUser: FirebaseUser, explicitDisplayName?: string) => {
      const targetUid = fbUser.uid;
      try {
        const token = await fbUser.getIdToken();
        if (activeUidRef.current !== targetUid) return;
        const res = await fetch("/api/auth/session", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(
            explicitDisplayName ? { displayName: explicitDisplayName } : {}
          ),
        });
        const json = await res.json().catch(() => null);
        if (activeUidRef.current !== targetUid) return;
        if (res.ok && json?.ok && json.data?.user) {
          setAppUser(json.data.user);
          setSessionError(null);
        } else {
          setSessionError(json?.error?.message || "Session sync failed.");
        }
      } catch {
        if (activeUidRef.current === targetUid) {
          setSessionError("Unable to reach session service.");
        }
      }
    },
    []
  );

  useEffect(() => {
    let active = true;
    let eventSeq = 0;

    const client = getFirebaseClientAuth();
    if (!client) {
      queueMicrotask(() => {
        if (!active) return;
        activeUidRef.current = null;
        setFirebaseUser(null);
        setAppUser(null);
        setLoading(false);
      });
      return () => {
        active = false;
      };
    }

    const unsubscribe = onAuthStateChanged(client.auth, async (user) => {
      const seq = ++eventSeq;
      if (!active) return;

      activeUidRef.current = user?.uid ?? null;
      setFirebaseUser(user);
      if (user) {
        await syncWithBackend(user);
      } else {
        setAppUser(null);
        setSessionError(null);
      }

      if (active && seq === eventSeq) {
        setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [syncWithBackend]);

  const signInWithGoogle = useCallback(async () => {
    const client = getFirebaseClientAuth();
    if (!client) {
      throw new Error("Firebase client is not configured.");
    }
    const result = await signInWithPopup(client.auth, client.provider);
    activeUidRef.current = result.user.uid;
    await syncWithBackend(result.user);
  }, [syncWithBackend]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const client = getFirebaseClientAuth();
      if (!client) {
        throw new Error("Firebase client is not configured.");
      }
      const result = await signInWithEmailAndPassword(
        client.auth,
        email.trim(),
        password
      );
      activeUidRef.current = result.user.uid;
      await syncWithBackend(result.user);
    },
    [syncWithBackend]
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string, displayName: string) => {
      const client = getFirebaseClientAuth();
      if (!client) {
        throw new Error("Firebase client is not configured.");
      }
      const result = await createUserWithEmailAndPassword(
        client.auth,
        email.trim(),
        password
      );
      if (displayName.trim()) {
        await updateProfile(result.user, { displayName: displayName.trim() });
      }
      activeUidRef.current = result.user.uid;
      await syncWithBackend(result.user, displayName.trim() || undefined);
    },
    [syncWithBackend]
  );

  const resetPassword = useCallback(async (email: string) => {
    const client = getFirebaseClientAuth();
    if (!client) {
      throw new Error("Firebase client is not configured.");
    }
    await sendPasswordResetEmail(client.auth, email.trim());
  }, []);

  const signOut = useCallback(async () => {
    activeUidRef.current = null;
    const client = getFirebaseClientAuth();
    if (client) {
      await firebaseSignOut(client.auth);
    }
    setFirebaseUser(null);
    setAppUser(null);
    setSessionError(null);
  }, []);

  const getIdToken = useCallback(async () => {
    if (!firebaseUser) return null;
    return firebaseUser.getIdToken();
  }, [firebaseUser]);

  const refreshProfile = useCallback(async () => {
    if (firebaseUser) {
      activeUidRef.current = firebaseUser.uid;
      await syncWithBackend(firebaseUser);
    }
  }, [firebaseUser, syncWithBackend]);

  const effectiveLoading = !hydrated || loading;
  const status: AuthStatus = effectiveLoading
    ? "loading"
    : appUser || firebaseUser
    ? "authenticated"
    : "unauthenticated";

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        appUser,
        status,
        loading: effectiveLoading,
        sessionError,
        firebaseConfigured,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        resetPassword,
        signOut,
        getIdToken,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
