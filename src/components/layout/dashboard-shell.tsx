"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  GraduationCap,
  Menu,
  X,
  Building2,
  CalendarDays,
  ChevronRight,
  LogOut,
  LogIn,
} from "lucide-react";
import { DASHBOARD_NAV } from "@/config/navigation";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { logoutAction } from "@/modules/auth/auth.actions";
import { cn } from "@/lib/utils";

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "সুপার অ্যাডমিন",
  ADMIN: "অ্যাডমিন",
  TEACHER: "শিক্ষক",
  ACCOUNTANT: "হিসাবরক্ষক",
};

interface DashboardShellProps {
  institutionName: string;
  activeSession: string;
  isDbConnected: boolean;
  user: {
    name: string;
    role: string;
  } | null;
  children: React.ReactNode;
}

export function DashboardShell({
  institutionName,
  activeSession,
  isDbConnected,
  user,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const SidebarContent = (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      {/* ব্র্যান্ড হেডার */}
      <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <GraduationCap className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-bold tracking-tight text-foreground">
            শিক্ষাঙ্গন
          </p>
          <p className="truncate text-xs text-muted-foreground">
            স্কুল ও মাদ্রাসা ব্যবস্থাপনা
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary lg:hidden"
          aria-label="মেনু বন্ধ করুন"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* নেভিগেশন মেনু */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {DASHBOARD_NAV.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wide text-muted-foreground">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const hasSubItems = Boolean(item.subItems?.length);
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : hasSubItems
                      ? pathname === item.href
                      : pathname === item.href ||
                        pathname.startsWith(`${item.href}/`);

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all",
                        isActive
                          ? "bg-primary/10 text-primary dark:bg-primary/15"
                          : "text-sidebar-foreground hover:bg-secondary hover:text-foreground"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0 transition-colors",
                          isActive
                            ? "text-primary"
                            : "text-muted-foreground group-hover:text-foreground"
                        )}
                      />
                      <span className="truncate">{item.title}</span>
                      {isActive && (
                        <ChevronRight className="ml-auto h-3.5 w-3.5 text-primary/70" />
                      )}
                    </Link>
                    {item.subItems && item.subItems.length > 0 && (
                      <ul className="mt-0.5 ml-4 space-y-0.5 border-l border-sidebar-border pl-2.5">
                        {item.subItems.map((sub) => {
                          const SubIcon = sub.icon;
                          const isSubActive =
                            pathname === sub.href ||
                            pathname.startsWith(`${sub.href}/`);
                          return (
                            <li key={sub.href}>
                              <Link
                                href={sub.href}
                                onClick={() => setMobileOpen(false)}
                                className={cn(
                                  "group flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-all",
                                  isSubActive
                                    ? "bg-primary/10 text-primary dark:bg-primary/15"
                                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                                )}
                              >
                                <SubIcon
                                  className={cn(
                                    "h-3.5 w-3.5 shrink-0 transition-colors",
                                    isSubActive
                                      ? "text-primary"
                                      : "text-muted-foreground group-hover:text-foreground"
                                  )}
                                />
                                <span className="truncate">{sub.title}</span>
                                {isSubActive && (
                                  <ChevronRight className="ml-auto h-3 w-3 text-primary/70" />
                                )}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* ফুটার: প্রতিষ্ঠানের স্ট্যাটাস */}
      <div className="border-t border-sidebar-border p-3">
        <div className="rounded-xl border border-border bg-card p-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
              <Building2 className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground">
                {institutionName}
              </p>
              <div className="mt-0.5 flex items-center gap-1.5">
                <span
                  className={cn(
                    "inline-block h-1.5 w-1.5 rounded-full",
                    isDbConnected ? "bg-emerald-500" : "bg-amber-500"
                  )}
                />
                <span className="text-[11px] text-muted-foreground">
                  {isDbConnected ? "ডেটাবেস সংযুক্ত" : "প্রিভিউ মোড"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen overflow-x-clip bg-background">
      {/* ডেস্কটপ সাইডবার */}
      <aside className="no-print hidden w-64 shrink-0 border-r border-sidebar-border lg:block">
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* মোবাইল ড্রয়ার */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] shadow-xl">
            {SidebarContent}
          </div>
        </div>
      )}

      {/* মূল কন্টেন্ট এরিয়া */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* টপবার */}
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-border bg-card/85 px-3 backdrop-blur-md sm:h-16 sm:gap-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-foreground hover:bg-secondary lg:hidden"
              aria-label="মেনু খুলুন"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link
              href="/settings#sessions"
              className="hidden items-center gap-2 rounded-lg border border-border bg-secondary/60 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary sm:inline-flex"
              title="শিক্ষাবর্ষ পরিবর্তন করুন"
            >
              <CalendarDays className="h-3.5 w-3.5 text-primary" />
              <span>শিক্ষাবর্ষ: {activeSession}</span>
            </Link>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {user ? (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2.5 rounded-lg border border-border bg-card px-2.5 py-1.5">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    {user.name.slice(0, 1)}
                  </div>
                  <div className="hidden text-left sm:block">
                    <p className="text-xs font-semibold leading-none text-foreground">
                      {user.name}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-none text-muted-foreground">
                      {ROLE_LABELS[user.role] || user.role}
                    </p>
                  </div>
                </div>
                <form action={logoutAction}>
                  <button
                    type="submit"
                    title="লগআউট"
                    aria-label="লগআউট"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    <span className="hidden md:inline">লগআউট</span>
                  </button>
                </form>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:bg-secondary"
              >
                <LogIn className="h-3.5 w-3.5 text-primary" />
                <span>লগইন</span>
              </Link>
            )}
          </div>
        </header>

        {/* পেজ বডি */}
        <main className="flex-1 p-3 sm:p-5 lg:p-8 print:p-0">{children}</main>
      </div>
    </div>
  );
}
