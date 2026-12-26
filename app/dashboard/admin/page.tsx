"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
  totalProducts: number;
}

interface AdminUserRow {
  _id: string;
  displayName: string;
  email: string;
  phone?: string;
  location?: string;
  accountType?: "customer" | "retailer";
  registrationCompleted?: boolean;
  role: "customer" | "artisan" | "coordinator" | "admin";
}

interface AdminArtisanRow {
  _id: string;
  name: string;
  nameKn?: string;
  profilePhoto?: string;
  location: string;
  district: string;
  yearsExperience: number;
  craftCategories: string[];
  portfolioPhotos?: { url: string }[];
  approvalStatus: "pending" | "approved" | "rejected";
  visibility: "public" | "private";
  isSample?: boolean;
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
  const { appUser, firebaseUser, loading, sessionError, getIdToken, refreshProfile } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [artisans, setArtisans] = useState<AdminArtisanRow[]>([]);
  const [coordinators, setCoordinators] = useState<CoordinatorRow[]>([]);
  const [pendingHeritage, setPendingHeritage] = useState<PendingHeritage[]>([]);
  const [searchQ, setSearchQ] = useState("");
  const [actionMsg, setActionMsg] = useState("");

  const loadAdminData = useCallback(
    async (query = "") => {
      const token = await getIdToken();
      if (!token) return;
      const sp = new URLSearchParams();
      if (query.trim()) sp.set("q", query.trim());
      const res = await fetch(`/api/admin/stats?${sp.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) {
        setStats(json.data.stats);
        setUsers(json.data.users || []);
        setArtisans(json.data.artisans || []);
        setCoordinators(json.data.coordinators || []);
        setPendingHeritage(json.data.pendingHeritage || []);
      } else if (res.status === 503) {
        setActionMsg(t.common.adminServiceUnavailable);
      } else if (res.status === 401) {
        setActionMsg(t.common.sessionExpired);
      } else if (res.status === 403) {
        setActionMsg(t.common.permissionDenied);
      } else {
        setActionMsg(json?.error?.message || t.common.adminServiceUnavailable);
      }
    },
    [
      getIdToken,
      t.common.adminServiceUnavailable,
      t.common.permissionDenied,
      t.common.sessionExpired,
    ]
  );

  useEffect(() => {
    if (!loading && !firebaseUser && !appUser) {
      router.replace("/login");
    }
  }, [loading, firebaseUser, appUser, router]);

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
      loadAdminData(searchQ);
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
    setActionMsg(t.common.successSaved);
    loadAdminData(searchQ);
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
    loadAdminData(searchQ);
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
      loadAdminData(searchQ);
    }
  };

  if (loading) {
    return <div className="p-12 text-center">{t.common.loading}</div>;
  }

  if (!appUser && firebaseUser && sessionError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center space-y-4">
        <p className="text-[#8a231c]">{t.common.adminServiceUnavailable}</p>
        <div className="flex justify-center gap-3">
          <Button onClick={() => void refreshProfile()}>{t.common.retry}</Button>
          <Link href="/login">
            <Button variant="outline">{t.nav.login}</Button>
          </Link>
        </div>
      </div>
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

  if (appUser.role !== "admin") {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center space-y-4">
        <p>{t.common.permissionDenied}</p>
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
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1f211f]">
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

      {/* Search Users & Artisans */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadAdminData(searchQ);
        }}
        className="flex gap-2 max-w-md"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#77746d]" />
          <Input
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder={t.common.searchPlaceholder}
            className="pl-9"
          />
        </div>
        <Button type="submit">{t.common.search}</Button>
      </form>

      {actionMsg && (
        <p className="rounded-md border border-[#a98445]/40 bg-[#f2ead8] p-3 text-sm font-medium text-[#7a5d27]">
          {actionMsg}
        </p>
      )}

      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {[
            { label: t.dashboard.totalUsers, value: stats.totalUsers },
            { label: t.dashboard.totalArtisans, value: stats.totalArtisans },
            { label: t.dashboard.pendingApprovals, value: stats.pendingApprovals },
            { label: t.dashboard.publicHeritageCount, value: stats.publicHeritageCount },
            { label: t.dashboard.totalEnquiries, value: stats.totalEnquiries },
            { label: t.products.productsCountLabel, value: stats.totalProducts },
          ].map((s, idx) => (
            <Card key={idx}>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs sm:text-sm text-[#77746d]">
                  {s.label}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-[#1f211f]">{s.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* All Registered Artisans + Approvals */}
        <Card>
          <CardHeader>
            <CardTitle>
              {t.dashboard.totalArtisans} ({artisans.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {artisans.length === 0 && pendingHeritage.length === 0 ? (
              <p className="text-sm text-[#77746d]">{t.common.noResults}</p>
            ) : (
              <>
                {artisans.map((a) => (
                  <div
                    key={a._id}
                    className="flex flex-col gap-2.5 rounded-md border border-[#dcd4c4] bg-[#fcfaf5] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        {a.profilePhoto ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={a.profilePhoto}
                            alt={a.name}
                            className="h-11 w-11 rounded-full object-cover border border-[#dcd4c4]"
                          />
                        ) : (
                          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#ece6da] font-bold text-[#a65e45]">
                            {a.name.slice(0, 1)}
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-sm">{a.name}</p>
                          <p className="text-xs text-[#77746d]">
                            {a.location}, {a.district} · {a.yearsExperience} {t.artisans.yearsShort} ·{" "}
                            {(a.portfolioPhotos || []).length} {t.artisans.photosShort}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-1.5">
                        <Badge
                          variant={
                            a.approvalStatus === "approved"
                              ? "success"
                              : a.approvalStatus === "rejected"
                              ? "danger"
                              : "warning"
                          }
                        >
                          {a.approvalStatus === "approved"
                            ? t.common.approvedBadge
                            : a.approvalStatus === "rejected"
                            ? t.common.rejectedBadge
                            : t.common.pendingBadge}
                        </Badge>
                        {a.isSample && (
                          <Badge variant="accent">{t.common.sampleBadge}</Badge>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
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
                      {a.approvalStatus !== "approved" && (
                        <Button
                          size="sm"
                          onClick={() => handleArtisanApproval(a._id, "approved")}
                        >
                          {t.dashboard.approve}
                        </Button>
                      )}
                      {a.approvalStatus !== "rejected" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleArtisanApproval(a._id, "rejected")}
                        >
                          {t.dashboard.reject}
                        </Button>
                      )}
                      <Link href={`/artisans/${a._id}`}>
                        <Button size="sm" variant="ghost">
                          {t.common.viewDetails}
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}

                {pendingHeritage.map((h) => (
                  <div
                    key={h._id}
                    className="flex items-center justify-between gap-2 rounded-md border border-[#dcd4c4] p-3"
                  >
                    <div>
                      <span className="font-mono text-xs text-[#a65e45]">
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

        {/* User Management (All Customers, Retailers, Artisans, Coordinators, Admins) */}
        <Card>
          <CardHeader>
            <CardTitle>
              {t.dashboard.userManagement} ({users.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {users.map((u) => (
              <div
                key={u._id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-md border border-[#dcd4c4] p-3"
              >
                <div className="space-y-0.5">
                  <p className="font-semibold text-sm">{u.displayName}</p>
                  <p className="text-xs text-[#77746d]">
                    {u.email}
                    {u.phone ? ` · ${u.phone}` : ""}
                    {u.location ? ` · ${u.location}` : ""}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <Badge variant="default">{t.roles[u.role]}</Badge>
                    {u.accountType === "retailer" && (
                      <Badge variant="accent">{t.artisans.retailerBadge}</Badge>
                    )}
                    {u.registrationCompleted && (
                      <Badge variant="success">{t.artisans.onboardedBadge}</Badge>
                    )}
                  </div>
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
