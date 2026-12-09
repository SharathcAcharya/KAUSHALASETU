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
  preferredLanguage: Locale;
  savedArtisanIds: string[];
}

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  appUser: AppUser | null;
  loading: boolean;
  firebaseConfigured: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  firebaseUser: null,
  appUser: null,
  loading: true,
  firebaseConfigured: false,
  signInWithGoogle: async () => {},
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

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        appUser,
        loading,
        firebaseConfigured,
        signInWithGoogle,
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
