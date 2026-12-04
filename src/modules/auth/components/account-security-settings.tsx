"use client";

import { useState, useTransition } from "react";
import {
  Mail,
  KeyRound,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";
import {
  changeAccountEmailAction,
  changeAccountPasswordAction,
} from "../auth.actions";

interface AccountSecuritySettingsProps {
  currentEmail: string | null;
}

export function AccountSecuritySettings({
  currentEmail,
}: AccountSecuritySettingsProps) {
  const [displayedEmail, setDisplayedEmail] = useState(currentEmail ?? "");
  const [newEmail, setNewEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [emailStatus, setEmailStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isEmailPending, startEmailTransition] = useTransition();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPasswordPending, startPasswordTransition] = useTransition();

  if (!currentEmail) {
    return (
      <div className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-foreground sm:text-lg">
              অ্যাকাউন্ট নিরাপত্তা (ইমেইল ও পাসওয়ার্ড)
            </h2>
            <p className="text-xs text-muted-foreground">
              লগইন থাকা অবস্থায় এখান থেকে অ্যাকাউন্টের ইমেইল এবং পাসওয়ার্ড পরিবর্তন করা যাবে।
            </p>
          </div>
        </div>
      </div>
    );
  }

  function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setEmailStatus(null);
    startEmailTransition(async () => {
      const res = await changeAccountEmailAction({
        newEmail,
        currentPassword: emailPassword,
      });
      if (res.success && res.newEmail) {
        setDisplayedEmail(res.newEmail);
        setNewEmail("");
        setEmailPassword("");
      }
      setEmailStatus({
        type: res.success ? "success" : "error",
        text: res.message,
      });
    });
  }

  function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPasswordStatus(null);
    startPasswordTransition(async () => {
      const res = await changeAccountPasswordAction({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      if (res.success) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
      setPasswordStatus({
        type: res.success ? "success" : "error",
        text: res.message,
      });
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-foreground">
            অ্যাকাউন্ট নিরাপত্তা
          </h2>
          <p className="text-xs text-muted-foreground">
            আপনার লগইন ইমেইল ও পাসওয়ার্ড পরিবর্তন করুন
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* ইমেইল পরিবর্তন ফর্ম */}
        <form
          onSubmit={handleEmailSubmit}
          className="flex flex-col justify-between space-y-4 rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-6"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <Mail className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-bold text-foreground">
                লগইন ইমেইল পরিবর্তন
              </h3>
            </div>

            <div className="rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5 text-xs">
              <span className="text-muted-foreground">বর্তমান ইমেইল: </span>
              <span className="font-semibold text-foreground">
                {displayedEmail}
              </span>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                নতুন ইমেইল ঠিকানা *
              </label>
              <input
                required
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="new-email@example.com"
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                বর্তমান পাসওয়ার্ড (নিশ্চিতকরণের জন্য) *
              </label>
              <input
                required
                type="password"
                value={emailPassword}
                onChange={(e) => setEmailPassword(e.target.value)}
                placeholder="আপনার বর্তমান পাসওয়ার্ড লিখুন"
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-border pt-4">
            {emailStatus && (
              <div
                className={`flex items-center gap-1.5 text-xs font-medium ${
                  emailStatus.type === "success"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-destructive"
                }`}
              >
                {emailStatus.type === "success" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{emailStatus.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isEmailPending}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-xs hover:opacity-90 disabled:opacity-60 sm:w-auto cursor-pointer"
            >
              {isEmailPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Mail className="h-4 w-4" />
              )}
              <span>
                {isEmailPending ? "পরিবর্তন হচ্ছে..." : "ইমেইল পরিবর্তন করুন"}
              </span>
            </button>
          </div>
        </form>

        {/* পাসওয়ার্ড পরিবর্তন ফর্ম */}
        <form
          onSubmit={handlePasswordSubmit}
          className="flex flex-col justify-between space-y-4 rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-6"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <KeyRound className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-bold text-foreground">
                পাসওয়ার্ড পরিবর্তন
              </h3>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                বর্তমান পাসওয়ার্ড *
              </label>
              <input
                required
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="বর্তমান পাসওয়ার্ড"
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর) *
              </label>
              <input
                required
                minLength={6}
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="নতুন পাসওয়ার্ড"
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                নতুন পাসওয়ার্ড নিশ্চিত করুন *
              </label>
              <input
                required
                minLength={6}
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="পুনরায় নতুন পাসওয়ার্ড লিখুন"
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-border pt-4">
            {passwordStatus && (
              <div
                className={`flex items-center gap-1.5 text-xs font-medium ${
                  passwordStatus.type === "success"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-destructive"
                }`}
              >
                {passwordStatus.type === "success" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{passwordStatus.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isPasswordPending}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-xs hover:opacity-90 disabled:opacity-60 sm:w-auto cursor-pointer"
            >
              {isPasswordPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <KeyRound className="h-4 w-4" />
              )}
              <span>
                {isPasswordPending
                  ? "পরিবর্তন হচ্ছে..."
                  : "পাসওয়ার্ড পরিবর্তন করুন"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
