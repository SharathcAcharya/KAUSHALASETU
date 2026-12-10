"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X, LogIn, LogOut, LayoutDashboard } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { LanguageSelector } from "./language-selector";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/brand/brand-logo";

export function Navbar() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const { status, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: "/", label: t.nav.home },
    { href: "/artisans", label: t.nav.artisans },
    { href: "/heritage", label: t.nav.heritage },
    { href: "/enquiries/new", label: t.nav.newEnquiry },
  ];

  const isLoggedIn = status === "authenticated";

  return (
    <header className="sticky top-0 z-40 border-b border-[#dcd4c4] bg-[#f5f1e8]/95 backdrop-blur-xs">
      <div className="mx-auto flex h-[calc(var(--header-height)-1px)] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center hover:opacity-95"
        >
          <BrandLogo variant="compact" priority />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1" aria-label="Main">
          {navItems.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#ece6da] text-[#a65e45] font-semibold"
                    : "text-[#1f211f] hover:bg-[#ece6da]/70"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden md:block">
            <LanguageSelector compact />
          </div>

          {status === "loading" ? (
            <div className="hidden sm:flex items-center gap-2">
              <div className="h-9 w-20 rounded-md bg-[#ece6da]/70" aria-hidden="true" />
              <div className="h-9 w-20 rounded-md bg-[#ece6da]/70" aria-hidden="true" />
            </div>
          ) : isLoggedIn ? (
            <div className="hidden sm:flex items-center gap-2">
              <Link href="/dashboard">
                <Button variant="secondary" size="sm">
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  {t.nav.dashboard}
                </Button>
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => signOut()}
                aria-label={t.nav.logout}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="hidden xl:inline">{t.nav.logout}</span>
              </Button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link href="/register">
                <Button variant="outline" size="sm">
                  {t.nav.register}
                </Button>
              </Link>
              <Link href="/login">
                <Button size="sm">
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  {t.nav.login}
                </Button>
              </Link>
            </div>
          )}

          {/* Mobile menu button */}
          <button
            type="button"
            className="inline-flex lg:hidden h-11 w-11 items-center justify-center rounded-lg border border-[#e2d8c8] bg-white text-[#1c2536] cursor-pointer"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? t.nav.close : t.nav.menu}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#e2d8c8] bg-[#faf7f2] px-4 py-4 space-y-4">
          <div className="flex justify-start">
            <LanguageSelector />
          </div>
          <nav className="flex flex-col gap-1.5" aria-label="Mobile">
            {navItems.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`min-h-11 flex items-center rounded-lg px-4 py-2.5 text-base font-medium ${
                    active
                      ? "bg-[#f2ece1] text-[#9e4f28] font-semibold"
                      : "text-[#1c2536] hover:bg-[#f2ece1]/70"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="pt-2 border-t border-[#e2d8c8] flex flex-col gap-2">
            {status === "loading" ? (
            <div className="hidden sm:flex items-center gap-2">
              <div className="h-9 w-20 rounded-md bg-[#ece6da]/70" aria-hidden="true" />
              <div className="h-9 w-20 rounded-md bg-[#ece6da]/70" aria-hidden="true" />
            </div>
          ) : isLoggedIn ? (
              <>
                <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
                  <Button variant="secondary" className="w-full justify-start">
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                    {t.nav.dashboard}
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => {
                    signOut();
                    setMobileOpen(false);
                  }}
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  {t.nav.logout}
                </Button>
              </>
            ) : (
              <div className="flex flex-col gap-2">
                <Link href="/register" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" className="w-full">
                    {t.nav.register}
                  </Button>
                </Link>
                <Link href="/login" onClick={() => setMobileOpen(false)}>
                  <Button className="w-full">
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    {t.nav.login}
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
