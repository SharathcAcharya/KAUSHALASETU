"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLanguage } from "@/components/providers/language-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

export default function CoordinatorDashboardPage() {
  const { t, locale } = useLanguage();
  const { appUser, loading, getIdToken } = useAuth();
  const [artisans, setArtisans] = useState<AssignedArtisan[]>([]);
  const [enquiriesCount, setEnquiriesCount] = useState(0);
  const [heritageCount, setHeritageCount] = useState(0);

  useEffect(() => {
    if (!appUser) return;
    getIdToken().then((token) => {
      if (!token) return;
      Promise.all([
        fetch("/api/artisans?mine=true", {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json()),
        fetch("/api/enquiries", {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json()),
        fetch("/api/heritage?scope=manage", {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json()),
      ]).then(([aRes, eRes, hRes]) => {
        if (aRes?.ok) setArtisans(aRes.data.artisans || []);
        if (eRes?.ok) setEnquiriesCount((eRes.data.enquiries || []).length);
        if (hRes?.ok) setHeritageCount((hRes.data.designs || []).length);
      });
    });
  }, [appUser, getIdToken]);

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
            <p className="text-3xl font-bold text-[#9e4f28]">{enquiriesCount}</p>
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
    </div>
  );
}
