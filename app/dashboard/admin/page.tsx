"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useLanguage } from "@/components/providers/language-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BrandLogo } from "@/components/brand/brand-logo";

interface AdminStats {
  totalUsers: number;
  totalArtisans: number;
  pendingApprovals: number;
  publicHeritageCount: number;
  totalEnquiries: number;
  totalOrders: number;
}

interface AdminUserRow {
  _id: string;
  displayName: string;
  email: string;
  role: "customer" | "artisan" | "coordinator" | "admin";
}

interface PendingArtisan {
  _id: string;
  name: string;
  location: string;
  district: string;
}

interface PendingHeritage {
  _id: string;
  designCode: string;
  title: string;
  containsSensitiveInfo: boolean;
}

interface CoordinatorRow {
  _id: string;
  displayName: string;
  email: string;
}

export default function AdminDashboardPage() {
  const { t } = useLanguage();
  const { appUser, loading, getIdToken } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [coordinators, setCoordinators] = useState<CoordinatorRow[]>([]);
  const [pendingArtisans, setPendingArtisans] = useState<PendingArtisan[]>([]);
  const [pendingHeritage, setPendingHeritage] = useState<PendingHeritage[]>([]);
  const [actionMsg, setActionMsg] = useState("");

  const loadAdminData = useCallback(async () => {
    const token = await getIdToken();
    if (!token) return;
    const res = await fetch("/api/admin/stats", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await res.json();
    if (json.ok) {
      setStats(json.data.stats);
      setUsers(json.data.users || []);
      setCoordinators(json.data.coordinators || []);
      setPendingArtisans(json.data.pendingArtisans || []);
      setPendingHeritage(json.data.pendingHeritage || []);
    }
  }, [getIdToken]);

  useEffect(() => {
    if (appUser?.role === "admin") {
      queueMicrotask(() => {
        void loadAdminData();
      });
    }
  }, [appUser, loadAdminData]);

  const handleRoleChange = async (userId: string, role: string) => {
    setActionMsg("");
    const token = await getIdToken();
    if (!token) return;
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ role }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      setActionMsg(json?.error?.message || t.common.errorGeneric);
    } else {
      setActionMsg(t.common.successSaved);
      loadAdminData();
    }
  };

  const handleArtisanApproval = async (
    id: string,
    approvalStatus: "approved" | "rejected"
  ) => {
    const token = await getIdToken();
    if (!token) return;
    await fetch(`/api/artisans/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ approvalStatus }),
    });
    loadAdminData();
  };

  const handleAssignCoordinator = async (
    artisanId: string,
    coordinatorId: string
  ) => {
    if (!coordinatorId) return;
    const token = await getIdToken();
    if (!token) return;
    await fetch(`/api/artisans/${artisanId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ managedByCoordinatorId: coordinatorId }),
    });
    setActionMsg(t.common.successSaved);
    loadAdminData();
  };

  const handleSeed = async (method: "POST" | "DELETE") => {
    setActionMsg("");
    const token = await getIdToken();
    if (!token) return;
    const res = await fetch("/api/admin/seed", {
      method,
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setActionMsg(t.common.successSaved);
      loadAdminData();
    }
  };

  if (loading) {
    return <div className="p-12 text-center">{t.common.loading}</div>;
  }

  if (!appUser || appUser.role !== "admin") {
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
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <BrandLogo variant="emblem" />
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1c2536]">
            {t.dashboard.adminTitle}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => handleSeed("POST")}>
            {t.dashboard.seedDemoData}
          </Button>
          <Button variant="outline" onClick={() => handleSeed("DELETE")}>
            {t.dashboard.clearDemoData}
          </Button>
        </div>
      </div>

      {actionMsg && (
        <p className="rounded-lg border border-[#9e4f28]/30 bg-[#f5ebd6] p-3 text-sm font-medium text-[#7a5410]">
          {actionMsg}
        </p>
      )}

      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: t.dashboard.totalUsers, value: stats.totalUsers },
            { label: t.dashboard.totalArtisans, value: stats.totalArtisans },
            { label: t.dashboard.pendingApprovals, value: stats.pendingApprovals },
            {
              label: t.dashboard.publicHeritageCount,
              value: stats.publicHeritageCount,
            },
            { label: t.dashboard.totalEnquiries, value: stats.totalEnquiries },
          ].map((s, idx) => (
            <Card key={idx}>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs sm:text-sm text-[#546070]">
                  {s.label}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-[#1c2536]">{s.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t.dashboard.pendingApprovals}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {pendingArtisans.length === 0 && pendingHeritage.length === 0 ? (
              <p className="text-sm text-[#546070]">{t.common.noResults}</p>
            ) : (
              <>
                {pendingArtisans.map((a) => (
                  <div
                    key={a._id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e2d8c8] p-3"
                  >
                    <div>
                      <p className="font-semibold text-sm">{a.name}</p>
                      <p className="text-xs text-[#546070]">
                        {a.location}, {a.district}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {coordinators.length > 0 && (
                        <Select
                          defaultValue=""
                          onChange={(e) =>
                            handleAssignCoordinator(a._id, e.target.value)
                          }
                          className="min-h-9 w-44 text-xs"
                          aria-label={t.dashboard.assignCoordinator}
                        >
                          <option value="">{t.dashboard.assignCoordinator}</option>
                          {coordinators.map((c) => (
                            <option key={c._id} value={c._id}>
                              {c.displayName}
                            </option>
                          ))}
                        </Select>
                      )}
                      <Button
                        size="sm"
                        onClick={() => handleArtisanApproval(a._id, "approved")}
                      >
                        {t.dashboard.approve}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleArtisanApproval(a._id, "rejected")}
                      >
                        {t.dashboard.reject}
                      </Button>
                    </div>
                  </div>
                ))}
                {pendingHeritage.map((h) => (
                  <div
                    key={h._id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#e2d8c8] p-3"
                  >
                    <div>
                      <span className="font-mono text-xs text-[#9e4f28]">
                        {h.designCode}
                      </span>
                      <p className="font-semibold text-sm">{h.title}</p>
                    </div>
                    <Link href={`/heritage/${h._id}`}>
                      <Button size="sm" variant="outline">
                        {t.common.viewDetails}
                      </Button>
                    </Link>
                  </div>
                ))}
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t.dashboard.userManagement}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {users.map((u) => (
              <div
                key={u._id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-[#e2d8c8] p-3"
              >
                <div>
                  <p className="font-semibold text-sm">{u.displayName}</p>
                  <p className="text-xs text-[#546070]">{u.email}</p>
                  <Badge variant="default" className="mt-1">
                    {t.roles[u.role]}
                  </Badge>
                </div>
                <Select
                  value={u.role}
                  onChange={(e) => handleRoleChange(u._id, e.target.value)}
                  className="sm:w-44"
                  aria-label={t.dashboard.changeRole}
                >
                  <option value="customer">{t.roles.customer}</option>
                  <option value="artisan">{t.roles.artisan}</option>
                  <option value="coordinator">{t.roles.coordinator}</option>
                  <option value="admin">{t.roles.admin}</option>
                </Select>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
