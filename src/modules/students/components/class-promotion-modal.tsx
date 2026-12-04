"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  GraduationCap,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
} from "lucide-react";
import { toBnDigits, cn } from "@/lib/utils";
import { formatMeritPositionBn } from "@/modules/results/grading";
import {
  getPromotionCandidatesAction,
  getPromotionSetupAction,
  promoteStudentsAction,
  type PromotionCandidate,
  type PromotionSetupData,
} from "../promotion.actions";

interface ClassPromotionModalProps {
  isOpen: boolean;
  defaultClassId?: string;
  onClose: () => void;
}

export function ClassPromotionModal({
  isOpen,
  defaultClassId,
  onClose,
}: ClassPromotionModalProps) {
  const router = useRouter();
  const [setup, setSetup] = useState<PromotionSetupData | null>(null);
  const [sourceSessionId, setSourceSessionId] = useState("");
  const [sourceClassId, setSourceClassId] = useState("");
  const [examId, setExamId] = useState("");
  const [targetSessionId, setTargetSessionId] = useState("");
  const [targetClassId, setTargetClassId] = useState("");
  const [rollMode, setRollMode] = useState<"merit" | "keep">("merit");
  const [markSourceAsPassed, setMarkSourceAsPassed] = useState(true);

  const [candidates, setCandidates] = useState<PromotionCandidate[]>([]);
  const [selectedMap, setSelectedMap] = useState<Record<string, boolean>>({});
  const [customRolls, setCustomRolls] = useState<Record<string, number>>({});
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!isOpen) return;
    setFeedback(null);
    getPromotionSetupAction().then((data) => {
      setSetup(data);
      const currentSess = data.sessions.find((s) => s.isCurrent) ?? data.sessions[0];
      const otherSess = data.sessions.find((s) => !s.isCurrent) ?? currentSess;
      const srcClass =
        data.classes.find((c) => c.id === defaultClassId) ?? data.classes[0];
      const srcIdx = data.classes.findIndex((c) => c.id === srcClass?.id);
      const nextClass =
        srcIdx >= 0 && srcIdx + 1 < data.classes.length
          ? data.classes[srcIdx + 1]
          : null;

      setSourceSessionId(currentSess?.id ?? "");
      setTargetSessionId(otherSess?.id ?? "");
      setSourceClassId(srcClass?.id ?? "");
      setTargetClassId(nextClass?.id ?? "__GRADUATED__");
      setExamId("");
    });
  }, [isOpen, defaultClassId]);

  const availableExams = useMemo(() => {
    if (!setup) return [];
    return setup.exams.filter(
      (e) => e.sessionId === sourceSessionId && e.classId === sourceClassId
    );
  }, [setup, sourceSessionId, sourceClassId]);

  useEffect(() => {
    if (!isOpen || !sourceSessionId || !sourceClassId) return;
    setLoadingCandidates(true);
    getPromotionCandidatesAction({
      sourceSessionId,
      sourceClassId,
      examId: examId || undefined,
    })
      .then((list) => {
        setCandidates(list);
        const sel: Record<string, boolean> = {};
        const rolls: Record<string, number> = {};
        let meritSeq = 1;
        for (const c of list) {
          const shouldSelect = examId ? c.isPassed : true;
          sel[c.studentId] = shouldSelect;
          if (rollMode === "merit" && examId) {
            rolls[c.studentId] = shouldSelect ? meritSeq++ : c.roll;
          } else {
            rolls[c.studentId] = c.roll;
          }
        }
        setSelectedMap(sel);
        setCustomRolls(rolls);
      })
      .finally(() => setLoadingCandidates(false));
  }, [isOpen, sourceSessionId, sourceClassId, examId, rollMode]);

  if (!isOpen) return null;

  const selectedCount = candidates.filter((c) => selectedMap[c.studentId]).length;

  function toggleAll(checked: boolean) {
    const next: Record<string, boolean> = {};
    for (const c of candidates) {
      next[c.studentId] = checked;
    }
    setSelectedMap(next);
  }

  function handlePromote() {
    setFeedback(null);
    const entries = candidates
      .filter((c) => selectedMap[c.studentId])
      .map((c) => ({
        studentId: c.studentId,
        newRoll: customRolls[c.studentId] || c.roll,
      }));

    if (entries.length === 0) {
      setFeedback({
        type: "error",
        text: "প্রমোশনের জন্য কমপক্ষে একজন শিক্ষার্থী নির্বাচন করুন।",
      });
      return;
    }

    startTransition(async () => {
      const res = await promoteStudentsAction({
        sourceSessionId,
        sourceClassId,
        targetSessionId,
        targetClassId,
        markSourceAsPassed,
        entries,
      });

      setFeedback({
        type: res.success ? "success" : "error",
        text: res.message,
      });

      if (res.success) {
        router.refresh();
      }
    });
  }

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col rounded-2xl border border-border bg-card shadow-xl">
        {/* হেডার */}
        <div className="flex items-center justify-between border-b border-border px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground sm:text-lg">
                ক্লাস প্রমোশন (নতুন শিক্ষাবর্ষে উন্নীতকরণ)
              </h2>
              <p className="text-xs text-muted-foreground">
                বার্ষিক ফলাফল অনুযায়ী উত্তীর্ণ শিক্ষার্থীদের ১ ক্লিকে পরবর্তী শ্রেণি ও নতুন সেশনে প্রমোশন দিন
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* বডি */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
          {!setup ? (
            <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              <span>তথ্য লোড হচ্ছে...</span>
            </div>
          ) : (
            <>
              {/* উৎস ও গন্তব্য ফিল্টার */}
              <div className="grid gap-3 rounded-xl border border-border bg-secondary/20 p-3.5 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                    উৎস শিক্ষাবর্ষ
                  </label>
                  <select
                    value={sourceSessionId}
                    onChange={(e) => {
                      setSourceSessionId(e.target.value);
                      setExamId("");
                    }}
                    className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs font-semibold"
                  >
                    {setup.sessions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} {s.isCurrent ? "(বর্তমান)" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                    উৎস শ্রেণি
                  </label>
                  <select
                    value={sourceClassId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSourceClassId(nextId);
                      setExamId("");
                      const idx = setup.classes.findIndex((c) => c.id === nextId);
                      const nextCls =
                        idx >= 0 && idx + 1 < setup.classes.length
                          ? setup.classes[idx + 1]
                          : null;
                      setTargetClassId(nextCls?.id ?? "__GRADUATED__");
                    }}
                    className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs font-semibold"
                  >
                    {setup.classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                    গন্তব্য শিক্ষাবর্ষ (নতুন)
                  </label>
                  <select
                    value={targetSessionId}
                    onChange={(e) => setTargetSessionId(e.target.value)}
                    className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs font-semibold"
                  >
                    {setup.sessions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} {s.isCurrent ? "(বর্তমান)" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                    পরবর্তী শ্রেণি (গন্তব্য)
                  </label>
                  <select
                    value={targetClassId}
                    onChange={(e) => setTargetClassId(e.target.value)}
                    className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs font-semibold"
                  >
                    {setup.classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                    <option value="__GRADUATED__">
                      উত্তীর্ণ / সমাপ্ত (PASSED)
                    </option>
                  </select>
                </div>
              </div>

              {/* পরীক্ষা ও রোল অপশন */}
              <div className="grid gap-3 rounded-xl border border-border bg-card p-3.5 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                    বার্ষিক পরীক্ষা অনুযায়ী ফিল্টার (ঐচ্ছিক)
                  </label>
                  <select
                    value={examId}
                    onChange={(e) => setExamId(e.target.value)}
                    className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs font-medium"
                  >
                    <option value="">পরীক্ষা ছাড়াই সকল সক্রিয় শিক্ষার্থী</option>
                    {availableExams.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                    নতুন রোল নম্বর নির্ধারণ
                  </label>
                  <select
                    value={rollMode}
                    onChange={(e) =>
                      setRollMode(e.target.value as "merit" | "keep")
                    }
                    className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs font-medium"
                  >
                    <option value="merit">মেধাক্রম অনুযায়ী (১, ২, ৩...)</option>
                    <option value="keep">আগের রোল নম্বরই থাকবে</option>
                  </select>
                </div>

                <div className="flex items-end pb-1">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                    <input
                      type="checkbox"
                      checked={markSourceAsPassed}
                      onChange={(e) => setMarkSourceAsPassed(e.target.checked)}
                      className="h-4 w-4 rounded border-input accent-primary"
                    />
                    <span>পুরনো সেশনে &ldquo;উত্তীর্ণ&rdquo; চিহ্নিত করুন</span>
                  </label>
                </div>
              </div>

              {/* শিক্ষার্থী তালিকা */}
              {loadingCandidates ? (
                <div className="flex items-center justify-center py-10 text-xs text-muted-foreground">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  <span>শিক্ষার্থী ও ফলাফল লোড হচ্ছে...</span>
                </div>
              ) : candidates.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
                  নির্বাচিত সেশন ও শ্রেণিতে কোনো সক্রিয় শিক্ষার্থী পাওয়া যায়নি।
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-border">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-secondary/50 text-muted-foreground">
                        <th className="w-10 px-3 py-2.5 text-center">
                          <input
                            type="checkbox"
                            checked={
                              candidates.length > 0 &&
                              selectedCount === candidates.length
                            }
                            onChange={(e) => toggleAll(e.target.checked)}
                            className="h-4 w-4 rounded border-input accent-primary"
                          />
                        </th>
                        <th className="px-3 py-2.5">আগের রোল</th>
                        <th className="px-3 py-2.5">শিক্ষার্থীর নাম</th>
                        {examId && (
                          <>
                            <th className="px-3 py-2.5 text-center">ফলাফল</th>
                            <th className="px-3 py-2.5 text-center">GPA</th>
                            <th className="px-3 py-2.5 text-center">মেধাক্রম</th>
                          </>
                        )}
                        {targetClassId !== "__GRADUATED__" && (
                          <th className="w-28 px-3 py-2.5 text-center">
                            নতুন রোল
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {candidates.map((c) => (
                        <tr
                          key={c.studentId}
                          className={cn(
                            "transition-colors hover:bg-secondary/20",
                            selectedMap[c.studentId] && "bg-primary/5"
                          )}
                        >
                          <td className="px-3 py-2 text-center">
                            <input
                              type="checkbox"
                              checked={Boolean(selectedMap[c.studentId])}
                              onChange={(e) =>
                                setSelectedMap((prev) => ({
                                  ...prev,
                                  [c.studentId]: e.target.checked,
                                }))
                              }
                              className="h-4 w-4 rounded border-input accent-primary"
                            />
                          </td>
                          <td className="px-3 py-2 font-semibold">
                            {toBnDigits(c.roll)}
                          </td>
                          <td className="px-3 py-2 font-medium text-foreground">
                            <div>{c.name}</div>
                            <div className="text-[10px] text-muted-foreground">
                              পিতা: {c.fatherName}
                            </div>
                          </td>
                          {examId && (
                            <>
                              <td className="px-3 py-2 text-center">
                                <span
                                  className={cn(
                                    "rounded-full px-2 py-0.5 text-[10px] font-bold",
                                    c.isPassed
                                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                      : "bg-destructive/10 text-destructive"
                                  )}
                                >
                                  {c.isPassed ? "উত্তীর্ণ" : "অকৃতকার্য"}
                                </span>
                              </td>
                              <td className="px-3 py-2 text-center font-bold">
                                {toBnDigits(c.gpa.toFixed(2))}
                              </td>
                              <td className="px-3 py-2 text-center font-bold text-primary">
                                {formatMeritPositionBn(c.meritPosition)}
                              </td>
                            </>
                          )}
                          {targetClassId !== "__GRADUATED__" && (
                            <td className="px-3 py-2 text-center">
                              <input
                                type="number"
                                min={1}
                                value={customRolls[c.studentId] ?? c.roll}
                                onChange={(e) =>
                                  setCustomRolls((prev) => ({
                                    ...prev,
                                    [c.studentId]: Math.max(
                                      1,
                                      Number(e.target.value) || 1
                                    ),
                                  }))
                                }
                                className="h-8 w-20 rounded-md border border-input bg-background px-2 text-center text-xs font-bold"
                              />
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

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
        </div>

        {/* ফুটার */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3.5 sm:px-6">
          <span className="text-xs font-medium text-muted-foreground">
            নির্বাচিত শিক্ষার্থী: {toBnDigits(selectedCount)} জন
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-border px-4 text-xs font-medium text-foreground hover:bg-secondary cursor-pointer"
            >
              বন্ধ করুন
            </button>
            <button
              type="button"
              onClick={handlePromote}
              disabled={isPending || selectedCount === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ArrowRight className="h-3.5 w-3.5" />
              )}
              <span>প্রমোশন সম্পন্ন করুন</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
