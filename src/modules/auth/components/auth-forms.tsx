"use client";

import { useActionState, useState } from "react";
import {
  GraduationCap,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  Building2,
  LogIn,
} from "lucide-react";
import {
  loginAction,
  setupInstitutionAction,
  type AuthActionState,
} from "../auth.actions";
import { ThemeToggle } from "@/components/ui/theme-toggle";

interface AuthFormsProps {
  defaultTab: "login" | "setup";
  isDbConfigured: boolean;
}

const initialState: AuthActionState = {};

export function AuthForms({ defaultTab, isDbConfigured }: AuthFormsProps) {
  const [tab, setTab] = useState<"login" | "setup">(defaultTab);
  const [showPassword, setShowPassword] = useState(false);

  const [loginState, loginFormAction, isLoggingIn] = useActionState(
    loginAction,
    initialState
  );
  const [setupState, setupFormAction, isSettingUp] = useActionState(
    setupInstitutionAction,
    initialState
  );

  const activeError = tab === "login" ? loginState.error : setupState.error;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="fixed top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md space-y-6">
        {/* ব্র্যান্ড */}
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
            <GraduationCap className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            শিক্ষাঙ্গন
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            স্কুল ও মাদ্রাসা ব্যবস্থাপনা সফটওয়্যার
          </p>
        </div>

        {/* কার্ড */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
          {/* ট্যাব সুইচার */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-secondary p-1">
            <button
              type="button"
              onClick={() => setTab("login")}
              className={`inline-flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition-all cursor-pointer ${
                tab === "login"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <LogIn className="h-4 w-4" />
              <span>লগইন</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("setup")}
              className={`inline-flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition-all cursor-pointer ${
                tab === "setup"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Building2 className="h-4 w-4" />
              <span>নতুন প্রতিষ্ঠান</span>
            </button>
          </div>

          {!isDbConfigured && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                লগইন বা নিবন্ধনের জন্য <code>.env.local</code> ফাইলে{" "}
                <code>MONGODB_URI</code> এবং <code>AUTH_SECRET</code> যুক্ত করুন।
              </span>
            </div>
          )}

          {activeError && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs font-medium text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{activeError}</span>
            </div>
          )}

          {tab === "login" ? (
            <form action={loginFormAction} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-foreground">
                  ইমেইল ঠিকানা
                </label>
                <input
                  required
                  name="email"
                  type="email"
                  placeholder="admin@madrasa.edu.bd"
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-foreground">
                  পাসওয়ার্ড
                </label>
                <div className="relative">
                  <input
                    required
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    className="h-10 w-full rounded-lg border border-input bg-background pr-10 pl-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    aria-label="পাসওয়ার্ড দেখুন"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-xs transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                {isLoggingIn && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{isLoggingIn ? "যাচাই হচ্ছে..." : "প্রবেশ করুন"}</span>
              </button>
            </form>
          ) : (
            <form action={setupFormAction} className="mt-5 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground">
                  প্রতিষ্ঠানের নাম (বাংলায়) *
                </label>
                <input
                  required
                  name="institutionName"
                  type="text"
                  placeholder="যেমন: দারুল উলূম আদর্শ মাদ্রাসা"
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-foreground">
                    মোবাইল নম্বর *
                  </label>
                  <input
                    required
                    name="phone"
                    type="tel"
                    placeholder="০১৭XXXXXXXX"
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-foreground">
                    এডমিনের নাম *
                  </label>
                  <input
                    required
                    name="adminName"
                    type="text"
                    placeholder="এডমিনের নাম লিখুন"
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground">
                  প্রতিষ্ঠানের ঠিকানা *
                </label>
                <input
                  required
                  name="address"
                  type="text"
                  placeholder="গ্রাম/রোড, উপজেলা, জেলা"
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground">
                  অ্যাডমিন ইমেইল *
                </label>
                <input
                  required
                  name="email"
                  type="email"
                  placeholder="admin@madrasa.edu.bd"
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground">
                  পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর) *
                </label>
                <input
                  required
                  name="password"
                  type={showPassword ? "text" : "password"}
                  minLength={6}
                  placeholder="••••••••"
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <button
                type="submit"
                disabled={isSettingUp}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-xs transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                {isSettingUp && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {isSettingUp
                    ? "অ্যাকাউন্ট তৈরি হচ্ছে..."
                    : "প্রতিষ্ঠান নিবন্ধন করুন"}
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
