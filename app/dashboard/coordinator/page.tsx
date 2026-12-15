"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useLanguage } from "@/components/providers/language-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/brand/brand-logo";

interface AssignedArtisan {
  _id: string;
  name: string;
  nameKn?: string;
  location: string;
  district: string;
  skills: string[];
  approvalStatus: string;
}

interface EnquiryRow {
  _id: string;
  referenceCode: string;
  artisanId: string;
  customerId?: string;
  customerName: string;
  contactDetails: string;
  requiredService: string;
  description: string;
  status: string;
}

export default function CoordinatorDashboardPage() {
  const { t, locale } = useLanguage();
  const { appUser, loading, getIdToken } = useAuth();
  const [artisans, setArtisans] = useState<AssignedArtisan[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryRow[]>([]);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [heritageCount, setHeritageCount] = useState(0);

  const loadCoordinatorData = useCallback(async () => {
    const token = await getIdToken();
    if (!token) return;
    const [aRes, eRes, hRes] = await Promise.all([
      fetch("/api/artisans?mine=true", {
        headers: { Authorization: `Bearer ${token}` },
      }).then((r) => r.json()),
      fetch("/api/enquiries", {
        headers: { Authorization: `Bearer ${token}` },
      }).then((r) => r.json()),
      fetch("/api/heritage?scope=manage", {
        headers: { Authorization: `Bearer ${token}` },
      }).then((r) => r.json()),
    ]);
    if (aRes?.ok) setArtisans(aRes.data.artisans || []);
    if (eRes?.ok) setEnquiries(eRes.data.enquiries || []);
    if (hRes?.ok) setHeritageCount((hRes.data.designs || []).length);
  }, [getIdToken]);

  useEffect(() => {
    if (!appUser) return;
    queueMicrotask(() => {
      void loadCoordinatorData();
    });
  }, [appUser, loadCoordinatorData]);

  const handleEnquiryStatus = async (id: string, status: string) => {
    const token = await getIdToken();
    if (!token) return;
    await fetch(`/api/enquiries/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    loadCoordinatorData();
  };

  const handleAddNote = async (id: string) => {
    const note = (noteDrafts[id] || "").trim();
    if (!note) return;
    const token = await getIdToken();
    if (!token) return;
    await fetch(`/api/enquiries/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ internalNote: note }),
    });
    setNoteDrafts((prev) => ({ ...prev, [id]: "" }));
    loadCoordinatorData();
  };

  if (loading) {
    return <div className="p-12 text-center">{t.common.loading}</div>;
  }

  if (!appUser || !["coordinator", "admin"].includes(appUser.role)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center space-y-4">
        <p>{t.common.unauthorized}</p>
        <Link href="/dashboard">
          <Button variant="outline">{t.common.back}</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex items-center gap-3">
        <BrandLogo variant="emblem" />
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1c2536]">
          {t.dashboard.coordinatorTitle}
        </h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-[#546070]">
              {t.dashboard.assignedArtisans}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-[#1c2536]">{artisans.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-[#546070]">
              {t.dashboard.enquiryAssistance}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-[#9e4f28]">{enquiries.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-[#546070]">
              {t.dashboard.digitisationProgress}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-[#246a46]">{heritageCount}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t.dashboard.assignedArtisans}</CardTitle>
        </CardHeader>
        <CardContent>
          {artisans.length === 0 ? (
            <p className="text-sm text-[#546070]">{t.artisans.noArtisans}</p>
          ) : (
            <div className="space-y-3">
              {artisans.map((a) => (
                <div
                  key={a._id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-[#e2d8c8] p-4"
                >
                  <div>
                    <p className="font-semibold">
                      {locale !== "en" && a.nameKn ? a.nameKn : a.name}
                    </p>
                    <p className="text-xs text-[#546070]">
                      {a.location}, {a.district}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="default">
                      {a.approvalStatus === "approved"
                        ? t.common.approvedBadge
                        : a.approvalStatus === "rejected"
                        ? t.common.rejectedBadge
                        : t.common.pendingBadge}
                    </Badge>
                    <Link href={`/artisans/${a._id}`}>
                      <Button variant="outline" size="sm">
                        {t.common.viewDetails}
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.dashboard.enquiryAssistance}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {enquiries.length === 0 ? (
            <p className="text-sm text-[#77746d]">{t.enquiries.noEnquiries}</p>
          ) : (
            enquiries.map((enq) => (
              <div
                key={enq._id}
                className="rounded-md border border-[#dcd4c4] bg-[#f5f1e8] p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#a65e45]">
                    {enq.referenceCode}
                  </span>
                  <span className="text-xs text-[#77746d]">{enq.contactDetails}</span>
                </div>
                <p className="font-semibold text-sm">
                  {enq.customerName} — {enq.requiredService}
                </p>
                <p className="text-sm text-[#77746d]">{enq.description}</p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Select
                    value={enq.status}
                    onChange={(e) => handleEnquiryStatus(enq._id, e.target.value)}
                    className="sm:w-52"
                  >
                    {Object.keys(t.enquiries.statuses).map((st) => (
                      <option key={st} value={st}>
                        {
                          t.enquiries.statuses[
                            st as keyof typeof t.enquiries.statuses
                          ]
                        }
                      </option>
                    ))}
                  </Select>
                  <div className="flex flex-1 gap-2">
                    <Input
                      value={noteDrafts[enq._id] || ""}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({
                          ...prev,
                          [enq._id]: e.target.value,
                        }))
                      }
                      placeholder={t.enquiries.addNote}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => handleAddNote(enq._id)}
                    >
                      {t.enquiries.addNote}
                    </Button>
                  </div>
                </div>
                {enq.status !== "cancelled" &&
                  enq.status !== "confirmed" &&
                  artisans.some(
                    (a) => a._id === enq.artisanId && a.approvalStatus === "approved"
                  ) && (
                    <div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          const token = await getIdToken();
                          if (!token) return;
                          await fetch("/api/orders", {
                            method: "POST",
                            headers: {
                              "Content-Type": "application/json",
                              Authorization: `Bearer ${token}`,
                            },
                            body: JSON.stringify({
                              artisanId: enq.artisanId,
                              enquiryId: enq._id,
                              customerId: enq.customerId || undefined,
                              customerName: enq.customerName,
                              workDescription: `${enq.requiredService}: ${enq.description}`.slice(0, 1800),
                            }),
                          });
                          loadCoordinatorData();
                        }}
                      >
                        {t.orders.createOrder} ({enq.referenceCode})
                      </Button>
                    </div>
                  )}
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
