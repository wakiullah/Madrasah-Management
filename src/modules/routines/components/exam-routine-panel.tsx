"use client";

import { useRef, useState, useTransition } from "react";
import {
  Plus,
  Save,
  Trash2,
  Printer,
  Download,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { toBnDigits } from "@/lib/utils";
import { downloadElementAsA4Pdf } from "@/lib/pdf";
import type { InstitutionSummary } from "@/modules/institution/institution.service";
import type { ClassOption } from "@/modules/students/student.service";
import type { ExamRoutineEntry, ExamRoutineItem } from "../routine.service";
import {
  deleteExamRoutineAction,
  saveExamRoutineAction,
} from "../routine.actions";

interface ExamRoutinePanelProps {
  institution: InstitutionSummary;
  classes: ClassOption[];
  initialExamRoutines: ExamRoutineItem[];
}

export function ExamRoutinePanel({
  institution,
  classes,
  initialExamRoutines,
}: ExamRoutinePanelProps) {
  const [routines, setRoutines] =
    useState<ExamRoutineItem[]>(initialExamRoutines);
  const [activeId, setActiveId] = useState<string>(
    initialExamRoutines[0]?.id ?? "NEW"
  );

  const activeRoutine = routines.find((r) => r.id === activeId) ?? null;

  const [classId, setClassId] = useState(
    activeRoutine?.classId ?? classes[0]?.id ?? ""
  );
  const [examName, setExamName] = useState(
    activeRoutine?.examName ?? `বার্ষিক পরীক্ষা ${institution.activeSession}`
  );
  const [instructions, setInstructions] = useState(
    activeRoutine?.instructions ??
      "১. পরীক্ষা শুরুর ১৫ মিনিট পূর্বে আসন গ্রহণ করতে হবে।\n২. প্রবেশপত্র ছাড়া কোনো পরীক্ষার্থী হলে প্রবেশ করতে পারবে না।"
  );
  const [entries, setEntries] = useState<ExamRoutineEntry[]>(
    activeRoutine?.entries ?? [
      {
        date: "১৫/১১/২০২৬",
        dayName: "রবিবার",
        time: "সকাল ১০:০০ - ০১:০০",
        subject: "বাংলা",
        room: "হল-০১",
      },
    ]
  );

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isPending, startTransition] = useTransition();
  const printRef = useRef<HTMLDivElement | null>(null);

  function loadRoutine(id: string) {
    setFeedback(null);
    setActiveId(id);
    if (id === "NEW") {
      setClassId(classes[0]?.id ?? "");
      setExamName(`নতুন পরীক্ষা ${institution.activeSession}`);
      setInstructions(
        "১. পরীক্ষা শুরুর ১৫ মিনিট পূর্বে আসন গ্রহণ করতে হবে।\n২. প্রবেশপত্র ছাড়া কোনো পরীক্ষার্থী হলে প্রবেশ করতে পারবে না।"
      );
      setEntries([
        {
          date: "",
          dayName: "রবিবার",
          time: "সকাল ১০:০০ - ০১:০০",
          subject: "",
          room: "",
        },
      ]);
      return;
    }

    const found = routines.find((r) => r.id === id);
    if (found) {
      setClassId(found.classId);
      setExamName(found.examName);
      setInstructions(found.instructions);
      setEntries(found.entries);
    }
  }

  function addRow() {
    const lastTime = entries[entries.length - 1]?.time || "সকাল ১০:০০ - ০১:০০";
    const lastRoom = entries[entries.length - 1]?.room || "";
    setEntries((prev) => [
      ...prev,
      { date: "", dayName: "মঙ্গলবার", time: lastTime, subject: "", room: lastRoom },
    ]);
  }

  function updateRow(
    idx: number,
    field: keyof ExamRoutineEntry,
    value: string
  ) {
    setEntries((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  }

  function removeRow(idx: number) {
    if (entries.length <= 1) return;
    setEntries((prev) => prev.filter((_, i) => i !== idx));
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    const validEntries = entries.filter(
      (en) => en.date.trim() && en.subject.trim()
    );
    if (validEntries.length === 0) {
      setFeedback({
        type: "error",
        text: "কমপক্ষে একটি পরীক্ষার তারিখ ও বিষয় লিখুন।",
      });
      return;
    }

    const className =
      classes.find((c) => c.id === classId)?.name ?? "অনির্ধারিত";

    startTransition(async () => {
      const res = await saveExamRoutineAction({
        id: activeId !== "NEW" ? activeId : undefined,
        classId,
        className,
        examName,
        instructions,
        entries: validEntries,
      });

      if (res.success && res.routine) {
        const saved = res.routine;
        setRoutines((prev) => {
          const exists = prev.some((r) => r.id === saved.id);
          return exists
            ? prev.map((r) => (r.id === saved.id ? saved : r))
            : [saved, ...prev];
        });
        setActiveId(saved.id);
      }

      setFeedback({
        type: res.success ? "success" : "error",
        text: res.message,
      });
    });
  }

  function handleDelete() {
    if (activeId === "NEW") return;
    const ok = window.confirm("আপনি কি এই পরীক্ষার রুটিনটি মুছে ফেলতে চান?");
    if (!ok) return;

    startTransition(async () => {
      const res = await deleteExamRoutineAction(activeId);
      if (res.success) {
        const remaining = routines.filter((r) => r.id !== activeId);
        setRoutines(remaining);
        loadRoutine(remaining[0]?.id ?? "NEW");
      }
    });
  }

  async function handleDownloadPdf() {
    if (!printRef.current) return;
    setIsExporting(true);
    try {
      await downloadElementAsA4Pdf(
        printRef.current,
        `পরীক্ষার-রুটিন-${examName}`
      );
    } finally {
      setIsExporting(false);
    }
  }

  const currentClassName =
    classes.find((c) => c.id === classId)?.name ?? "সকল শ্রেণি";

  return (
    <div className="space-y-4">
      {/* টপ কন্ট্রোল বার */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={activeId}
            onChange={(e) => loadRoutine(e.target.value)}
            className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm font-semibold text-foreground focus:border-primary focus:outline-none sm:w-auto sm:min-w-56"
          >
            {routines.map((r) => (
              <option key={r.id} value={r.id}>
                {r.examName} — {r.className}
              </option>
            ))}
            <option value="NEW">+ নতুন পরীক্ষার রুটিন তৈরি</option>
          </select>

          <button
            type="button"
            onClick={() => loadRoutine("NEW")}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-primary/30 bg-accent px-3 text-xs font-semibold text-accent-foreground hover:bg-primary/15 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>নতুন রুটিন</span>
          </button>

          {activeId !== "NEW" && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={isPending}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-background px-3 text-xs font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>মুছুন</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isExporting}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:bg-secondary cursor-pointer"
          >
            {isExporting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
            ) : (
              <Download className="h-3.5 w-3.5 text-primary" />
            )}
            <span>PDF</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-xs hover:opacity-90 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>প্রিন্ট</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`no-print flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "border-destructive/30 bg-destructive/10 text-destructive"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* স্প্লিট ভিউ: বামে এডিটর, ডানে লাইভ A4 প্রিভিউ */}
      <div className="grid items-start gap-5 xl:grid-cols-12">
        <form
          onSubmit={handleSave}
          className="no-print space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xs xl:col-span-5"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                শ্রেণি / বিভাগ *
              </label>
              <select
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                পরীক্ষার নাম *
              </label>
              <input
                required
                type="text"
                value={examName}
                onChange={(e) => setExamName(e.target.value)}
                className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-foreground">
                পরীক্ষার সময়সূচি ({toBnDigits(entries.length)}টি বিষয়)
              </label>
              <button
                type="button"
                onClick={addRow}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-semibold text-primary hover:bg-secondary cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>বিষয় যোগ</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {entries.map((row, idx) => (
                <div
                  key={idx}
                  className="space-y-2 rounded-xl border border-border bg-background/60 p-3"
                >
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={row.date}
                      onChange={(e) => updateRow(idx, "date", e.target.value)}
                      placeholder="তারিখ (১৫/১১/২০২৬)"
                      className="h-9 rounded-lg border border-input bg-card px-2.5 text-xs text-foreground"
                    />
                    <input
                      type="text"
                      value={row.dayName}
                      onChange={(e) =>
                        updateRow(idx, "dayName", e.target.value)
                      }
                      placeholder="বার (রবিবার)"
                      className="h-9 rounded-lg border border-input bg-card px-2.5 text-xs text-foreground"
                    />
                  </div>
                  <div className="grid grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={row.subject}
                      onChange={(e) =>
                        updateRow(idx, "subject", e.target.value)
                      }
                      placeholder="বিষয়ের নাম"
                      className="col-span-5 h-9 rounded-lg border border-input bg-card px-2.5 text-xs font-semibold text-foreground"
                    />
                    <input
                      type="text"
                      value={row.time}
                      onChange={(e) => updateRow(idx, "time", e.target.value)}
                      placeholder="সময়"
                      className="col-span-4 h-9 rounded-lg border border-input bg-card px-2 text-xs text-foreground"
                    />
                    <input
                      type="text"
                      value={row.room}
                      onChange={(e) => updateRow(idx, "room", e.target.value)}
                      placeholder="কক্ষ"
                      className="col-span-2 h-9 rounded-lg border border-input bg-card px-2 text-xs text-foreground"
                    />
                    <button
                      type="button"
                      onClick={() => removeRow(idx)}
                      disabled={entries.length <= 1}
                      className="col-span-1 flex items-center justify-center rounded-lg text-muted-foreground hover:text-destructive disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">
              নির্দেশাবলি
            </label>
            <textarea
              rows={3}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="w-full rounded-xl border border-input bg-background p-3 text-xs text-foreground focus:border-primary focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-xs hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>পরীক্ষার রুটিন সংরক্ষণ করুন</span>
          </button>
        </form>

        {/* ডানে: লাইভ A4 পরীক্ষার রুটিন */}
        <div className="xl:col-span-7 print:col-span-12">
          <div className="rounded-2xl border border-border bg-secondary/45 p-3 sm:p-5 print:rounded-none print:border-none print:bg-transparent print:p-0">
            <div
              ref={printRef}
              className="mx-auto flex aspect-[210/297] w-full flex-col justify-between bg-white p-8 text-slate-900 shadow-md print:aspect-auto print:min-h-[297mm] print:w-[210mm] print:p-[16mm] print:shadow-none"
            >
              <div>
                <div className="border-b-2 border-emerald-800 pb-4 text-center">
                  <p className="font-bn-formal text-xs font-medium text-emerald-800">
                    {institution.padTopText}
                  </p>
                  <h2 className="font-bn-formal mt-1 text-2xl font-bold text-emerald-950">
                    {institution.nameBn}
                  </h2>
                  <p className="text-xs text-slate-600">{institution.address}</p>
                  <div className="mt-3 inline-block rounded-full border border-emerald-800 px-5 py-1 text-sm font-bold text-emerald-950">
                    পরীক্ষার সময়সূচি (রুটিন)
                  </div>
                  <p className="mt-1.5 text-xs font-bold text-slate-700">
                    {examName} • শ্রেণি: {currentClassName} • শিক্ষাবর্ষ:{" "}
                    {institution.activeSession}
                  </p>
                </div>

                <table className="mt-6 w-full border-collapse text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-emerald-50 font-bold text-emerald-950">
                      <th className="border border-slate-400 px-3 py-2.5 text-center">
                        ক্রম
                      </th>
                      <th className="border border-slate-400 px-3 py-2.5">
                        তারিখ
                      </th>
                      <th className="border border-slate-400 px-3 py-2.5">
                        বার
                      </th>
                      <th className="border border-slate-400 px-3 py-2.5">
                        বিষয়
                      </th>
                      <th className="border border-slate-400 px-3 py-2.5">
                        সময়
                      </th>
                      <th className="border border-slate-400 px-3 py-2.5 text-center">
                        কক্ষ
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((row, idx) => (
                      <tr key={idx}>
                        <td className="border border-slate-400 px-3 py-2 text-center">
                          {toBnDigits(idx + 1)}
                        </td>
                        <td className="border border-slate-400 px-3 py-2 font-semibold">
                          {row.date || "—"}
                        </td>
                        <td className="border border-slate-400 px-3 py-2">
                          {row.dayName || "—"}
                        </td>
                        <td className="border border-slate-400 px-3 py-2 font-bold">
                          {row.subject || "—"}
                        </td>
                        <td className="border border-slate-400 px-3 py-2">
                          {row.time || "—"}
                        </td>
                        <td className="border border-slate-400 px-3 py-2 text-center">
                          {row.room || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {instructions.trim() && (
                  <div className="mt-6 rounded-xl border border-dashed border-slate-400 bg-slate-50/70 p-3.5 text-xs whitespace-pre-line text-slate-700">
                    <p className="mb-1 font-bold text-slate-900">
                      বিশেষ নির্দেশাবলি:
                    </p>
                    {instructions}
                  </div>
                )}
              </div>

              <div className="mt-12 flex items-end justify-between px-4 text-xs text-slate-700">
                <div className="border-t border-slate-500 pt-1 text-center">
                  <p className="font-semibold">পরীক্ষা নিয়ন্ত্রক</p>
                </div>
                <div className="border-t border-slate-500 pt-1 text-center">
                  <p className="font-semibold">
                    {institution.headName || institution.headTitle}
                  </p>
                  <p className="text-[11px]">{institution.headTitle}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
