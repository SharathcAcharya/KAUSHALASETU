"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLanguage } from "@/components/providers/language-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LanguageSelector } from "@/components/layout/language-selector";
import { BrandLogo } from "@/components/brand/brand-logo";
import { formatDate } from "@/lib/utils";

interface EnquiryRow {
  _id: string;
  referenceCode: string;
  requiredService: string;
  description: string;
  status: string;
  createdAt: string;
}

interface OrderRow {
  _id: string;
  orderNumber: string;
  workDescription: string;
  agreedPrice?: string;
  expectedCompletionDate?: string;
  deliveryNotes?: string;
  status: string;
  createdAt: string;
}

interface SavedArtisanInfo {
  _id: string;
  name: string;
  nameKn?: string;
  location: string;
}

export default function CustomerDashboardPage() {
  const { t, locale } = useLanguage();
  const { appUser, loading, getIdToken, refreshProfile } = useAuth();
  const [enquiries, setEnquiries] = useState<EnquiryRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [notifications, setNotifications] = useState<
    {
      _id: string;
      titleKn: string;
      titleEn: string;
      messageKn: string;
      messageEn: string;
      isRead: boolean;
      createdAt: string;
    }[]
  >([]);
  const [savedArtisans, setSavedArtisans] = useState<SavedArtisanInfo[]>([]);
  const [editName, setEditName] = useState(appUser?.displayName || "");
  const [editPhone, setEditPhone] = useState(appUser?.phone || "");
  const [editLocation, setEditLocation] = useState(appUser?.location || "");
  const [editAccountType, setEditAccountType] = useState<"customer" | "retailer">(
    appUser?.accountType || "customer"
  );
  const [profileMsg, setProfileMsg] = useState("");

  useEffect(() => {
    if (!appUser) return;
    queueMicrotask(() => {
      setEditName(appUser.displayName || "");
      setEditPhone(appUser.phone || "");
      setEditLocation(appUser.location || "");
      setEditAccountType(appUser.accountType || "customer");
    });
    getIdToken().then((token) => {
      if (!token) return;
      Promise.all([
        fetch("/api/enquiries", {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json()),
        fetch("/api/orders", {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json()),
        fetch("/api/notifications", {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json()),
      ]).then(([eJson, oJson, nJson]) => {
        if (eJson?.ok && Array.isArray(eJson.data?.enquiries)) {
          setEnquiries(eJson.data.enquiries);
        }
        if (oJson?.ok && Array.isArray(oJson.data?.orders)) {
          setOrders(oJson.data.orders);
        }
        if (nJson?.ok && Array.isArray(nJson.data?.notifications)) {
          setNotifications(nJson.data.notifications);
        }
      });
    });

    if (appUser.savedArtisanIds.length > 0) {
      Promise.all(
        appUser.savedArtisanIds.map((id) =>
          fetch(`/api/artisans/${id}`)
            .then((r) => r.json())
            .then((j) => (j.ok ? j.data.artisan : null))
            .catch(() => null)
        )
      ).then((results) => {
        setSavedArtisans(results.filter(Boolean));
      });
    }
  }, [appUser, getIdToken]);

  if (loading) {
    return (
      <div className="p-12 text-center text-[#546070]">{t.common.loading}</div>
    );
  }

  if (!appUser) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center space-y-4">
        <p>{t.common.authRequired}</p>
        <Link href="/login">
          <Button>{t.nav.login}</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <BrandLogo variant="emblem" />
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1c2536]">
              {t.dashboard.customerTitle}
            </h1>
            <p className="text-sm text-[#546070]">{appUser.displayName}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/enquiries/new">
            <Button>{t.nav.newEnquiry}</Button>
          </Link>
          {appUser.role === "customer" && (
            <Link href="/register/artisan">
              <Button variant="outline">{t.home.artisanBannerCta}</Button>
            </Link>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t.dashboard.myEnquiries}</CardTitle>
            </CardHeader>
            <CardContent>
              {enquiries.length === 0 ? (
                <p className="text-sm text-[#546070]">{t.enquiries.noEnquiries}</p>
              ) : (
                <div className="space-y-3">
                  {enquiries.map((enq) => (
                    <div
                      key={enq._id}
                      className="rounded-lg border border-[#e2d8c8] bg-[#faf7f2] p-4 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#9e4f28]">
                          {enq.referenceCode}
                        </span>
                        <Badge variant="primary">
                          {t.enquiries.statuses[
                            enq.status as keyof typeof t.enquiries.statuses
                          ] || enq.status}
                        </Badge>
                      </div>
                      <p className="font-semibold text-[#1c2536]">
                        {enq.requiredService}
                      </p>
                      <p className="text-sm text-[#546070]">{enq.description}</p>
                      <p className="text-xs text-[#546070]">
                        {formatDate(enq.createdAt, locale)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.dashboard.myOrders}</CardTitle>
            </CardHeader>
            <CardContent>
              {orders.length === 0 ? (
                <p className="text-sm text-[#546070]">{t.orders.noOrders}</p>
              ) : (
                <div className="space-y-3">
                  {orders.map((ord) => (
                    <div
                      key={ord._id}
                      className="rounded-lg border border-[#e2d8c8] bg-[#faf7f2] p-4 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#9e4f28]">
                          {ord.orderNumber}
                        </span>
                        <Badge variant="default">
                          {t.orders.statuses[
                            ord.status as keyof typeof t.orders.statuses
                          ] || ord.status}
                        </Badge>
                      </div>
                      <p className="text-sm font-medium text-[#1c2536]">
                        {ord.workDescription}
                      </p>
                      {ord.agreedPrice && (
                        <p className="text-xs text-[#546070]">
                          {t.orders.agreedPrice}: {ord.agreedPrice}
                        </p>
                      )}
                      {ord.expectedCompletionDate && (
                        <p className="text-xs text-[#546070]">
                          {t.orders.expectedCompletion}:{" "}
                          {ord.expectedCompletionDate}
                        </p>
                      )}
                      {ord.deliveryNotes && (
                        <p className="text-xs text-[#546070]">
                          {t.orders.deliveryNotes}: {ord.deliveryNotes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t.dashboard.myProfile}</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setProfileMsg("");
                  const token = await getIdToken();
                  if (!token) return;
                  const res = await fetch("/api/auth/register/customer", {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json",
                      Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                      displayName: editName || appUser.displayName,
                      phone: editPhone || appUser.phone || "0000000000",
                      location: editLocation || appUser.location || "Karnataka",
                      accountType: editAccountType,
                      preferredLanguage: locale,
                    }),
                  });
                  if (res.ok) {
                    setProfileMsg(t.common.successSaved);
                    await refreshProfile();
                  } else {
                    setProfileMsg(t.common.errorGeneric);
                  }
                }}
                className="space-y-3"
              >
                <Input
                  placeholder={t.enquiries.customerName}
                  value={editName || appUser.displayName}
                  onChange={(e) => setEditName(e.target.value)}
                />
                <Input
                  placeholder={t.auth.phoneLabel}
                  value={editPhone || appUser.phone || ""}
                  onChange={(e) => setEditPhone(e.target.value)}
                />
                <Input
                  placeholder={t.artisans.locationLabel}
                  value={editLocation || appUser.location || ""}
                  onChange={(e) => setEditLocation(e.target.value)}
                />
                <Select
                  value={editAccountType}
                  onChange={(e) =>
                    setEditAccountType(e.target.value as "customer" | "retailer")
                  }
                >
                  <option value="customer">{t.roles.customer}</option>
                  <option value="retailer">{t.artisans.retailerBadge}</option>
                </Select>
                {profileMsg && (
                  <p className="text-xs font-medium text-[#a65e45]">{profileMsg}</p>
                )}
                <Button type="submit" size="sm" className="w-full">
                  {t.common.save}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.dashboard.savedArtisans}</CardTitle>
            </CardHeader>
            <CardContent>
              {appUser.savedArtisanIds.length === 0 ? (
                <p className="text-sm text-[#546070]">{t.common.noResults}</p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {savedArtisans.length > 0
                    ? savedArtisans.map((a) => (
                        <Link
                          key={a._id}
                          href={`/artisans/${a._id}`}
                          className="rounded-lg border border-[#e2d8c8] bg-[#faf7f2] p-3 hover:border-[#9e4f28]"
                        >
                          <p className="text-sm font-semibold text-[#1c2536]">
                            {locale !== "en" && a.nameKn ? a.nameKn : a.name}
                          </p>
                          <p className="text-xs text-[#546070]">{a.location}</p>
                        </Link>
                      ))
                    : appUser.savedArtisanIds.map((id) => (
                        <Link
                          key={id}
                          href={`/artisans/${id}`}
                          className="text-sm font-medium text-[#9e4f28] hover:underline"
                        >
                          {t.common.viewDetails} →
                        </Link>
                      ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.dashboard.myNotifications}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {notifications.length === 0 ? (
                <p className="text-sm text-[#77746d]">{t.notifications.empty}</p>
              ) : (
                notifications.slice(0, 6).map((n) => (
                  <div
                    key={n._id}
                    className={`rounded-md border border-[#dcd4c4] p-2.5 text-xs ${
                      n.isRead ? "bg-[#fcfaf5]" : "bg-[#f2ead8]/70"
                    }`}
                  >
                    <p className="font-semibold text-[#1f211f]">
                      {locale === "en" ? n.titleEn : n.titleKn}
                    </p>
                    <p className="text-[#77746d]">
                      {locale === "en" ? n.messageEn : n.messageKn}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.dashboard.languageSettings}</CardTitle>
            </CardHeader>
            <CardContent>
              <LanguageSelector />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
