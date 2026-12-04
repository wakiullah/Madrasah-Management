"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Plus,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRightLeft,
} from "lucide-react";
import { toBnDigits, cn } from "@/lib/utils";
import type { AcademicSessionItem } from "../session.service";
import {
  createAcademicSessionAction,
  switchActiveSessionAction,
} from "../session.actions";

export function SessionManagerCard({
  initialSessions,
}: {
  initialSessions: AcademicSessionItem[];
}) {
  const router = useRouter();
  const [sessions, setSessions] =
    useState<AcademicSessionItem[]>(initialSessions);
  const [newName, setNewName] = useState("");
  const [setAsCurrent, setSetAsCurrent] = useState(true);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    if (!newName.trim()) return;

    startTransition(async () => {
      const res = await createAcademicSessionAction({
        name: newName.trim(),
        setAsCurrent,
      });

      if (res.success && res.session) {
        setSessions((prev) => {
          const updated = setAsCurrent
            ? prev.map((s) => ({ ...s, isCurrent: false }))
            : prev;
          return [res.session!, ...updated];
        });
        setNewName("");
        router.refresh();
      }

      setFeedback({
        type: res.success ? "success" : "error",
        text: res.message,
      });
    });
  }

  function handleSwitch(sessionId: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await switchActiveSessionAction(sessionId);
      if (res.success) {
        setSessions((prev) =>
          prev.map((s) => ({
            ...s,
            isCurrent: s.id === sessionId,
          }))
        );
        router.refresh();
      }
      setFeedback({
        type: res.success ? "success" : "error",
        text: res.message,
      });
    });
  }

  return (
    <div
      id="sessions"
      className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-foreground sm:text-lg">
              শিক্ষাবর্ষ (Academic Session) ব্যবস্থাপনা
            </h2>
            <p className="text-xs text-muted-foreground">
              নতুন শিক্ষাবর্ষ (যেমন: ২০২৭) চালু করুন অথবা পূর্ববর্তী শিক্ষাবর্ষের তথ্য দেখতে সেশন পরিবর্তন করুন।
            </p>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={cn(
            "flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium",
            feedback.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
              : "border-destructive/30 bg-destructive/10 text-destructive"
          )}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* নতুন শিক্ষাবর্ষ তৈরি */}
        <form
          onSubmit={handleCreate}
          className="space-y-3 rounded-xl border border-border bg-secondary/20 p-4 lg:col-span-5"
        >
          <h3 className="text-xs font-bold text-foreground">
            নতুন শিক্ষাবর্ষ তৈরি করুন
          </h3>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
              শিক্ষাবর্ষের নাম *
            </label>
            <input
              required
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="যেমন: ২০২৭ বা ২০২৬-২০২৭"
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm focus:border-primary focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
            <input
              type="checkbox"
              checked={setAsCurrent}
              onChange={(e) => setSetAsCurrent(e.target.checked)}
              className="h-4 w-4 rounded border-input accent-primary"
            />
            <span>তৈরি করার সাথে সাথে সক্রিয় (Current) করুন</span>
          </label>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            {isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            <span>নতুন শিক্ষাবর্ষ যোগ করুন</span>
          </button>
        </form>

        {/* সেশন তালিকা */}
        <div className="space-y-2 lg:col-span-7">
          <h3 className="text-xs font-bold text-foreground">
            সংরক্ষিত শিক্ষাবর্ষসমূহ ({toBnDigits(sessions.length)}টি)
          </h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {sessions.map((s) => (
              <div
                key={s.id}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-xl border p-3 transition-colors",
                  s.isCurrent
                    ? "border-primary/50 bg-primary/5"
                    : "border-border bg-background"
                )}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-foreground">
                      {s.name}
                    </span>
                    {s.isCurrent && (
                      <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
                        সক্রিয়
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    মোট শিক্ষার্থী: {toBnDigits(s.studentCount)} জন
                  </p>
                </div>

                {!s.isCurrent && (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleSwitch(s.id)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-xs font-semibold text-foreground hover:bg-secondary cursor-pointer"
                  >
                    <ArrowRightLeft className="h-3 w-3 text-primary" />
                    <span>চালু করুন</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
