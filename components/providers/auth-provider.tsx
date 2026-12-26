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
  signInWithGoogle: () => Promise<AppUser | null>;
  signInWithEmail: (email: string, password: string) => Promise<AppUser | null>;
  signUpWithEmail: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<AppUser | null>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  getIdToken: (forceRefresh?: boolean) => Promise<string | null>;
  ensureSession: (forceRefresh?: boolean) => Promise<{ token: string; user: AppUser | null } | null>;
  refreshProfile: () => Promise<AppUser | null>;
}

const AuthContext = createContext<AuthContextValue>({
  firebaseUser: null,
  appUser: null,
  status: "loading",
  loading: true,
  sessionError: null,
  firebaseConfigured: false,
  signInWithGoogle: async () => null,
  signInWithEmail: async () => null,
  signUpWithEmail: async () => null,
  resetPassword: async () => {},
  signOut: async () => {},
  getIdToken: async () => null,
  ensureSession: async () => null,
  refreshProfile: async () => null,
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
  const signUpInProgressRef = useRef<boolean>(false);
  const inFlightSyncRef = useRef<{ uid: string; promise: Promise<AppUser | null> } | null>(null);

  const syncWithBackend = useCallback(
    async (
      fbUser: FirebaseUser,
      explicitDisplayName?: string,
      forceRefresh = false
    ): Promise<AppUser | null> => {
      const targetUid = fbUser.uid;
      if (
        !explicitDisplayName &&
        !forceRefresh &&
        inFlightSyncRef.current &&
        inFlightSyncRef.current.uid === targetUid
      ) {
        return inFlightSyncRef.current.promise;
      }

      const promise = (async (): Promise<AppUser | null> => {
        try {
          const token = await fbUser.getIdToken(forceRefresh);
          if (activeUidRef.current !== targetUid) return null;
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
          if (activeUidRef.current !== targetUid) return null;
          if (res.ok && json?.ok && json.data?.user) {
            setAppUser(json.data.user);
            setSessionError(null);
            return json.data.user as AppUser;
          }
          setSessionError(json?.error?.message || "Session sync failed.");
          return null;
        } catch {
          if (activeUidRef.current === targetUid) {
            setSessionError("Unable to reach session service.");
          }
          return null;
        }
      })();

      inFlightSyncRef.current = { uid: targetUid, promise };
      void promise.finally(() => {
        if (inFlightSyncRef.current?.promise === promise) {
          inFlightSyncRef.current = null;
        }
      });
      return promise;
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
        // Avoid racing with signUpWithEmail before updateProfile completes.
        if (signUpInProgressRef.current) {
          return;
        }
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

  const signInWithGoogle = useCallback(async (): Promise<AppUser | null> => {
    const client = getFirebaseClientAuth();
    if (!client) {
      throw new Error("Firebase client is not configured.");
    }
    const result = await signInWithPopup(client.auth, client.provider);
    activeUidRef.current = result.user.uid;
    setFirebaseUser(result.user);
    const synced = await syncWithBackend(result.user);
    setLoading(false);
    return synced;
  }, [syncWithBackend]);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<AppUser | null> => {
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
      setFirebaseUser(result.user);
      const synced = await syncWithBackend(result.user);
      setLoading(false);
      return synced;
    },
    [syncWithBackend]
  );

  const signUpWithEmail = useCallback(
    async (
      email: string,
      password: string,
      displayName: string
    ): Promise<AppUser | null> => {
      const client = getFirebaseClientAuth();
      if (!client) {
        throw new Error("Firebase client is not configured.");
      }
      signUpInProgressRef.current = true;
      try {
        const result = await createUserWithEmailAndPassword(
          client.auth,
          email.trim(),
          password
        );
        activeUidRef.current = result.user.uid;
        setFirebaseUser(result.user);
        if (displayName.trim()) {
          await updateProfile(result.user, { displayName: displayName.trim() });
        }
        const synced = await syncWithBackend(
          result.user,
          displayName.trim() || undefined
        );
        return synced;
      } finally {
        signUpInProgressRef.current = false;
        setLoading(false);
      }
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
    signUpInProgressRef.current = false;
    inFlightSyncRef.current = null;
    const client = getFirebaseClientAuth();
    if (client) {
      await firebaseSignOut(client.auth);
    }
    setFirebaseUser(null);
    setAppUser(null);
    setSessionError(null);
  }, []);

  const getIdToken = useCallback(
    async (forceRefresh = false): Promise<string | null> => {
      // Always prefer live Firebase Auth currentUser so callers immediately
      // after email/password or Google sign-in never see stale React state.
      const liveUser = getFirebaseClientAuth()?.auth.currentUser ?? firebaseUser;
      if (!liveUser) return null;
      return liveUser.getIdToken(forceRefresh);
    },
    [firebaseUser]
  );

  const ensureSession = useCallback(
    async (
      forceRefresh = false
    ): Promise<{ token: string; user: AppUser | null } | null> => {
      const liveUser = getFirebaseClientAuth()?.auth.currentUser ?? firebaseUser;
      if (!liveUser) return null;
      activeUidRef.current = liveUser.uid;
      setFirebaseUser(liveUser);
      const user = await syncWithBackend(liveUser, undefined, forceRefresh);
      const token = await liveUser.getIdToken(forceRefresh);
      return { token, user };
    },
    [firebaseUser, syncWithBackend]
  );

  const refreshProfile = useCallback(async (): Promise<AppUser | null> => {
    const liveUser = getFirebaseClientAuth()?.auth.currentUser ?? firebaseUser;
    if (!liveUser) return null;
    activeUidRef.current = liveUser.uid;
    return syncWithBackend(liveUser);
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
        ensureSession,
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
