"use client";

import { useEffect, useRef, useState } from "react";
import {
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  UserRound,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import { toBnDigits, cn } from "@/lib/utils";
import type { ExamItem } from "../result.service";
import {
  getGradeFromPercentage,
  type ComputedStudentResult,
  type SubjectMarkInput,
} from "../grading";

type EntryMode = "subject" | "student" | "grid";

interface MarksEntryPanelProps {
  exam: ExamItem;
  results: ComputedStudentResult[];
  getMarkValue: (studentId: string, subjectName: string) => SubjectMarkInput;
  onUpdateMark: (
    studentId: string,
    subjectName: string,
    patch: Partial<SubjectMarkInput>
  ) => void;
  onSaveAll: () => void;
  isPending: boolean;
  hasUnsavedChanges: boolean;
  saveFeedback: { type: "success" | "error"; text: string } | null;
}

export function MarksEntryPanel({
  exam,
  results,
  getMarkValue,
  onUpdateMark,
  onSaveAll,
  isPending,
  hasUnsavedChanges,
  saveFeedback,
}: MarksEntryPanelProps) {
  const [mode, setMode] = useState<EntryMode>("subject");
  const [selectedSubjectName, setSelectedSubjectName] = useState(
    exam.subjects[0]?.name ?? ""
  );
  const [activeStudentIdx, setActiveStudentIdx] = useState(0);
  const [studentSearch, setStudentSearch] = useState("");
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // পরীক্ষা বদলালে বিষয় ও ইনডেক্স রিসেট হবে
  useEffect(() => {
    setSelectedSubjectName(exam.subjects[0]?.name ?? "");
    setActiveStudentIdx(0);
    setStudentSearch("");
  }, [exam.id, exam.subjects]);

  const activeSubject =
    exam.subjects.find((s) => s.name === selectedSubjectName) ??
    exam.subjects[0];

  const safeStudentIdx = Math.min(
    activeStudentIdx,
    Math.max(0, results.length - 1)
  );
  const currentStudent = results[safeStudentIdx] ?? null;

  const filteredStudentsForSubject = results.filter((r) => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      r.name.toLowerCase().includes(q) ||
      String(r.roll).includes(q) ||
      toBnDigits(r.roll).includes(q)
    );
  });

  if (results.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
        &ldquo;{exam.className}&rdquo;-এ এখনো কোনো শিক্ষার্থী নেই। আগে শিক্ষার্থী তালিকায় গিয়ে ছাত্র-ছাত্রী যুক্ত করুন।
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-20">
      {/* টপ কন্ট্রোল বার: এন্ট্রি মোড সুইচার + সংরক্ষণ বাটন */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-xl bg-secondary p-1">
          <button
            type="button"
            onClick={() => setMode("subject")}
            className={cn(
              "inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all cursor-pointer sm:flex-none",
              mode === "subject"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <BookOpen className="h-3.5 w-3.5 text-primary" />
            <span>বিষয় ভিত্তিক</span>
          </button>
          <button
            type="button"
            onClick={() => setMode("student")}
            className={cn(
              "inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all cursor-pointer sm:flex-none",
              mode === "student"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <UserRound className="h-3.5 w-3.5 text-primary" />
            <span>শিক্ষার্থী ভিত্তিক</span>
          </button>
          <button
            type="button"
            onClick={() => setMode("grid")}
            className={cn(
              "hidden items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all cursor-pointer md:inline-flex",
              mode === "grid"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <LayoutGrid className="h-3.5 w-3.5 text-primary" />
            <span>সম্পূর্ণ টেবিল</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
          {saveFeedback && (
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                saveFeedback.type === "success"
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-destructive"
              }`}
            >
              {saveFeedback.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{saveFeedback.text}</span>
            </span>
          )}
          <button
            type="button"
            onClick={onSaveAll}
            disabled={isPending}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-xs hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>সংরক্ষণ করুন</span>
          </button>
        </div>
      </div>

      {/* মোড ১: বিষয় ভিত্তিক দ্রুত এন্ট্রি (মোবাইল ও ডেস্কটপ দুই জায়গাতেই দারুণ) */}
      {mode === "subject" && activeSubject && (
        <div className="space-y-4">
          {/* বিষয় বাছাই পিলস */}
          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-muted-foreground">
                বিষয় নির্বাচন করুন (Enter চাপলেই পরের শিক্ষার্থীতে যাবে)
              </p>
              <span className="rounded-md bg-secondary px-2.5 py-1 text-xs font-semibold text-foreground">
                পূর্ণমান: {toBnDigits(activeSubject.fullMarks)} | পাস:{" "}
                {toBnDigits(activeSubject.passMarks)}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {exam.subjects.map((sub) => {
                const isSelected = sub.name === activeSubject.name;
                return (
                  <button
                    key={sub.name}
                    type="button"
                    onClick={() => setSelectedSubjectName(sub.name)}
                    className={cn(
                      "rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer",
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground shadow-xs"
                        : "border-border bg-background text-foreground hover:bg-secondary"
                    )}
                  >
                    {sub.name}
                  </button>
                );
              })}
            </div>

            {/* দ্রুত শিক্ষার্থী সার্চ */}
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="রোল বা নাম দিয়ে শিক্ষার্থী খুঁজুন..."
                className="h-10 w-full rounded-xl border border-input bg-background pr-3 pl-10 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          {/* ভার্টিক্যাল স্টুডেন্ট মার্কস লিস্ট (জিরো হরাইজন্টাল স্ক্রল) */}
          <div className="space-y-2.5">
            {filteredStudentsForSubject.map((student, idx) => {
              const entry = getMarkValue(student.studentId, activeSubject.name);
              const pct =
                activeSubject.fullMarks > 0
                  ? (entry.obtained / activeSubject.fullMarks) * 100
                  : 0;
              const isPassed =
                !entry.isAbsent && entry.obtained >= activeSubject.passMarks;
              const { letterGrade } = getGradeFromPercentage(pct, isPassed);

              return (
                <div
                  key={student.studentId}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-xs transition-colors hover:border-primary/30 sm:flex-row sm:items-center sm:px-5"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-bold text-primary">
                      {toBnDigits(student.roll)}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-foreground">
                        {student.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        পিতা: {student.fatherName}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2.5 sm:justify-end">
                    {/* নম্বর ইনপুট */}
                    <div className="flex items-center gap-2">
                      <input
                        ref={(el) => {
                          inputRefs.current[student.studentId] = el;
                        }}
                        type="number"
                        inputMode="decimal"
                        min={0}
                        max={activeSubject.fullMarks}
                        disabled={entry.isAbsent}
                        value={entry.isAbsent ? "" : entry.obtained}
                        onFocus={(e) => e.target.select()}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            const nextStudent =
                              filteredStudentsForSubject[idx + 1];
                            if (nextStudent) {
                              inputRefs.current[nextStudent.studentId]?.focus();
                            }
                          }
                        }}
                        onChange={(e) =>
                          onUpdateMark(student.studentId, activeSubject.name, {
                            obtained: Math.min(
                              activeSubject.fullMarks,
                              Math.max(0, Number(e.target.value) || 0)
                            ),
                          })
                        }
                        className="h-11 w-24 rounded-xl border-2 border-input bg-background px-3 text-center text-base font-bold text-foreground focus:border-primary focus:outline-none disabled:opacity-40"
                      />
                      <span className="text-xs font-medium text-muted-foreground">
                        / {toBnDigits(activeSubject.fullMarks)}
                      </span>
                    </div>

                    {/* অনুপস্থিত টগল বাটন */}
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateMark(student.studentId, activeSubject.name, {
                          isAbsent: !entry.isAbsent,
                          obtained: !entry.isAbsent ? 0 : entry.obtained,
                        })
                      }
                      className={cn(
                        "h-10 rounded-xl border px-3 text-xs font-semibold transition-all cursor-pointer",
                        entry.isAbsent
                          ? "border-destructive/40 bg-destructive/10 text-destructive"
                          : "border-border bg-background text-muted-foreground hover:bg-secondary"
                      )}
                    >
                      {entry.isAbsent ? "অনুপস্থিত" : "উপস্থিত"}
                    </button>

                    {/* তাৎক্ষণিক গ্রেড বা পাস ব্যাজ */}
                    <div className="w-16 text-right">
                      {exam.resultType === "GRADE" ? (
                        <span
                          className={cn(
                            "inline-flex min-w-10 items-center justify-center rounded-lg px-2 py-1 text-xs font-bold",
                            isPassed
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "bg-destructive/10 text-destructive"
                          )}
                        >
                          {letterGrade}
                        </span>
                      ) : (
                        <span
                          className={cn(
                            "inline-flex items-center justify-center rounded-lg px-2 py-1 text-[11px] font-bold",
                            isPassed
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "bg-destructive/10 text-destructive"
                          )}
                        >
                          {isPassed ? "পাস" : "ফেল"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* মোড ২: শিক্ষার্থী ভিত্তিক কার্ড এন্ট্রি */}
      {mode === "student" && currentStudent && (
        <div className="mx-auto max-w-2xl space-y-4">
          {/* শিক্ষার্থী নেভিগেশন বার */}
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-card p-3.5">
            <button
              type="button"
              disabled={safeStudentIdx <= 0}
              onClick={() => setActiveStudentIdx((i) => Math.max(0, i - 1))}
              className="inline-flex h-10 items-center gap-1 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-secondary disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="hidden sm:inline">পূর্ববর্তী</span>
            </button>

            <div className="min-w-0 flex-1">
              <select
                value={safeStudentIdx}
                onChange={(e) => setActiveStudentIdx(Number(e.target.value))}
                className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm font-bold text-foreground focus:border-primary focus:outline-none"
              >
                {results.map((r, i) => (
                  <option key={r.studentId} value={i}>
                    রোল {toBnDigits(r.roll)} — {r.name} ({toBnDigits(i + 1)}/
                    {toBnDigits(results.length)})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              disabled={safeStudentIdx >= results.length - 1}
              onClick={() =>
                setActiveStudentIdx((i) => Math.min(results.length - 1, i + 1))
              }
              className="inline-flex h-10 items-center gap-1 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-secondary disabled:opacity-40 cursor-pointer"
            >
              <span className="hidden sm:inline">পরবর্তী</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* শিক্ষার্থীর সকল বিষয়ের কার্ড */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-base font-bold text-primary">
                  {toBnDigits(currentStudent.roll)}
                </div>
                <div>
                  <h3 className="text-base font-bold text-foreground">
                    {currentStudent.name}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    পিতা: {currentStudent.fatherName} • শাখা: {currentStudent.section}
                  </p>
                </div>
              </div>
              <span
                className={cn(
                  "rounded-lg px-2.5 py-1 text-xs font-bold",
                  currentStudent.isPassed
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                    : "bg-destructive/10 text-destructive"
                )}
              >
                {currentStudent.isPassed ? "উত্তীর্ণ" : "অকৃতকার্য"}
              </span>
            </div>

            {/* বিষয়ভিত্তিক ইনপুট সারি */}
            <div className="mt-4 space-y-3">
              {exam.subjects.map((sub, sIdx) => {
                const entry = getMarkValue(currentStudent.studentId, sub.name);
                const computedSub = currentStudent.subjects[sIdx];

                return (
                  <div
                    key={sub.name}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/60 p-3"
                  >
                    <div className="min-w-32 flex-1">
                      <p className="text-sm font-bold text-foreground">
                        {sub.name}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        পূর্ণমান: {toBnDigits(sub.fullMarks)} | পাস:{" "}
                        {toBnDigits(sub.passMarks)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        max={sub.fullMarks}
                        disabled={entry.isAbsent}
                        value={entry.isAbsent ? "" : entry.obtained}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) =>
                          onUpdateMark(currentStudent.studentId, sub.name, {
                            obtained: Math.min(
                              sub.fullMarks,
                              Math.max(0, Number(e.target.value) || 0)
                            ),
                          })
                        }
                        className="h-11 w-24 rounded-xl border-2 border-input bg-card px-3 text-center text-base font-bold text-foreground focus:border-primary focus:outline-none disabled:opacity-40"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateMark(currentStudent.studentId, sub.name, {
                            isAbsent: !entry.isAbsent,
                            obtained: !entry.isAbsent ? 0 : entry.obtained,
                          })
                        }
                        className={cn(
                          "h-10 rounded-xl border px-2.5 text-xs font-semibold cursor-pointer",
                          entry.isAbsent
                            ? "border-destructive/40 bg-destructive/10 text-destructive"
                            : "border-border bg-card text-muted-foreground hover:bg-secondary"
                        )}
                      >
                        {entry.isAbsent ? "অনুপস্থিত" : "উপস্থিত"}
                      </button>
                      {exam.resultType === "GRADE" && computedSub && (
                        <span
                          className={cn(
                            "inline-flex w-10 justify-center rounded-lg py-1 text-xs font-bold",
                            computedSub.isPassed
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "bg-destructive/10 text-destructive"
                          )}
                        >
                          {computedSub.letterGrade}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* লাইভ সামারি ফুটার */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-secondary/60 p-3.5 text-xs font-semibold">
              <div className="flex flex-wrap items-center gap-4">
                <span>
                  মোট:{" "}
                  <strong className="text-foreground">
                    {toBnDigits(currentStudent.totalObtained)} /{" "}
                    {toBnDigits(currentStudent.totalFullMarks)}
                  </strong>
                </span>
                <span>
                  শতকরা:{" "}
                  <strong className="text-foreground">
                    {toBnDigits(currentStudent.percentage)}%
                  </strong>
                </span>
                {exam.resultType === "GRADE" && (
                  <span>
                    GPA:{" "}
                    <strong className="text-primary">
                      {toBnDigits(currentStudent.gpa.toFixed(2))} (
                      {currentStudent.letterGrade})
                    </strong>
                  </span>
                )}
              </div>

              {safeStudentIdx < results.length - 1 && (
                <button
                  type="button"
                  onClick={() => setActiveStudentIdx((i) => i + 1)}
                  className="inline-flex h-9 items-center gap-1 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:opacity-90 cursor-pointer"
                >
                  <span>পরবর্তী শিক্ষার্থী</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* মোড ৩: ডেস্কটপ সম্পূর্ণ গ্রিড */}
      {mode === "grid" && (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/60 text-xs font-semibold text-muted-foreground">
                  <th className="px-3 py-3 text-center">রোল</th>
                  <th className="min-w-40 px-3 py-3">শিক্ষার্থীর নাম</th>
                  {exam.subjects.map((sub) => (
                    <th key={sub.name} className="min-w-28 px-2 py-3 text-center">
                      <div className="text-foreground">{sub.name}</div>
                      <div className="text-[10px] font-normal">
                        পূর্ণ: {toBnDigits(sub.fullMarks)} | পাস:{" "}
                        {toBnDigits(sub.passMarks)}
                      </div>
                    </th>
                  ))}
                  <th className="px-3 py-3 text-center">মোট</th>
                  {exam.resultType === "GRADE" && (
                    <th className="px-3 py-3 text-center">GPA / গ্রেড</th>
                  )}
                  <th className="px-3 py-3 text-center">অবস্থা</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {results.map((row) => (
                  <tr key={row.studentId} className="hover:bg-secondary/30">
                    <td className="px-3 py-2.5 text-center font-semibold">
                      {toBnDigits(row.roll)}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-foreground">
                      {row.name}
                    </td>
                    {exam.subjects.map((sub) => {
                      const entry = getMarkValue(row.studentId, sub.name);
                      return (
                        <td key={sub.name} className="px-2 py-2">
                          <div className="flex flex-col items-center gap-1">
                            <input
                              type="number"
                              min={0}
                              max={sub.fullMarks}
                              disabled={entry.isAbsent}
                              value={entry.isAbsent ? "" : entry.obtained}
                              onFocus={(e) => e.target.select()}
                              onChange={(e) =>
                                onUpdateMark(row.studentId, sub.name, {
                                  obtained: Math.min(
                                    sub.fullMarks,
                                    Math.max(0, Number(e.target.value) || 0)
                                  ),
                                })
                              }
                              className="h-9 w-20 rounded-lg border border-input bg-background px-2 text-center text-sm font-semibold text-foreground focus:border-primary focus:outline-none disabled:opacity-40"
                            />
                            <label className="inline-flex items-center gap-1 text-[10px] text-muted-foreground cursor-pointer">
                              <input
                                type="checkbox"
                                checked={entry.isAbsent}
                                onChange={(e) =>
                                  onUpdateMark(row.studentId, sub.name, {
                                    isAbsent: e.target.checked,
                                    obtained: e.target.checked
                                      ? 0
                                      : entry.obtained,
                                  })
                                }
                                className="h-3 w-3 rounded accent-primary"
                              />
                              <span>অনুপস্থিত</span>
                            </label>
                          </div>
                        </td>
                      );
                    })}
                    <td className="px-3 py-2.5 text-center font-bold text-foreground">
                      {toBnDigits(row.totalObtained)}
                      <div className="text-[10px] font-normal text-muted-foreground">
                        {toBnDigits(row.percentage)}%
                      </div>
                    </td>
                    {exam.resultType === "GRADE" && (
                      <td className="px-3 py-2.5 text-center font-bold">
                        <span>{toBnDigits(row.gpa.toFixed(2))}</span>
                        <span className="ml-1 text-xs text-primary">
                          ({row.letterGrade})
                        </span>
                      </td>
                    )}
                    <td className="px-3 py-2.5 text-center">
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold ${
                          row.isPassed
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-destructive/10 text-destructive"
                        }`}
                      >
                        {row.isPassed ? "উত্তীর্ণ" : "অকৃতকার্য"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* স্টিকি বটম সেভ বার (অসংরক্ষিত পরিবর্তন থাকলেই দেখাবে) */}
      {hasUnsavedChanges && (
        <div className="no-print fixed right-4 bottom-4 left-4 z-40 mx-auto flex max-w-2xl items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-card/95 px-4 py-3 shadow-lg backdrop-blur-md lg:left-72">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground sm:text-sm">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            <span>নম্বরে পরিবর্তন হয়েছে — সংরক্ষণ করতে ভুলবেন না</span>
          </div>
          <button
            type="button"
            onClick={onSaveAll}
            disabled={isPending}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-xs hover:opacity-90 disabled:opacity-60 cursor-pointer sm:text-sm"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>সংরক্ষণ করুন</span>
          </button>
        </div>
      )}
    </div>
  );
}
