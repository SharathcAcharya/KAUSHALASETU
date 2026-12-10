"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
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
  const firebaseConfigured = isFirebaseClientConfigured();
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(firebaseConfigured);

  const syncWithBackend = useCallback(async (fbUser: FirebaseUser) => {
    try {
      const token = await fbUser.getIdToken();
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.ok && json.data?.user) {
          setAppUser(json.data.user);
        }
      }
    } catch {
      // Backend might not be configured yet; keep firebaseUser for graceful UI notice
    }
  }, []);

  useEffect(() => {
    const client = getFirebaseClientAuth();
    if (!client) {
      return;
    }

    const unsubscribe = onAuthStateChanged(client.auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await syncWithBackend(user);
      } else {
        setAppUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [syncWithBackend]);

  const signInWithGoogle = useCallback(async () => {
    const client = getFirebaseClientAuth();
    if (!client) {
      throw new Error("Firebase client is not configured.");
    }
    const result = await signInWithPopup(client.auth, client.provider);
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
      await syncWithBackend(result.user);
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
    const client = getFirebaseClientAuth();
    if (client) {
      await firebaseSignOut(client.auth);
    }
    setFirebaseUser(null);
    setAppUser(null);
  }, []);

  const getIdToken = useCallback(async () => {
    if (!firebaseUser) return null;
    return firebaseUser.getIdToken();
  }, [firebaseUser]);

  const refreshProfile = useCallback(async () => {
    if (firebaseUser) {
      await syncWithBackend(firebaseUser);
    }
  }, [firebaseUser, syncWithBackend]);

  const status: AuthStatus = loading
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
        loading,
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
