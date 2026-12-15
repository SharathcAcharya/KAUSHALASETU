"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { useHydrated } from "@/lib/hooks/use-hydrated";
import { formatDate } from "@/lib/utils";

export interface NotificationItem {
  _id: string;
  type: string;
  titleKn: string;
  titleEn: string;
  messageKn: string;
  messageEn: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export function NotificationBell() {
  const hydrated = useHydrated();
  const { status, appUser, firebaseUser, getIdToken } = useAuth();
  const { t, locale } = useLanguage();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const activeUserKey =
    hydrated && status === "authenticated"
      ? appUser?.id || firebaseUser?.uid || null
      : null;
  const latestUserKeyRef = useRef<string | null>(null);

  const loadNotifications = useCallback(
    async (expectedUserKey: string | null = activeUserKey) => {
      if (!hydrated || status !== "authenticated" || !expectedUserKey) return;
      try {
        const token = await getIdToken();
        if (!token || latestUserKeyRef.current !== expectedUserKey) return;
        const res = await fetch("/api/notifications", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json();
        if (latestUserKeyRef.current !== expectedUserKey) return;
        if (res.ok && json?.ok) {
          setItems(json.data.notifications || []);
          setUnreadCount(json.data.unreadCount || 0);
        }
      } catch {
        // Non-blocking notification fetch
      }
    },
    [hydrated, status, activeUserKey, getIdToken]
  );

  useEffect(() => {
    latestUserKeyRef.current = activeUserKey;

    if (!hydrated || status !== "authenticated" || !activeUserKey) {
      queueMicrotask(() => {
        setOpen(false);
        setItems([]);
        setUnreadCount(0);
      });
      return;
    }

    const userKeyForEffect = activeUserKey;
    queueMicrotask(() => {
      if (latestUserKeyRef.current !== userKeyForEffect) return;
      setOpen(false);
      setItems([]);
      setUnreadCount(0);
      void loadNotifications(userKeyForEffect);
    });
  }, [hydrated, status, activeUserKey, loadNotifications]);

  if (!hydrated || status !== "authenticated") return null;

  const handleMarkRead = async (id: string) => {
    const token = await getIdToken();
    if (!token) return;
    await fetch(`/api/notifications/${id}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    });
    loadNotifications();
  };

  const handleMarkAllRead = async () => {
    const token = await getIdToken();
    if (!token) return;
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    });
    loadNotifications();
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) void loadNotifications();
        }}
        aria-label={t.notifications.title}
        aria-expanded={open}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#dcd4c4] bg-[#fcfaf5] text-[#1f211f] hover:bg-[#ece6da] cursor-pointer"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            aria-label={`${unreadCount} ${t.notifications.unreadLabel}`}
            className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#a65e45] px-1 text-[10px] font-bold text-[#fcfaf5]"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-[#dcd4c4] bg-[#fcfaf5] shadow-lg z-50"
          role="region"
          aria-label={t.notifications.title}
        >
          <div className="flex items-center justify-between border-b border-[#dcd4c4] px-3.5 py-2.5">
            <span className="text-sm font-semibold text-[#1f211f]">
              {t.notifications.title}
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#a65e45] hover:underline cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                {t.notifications.markAllRead}
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[#dcd4c4]">
            {items.length === 0 ? (
              <p className="p-4 text-center text-xs text-[#77746d]">
                {t.notifications.empty}
              </p>
            ) : (
              items.map((n) => {
                const title = locale === "en" ? n.titleEn : n.titleKn;
                const msg = locale === "en" ? n.messageEn : n.messageKn;
                return (
                  <div
                    key={n._id}
                    className={`p-3 text-xs space-y-1 ${
                      n.isRead ? "bg-[#fcfaf5]" : "bg-[#f2ead8]/60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-[#1f211f]">{title}</p>
                      <span className="text-[10px] text-[#77746d] shrink-0">
                        {formatDate(n.createdAt, locale)}
                      </span>
                    </div>
                    <p className="text-[#77746d]">{msg}</p>
                    <div className="flex items-center gap-3 pt-0.5">
                      {n.link && (
                        <Link
                          href={n.link}
                          onClick={() => {
                            if (!n.isRead) void handleMarkRead(n._id);
                            setOpen(false);
                          }}
                          className="font-semibold text-[#a65e45] hover:underline"
                        >
                          {t.common.viewDetails}
                        </Link>
                      )}
                      {!n.isRead && (
                        <button
                          type="button"
                          onClick={() => void handleMarkRead(n._id)}
                          className="text-[#77746d] hover:text-[#1f211f] underline cursor-pointer"
                        >
                          ✓
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
