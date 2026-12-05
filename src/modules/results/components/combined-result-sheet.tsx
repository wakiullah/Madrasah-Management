"use client";

import { useState } from "react";
import { Printer, Trophy, CheckCircle2, XCircle, Users, Type, Download } from "lucide-react";
import { toBnDigits } from "@/lib/utils";
import type { InstitutionSummary } from "@/modules/institution/institution.service";
import type { ExamItem } from "../result.service";
import {
  formatMeritPositionBn,
  type ComputedStudentResult,
} from "../grading";

interface CombinedResultSheetProps {
  institution: InstitutionSummary;
  exam: ExamItem;
  results: ComputedStudentResult[];
  onSelectStudent?: (studentId: string) => void;
}

export function CombinedResultSheet({
  institution,
  exam,
  results,
  onSelectStudent,
}: CombinedResultSheetProps) {
  const [fontMode, setFontMode] = useState<"sans" | "serif">("serif");
  const isGradeBased = exam.resultType === "GRADE";
  const totalStudents = results.length;
  const passedCount = results.filter((r) => r.isPassed).length;
  const failedCount = totalStudents - passedCount;
  const passRate =
    totalStudents > 0 ? ((passedCount / totalStudents) * 100).toFixed(1) : "0";
  const highestMarks = results.reduce(
    (max, r) => Math.max(max, r.totalObtained),
    0
  );

  function handlePrint() {
    const prevTitle = document.title;
    const safeClass = exam.className.replace(/[\\/:*?"<>|]/g, "-");
    const safeExam = exam.name.replace(/[\\/:*?"<>|]/g, "-");
    document.title = `${safeClass} - ${safeExam} - সম্মিলিত ফলাফল`;
    window.addEventListener(
      "afterprint",
      () => {
        document.title = prevTitle;
      },
      { once: true }
    );
    window.print();
  }

  function handleExportCsv() {
    const escapeCell = (val: string | number) => {
      const str = String(val ?? "");
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headers = [
      "রোল",
      "শিক্ষার্থীর নাম",
      "পিতার নাম",
      ...exam.subjects.map((s) => `${s.name} (${s.fullMarks})`),
      "মোট প্রাপ্ত",
      "শতকরা (%)",
      ...(isGradeBased ? ["GPA", "গ্রেড"] : []),
      "ফলাফল",
      "মেধাক্রম",
    ];

    const rows = results.map((row) => [
      row.roll,
      row.name,
      row.fatherName || "",
      ...row.subjects.map((s) => (s.isAbsent ? "অনুপস্থিত" : s.obtained)),
      row.totalObtained,
      row.percentage,
      ...(isGradeBased ? [row.gpa.toFixed(2), row.letterGrade] : []),
      row.isPassed ? "উত্তীর্ণ" : "অকৃতকার্য",
      formatMeritPositionBn(row.meritPosition),
    ]);

    const csvContent =
      "\uFEFF" +
      [headers, ...rows].map((r) => r.map(escapeCell).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${exam.className} - ${exam.name}.csv`.replace(
      /[\\/:*?"<>|]/g,
      "-"
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <style>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 8mm;
          }
          html, body, .bg-background {
            width: 100% !important;
            min-height: auto !important;
            background: #ffffff !important;
          }
        }
      `}</style>
      {/* পরিসংখ্যান কার্ড (প্রিন্টে দেখাবে না) */}
      <div className="no-print grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>মোট পরীক্ষার্থী</span>
            <Users className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {toBnDigits(totalStudents)} জন
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>উত্তীর্ণ ({toBnDigits(passRate)}%)</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {toBnDigits(passedCount)} জন
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>অকৃতকার্য</span>
            <XCircle className="h-4 w-4 text-destructive" />
          </div>
          <p className="mt-2 text-2xl font-bold text-destructive">
            {toBnDigits(failedCount)} জন
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>সর্বোচ্চ প্রাপ্ত নম্বর</span>
            <Trophy className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {toBnDigits(highestMarks)}
          </p>
        </div>
      </div>

      {/* অ্যাকশন বার */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          যেকোনো শিক্ষার্থীর নামের ওপর ক্লিক করলে তার আলাদা মার্কশিট দেখতে পারবেন।
        </p>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-card p-1">
            <Type className="ml-1.5 h-3.5 w-3.5 text-muted-foreground" />
            <button
              type="button"
              onClick={() => setFontMode("serif")}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                fontMode === "serif"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary"
              }`}
            >
              Noto Serif Bengali
            </button>
            <button
              type="button"
              onClick={() => setFontMode("sans")}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                fontMode === "sans"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary"
              }`}
            >
              হিন্দ শিলিগুড়ি
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={results.length === 0}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-semibold text-foreground hover:bg-secondary disabled:opacity-50 cursor-pointer"
          >
            <Download className="h-4 w-4 text-primary" />
            <span>Excel / CSV ডাউনলোড</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-xs hover:opacity-90 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>সম্মিলিত ফলাফল শিট প্রিন্ট করুন</span>
          </button>
        </div>
      </div>

      {/* প্রিন্ট-রেডি ট্যাবুলেশন শিট */}
      <div
        className={`rounded-2xl border border-border bg-card p-3.5 shadow-xs sm:p-5 print:rounded-none print:border-none print:bg-white print:p-0 print:shadow-none ${
          fontMode === "serif" ? "font-bn-formal" : "font-sans"
        }`}
      >
        {/* প্রাতিষ্ঠানিক হেডার */}
        <div className="flex items-center justify-between gap-3 border-b-2 border-primary/70 pb-3 print:border-slate-800 print:pb-2">
          {institution.logoUrl && (
            <div className="shrink-0">
              <img
                src={institution.logoUrl}
                alt={institution.nameBn}
                className="h-16 w-16 object-contain sm:h-20 sm:w-20 print:h-16 print:w-16"
              />
            </div>
          )}
          <div className="min-w-0 flex-1 text-center">
            {institution.padTopText && (
              <p className="text-xs font-medium text-muted-foreground print:text-slate-700">
                {institution.padTopText}
              </p>
            )}
            <h2 className="mt-0.5 text-xl font-bold text-foreground print:text-black">
              {institution.nameBn}
            </h2>
            <p className="text-xs text-muted-foreground print:text-slate-700">
              {institution.address}
            </p>
            <div className="mt-1.5 inline-flex flex-wrap items-center justify-center gap-2 rounded-lg bg-secondary/70 px-3 py-1 text-xs font-bold text-foreground print:mt-1 print:bg-transparent print:text-black">
              <span>
                সম্মিলিত ফলাফল শিট ({isGradeBased ? "গ্রেড ভিত্তিক" : "গ্রেড ছাড়া"})
              </span>
              <span>•</span>
              <span>{exam.name}</span>
              <span>•</span>
              <span>শ্রেণি: {exam.className}</span>
              <span>•</span>
              <span>শিক্ষাবর্ষ: {institution.activeSession}</span>
            </div>
          </div>
          {institution.logoUrl && (
            <div
              className="hidden w-16 shrink-0 sm:block sm:w-20 print:block print:w-16"
              aria-hidden="true"
            />
          )}
        </div>

        {/* টেবিল */}
        <div className="mt-4 overflow-x-auto print:overflow-visible">
          <table
            className={`w-full border-collapse text-left text-xs sm:text-sm print:w-full ${
              exam.subjects.length > 7
                ? "print:text-[10px] print:leading-tight"
                : "print:text-[11px] print:leading-tight"
            }`}
          >
            <thead className="print:table-header-group">
              <tr className="border-b border-border bg-secondary/60 text-xs font-bold text-foreground print:border-slate-400 print:bg-slate-100 print:text-[inherit] print:text-black">
                <th className="border border-border px-2.5 py-2.5 text-center print:border-slate-400 print:px-1 print:py-1.5">
                  রোল
                </th>
                <th className="border border-border px-3 py-2.5 print:border-slate-400 print:px-1.5 print:py-1.5">
                  শিক্ষার্থীর নাম
                </th>
                {exam.subjects.map((sub) => (
                  <th
                    key={sub.name}
                    className="border border-border px-2 py-2.5 text-center print:border-slate-400 print:px-1 print:py-1.5"
                  >
                    <div className="print:break-words">{sub.name}</div>
                    <div className="text-[10px] font-normal text-muted-foreground print:text-[8px] print:text-slate-600">
                      ({toBnDigits(sub.fullMarks)})
                      {sub.groupName ? ` • ${sub.groupName}` : ""}
                      {sub.isOptional ? " • ৪র্থ" : ""}
                    </div>
                  </th>
                ))}
                <th className="border border-border px-2.5 py-2.5 text-center print:border-slate-400 print:px-1 print:py-1.5">
                  মোট
                </th>
                <th className="border border-border px-2.5 py-2.5 text-center print:border-slate-400 print:px-1 print:py-1.5">
                  শতকরা
                </th>
                {isGradeBased && (
                  <>
                    <th className="border border-border px-2.5 py-2.5 text-center print:border-slate-400 print:px-1 print:py-1.5">
                      GPA
                    </th>
                    <th className="border border-border px-2.5 py-2.5 text-center print:border-slate-400 print:px-1 print:py-1.5">
                      গ্রেড
                    </th>
                  </>
                )}
                <th className="border border-border px-2.5 py-2.5 text-center print:border-slate-400 print:px-1 print:py-1.5">
                  ফলাফল
                </th>
                <th className="border border-border px-2.5 py-2.5 text-center print:border-slate-400 print:px-1 print:py-1.5">
                  মেধাক্রম
                </th>
              </tr>
            </thead>
            <tbody>
              {results.length === 0 ? (
                <tr>
                  <td
                    colSpan={exam.subjects.length + (isGradeBased ? 8 : 6)}
                    className="border border-border px-4 py-10 text-center text-sm text-muted-foreground"
                  >
                    এই শ্রেণিতে কোনো শিক্ষার্থী নেই। আগে শিক্ষার্থী তালিকায় গিয়ে ছাত্র-ছাত্রী যুক্ত করুন।
                  </td>
                </tr>
              ) : (
                results.map((row) => (
                  <tr
                    key={row.studentId}
                    className="hover:bg-secondary/30 print:break-inside-avoid print:hover:bg-transparent"
                  >
                    <td className="border border-border px-2.5 py-2 text-center font-semibold print:border-slate-400 print:px-1 print:py-1">
                      {toBnDigits(row.roll)}
                    </td>
                    <td className="border border-border px-3 py-2 font-semibold print:border-slate-400 print:px-1.5 print:py-1">
                      {onSelectStudent ? (
                        <button
                          type="button"
                          onClick={() => onSelectStudent(row.studentId)}
                          className="text-left text-foreground hover:text-primary hover:underline cursor-pointer print:text-black print:no-underline"
                        >
                          {row.name}
                        </button>
                      ) : (
                        row.name
                      )}
                    </td>
                    {row.subjects.map((sub) => {
                      const effectivePassed = sub.groupIsPassed ?? sub.isPassed;
                      const effectiveGrade = sub.groupLetterGrade ?? sub.letterGrade;
                      return (
                      <td
                        key={sub.subjectName}
                        className={`border border-border px-2 py-2 text-center print:border-slate-400 print:px-1 print:py-1 ${
                          !effectivePassed
                            ? "bg-destructive/5 font-bold text-destructive print:text-red-700"
                            : ""
                        }`}
                      >
                        {sub.isAbsent ? (
                          <span className="text-[11px] print:text-[8px]">অনু</span>
                        ) : (
                          <div>
                            <span>{toBnDigits(sub.obtained)}</span>
                            {isGradeBased && (
                              <span className="ml-1 text-[10px] text-muted-foreground print:ml-0.5 print:text-[8px] print:text-slate-600">
                                ({effectiveGrade})
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      );
                    })}
                    <td className="border border-border px-2.5 py-2 text-center font-bold print:border-slate-400 print:px-1 print:py-1">
                      {toBnDigits(row.totalObtained)}
                    </td>
                    <td className="border border-border px-2.5 py-2 text-center print:border-slate-400 print:px-1 print:py-1">
                      {toBnDigits(row.percentage)}%
                    </td>
                    {isGradeBased && (
                      <>
                        <td className="border border-border px-2.5 py-2 text-center font-bold print:border-slate-400 print:px-1 print:py-1">
                          {toBnDigits(row.gpa.toFixed(2))}
                        </td>
                        <td className="border border-border px-2.5 py-2 text-center font-bold print:border-slate-400 print:px-1 print:py-1">
                          {row.letterGrade}
                        </td>
                      </>
                    )}
                    <td className="border border-border px-2.5 py-2 text-center print:border-slate-400 print:px-1 print:py-1">
                      <span
                        className={`inline-block rounded px-2 py-0.5 text-[11px] font-bold print:px-0.5 print:py-0 print:text-[8px] ${
                          row.isPassed
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 print:bg-transparent print:text-black"
                            : "bg-destructive/10 text-destructive print:bg-transparent print:text-red-700"
                        }`}
                      >
                        {row.isPassed ? "উত্তীর্ণ" : "অকৃতকার্য"}
                      </span>
                    </td>
                    <td className="border border-border px-2.5 py-2 text-center font-bold text-primary print:border-slate-400 print:px-1 print:py-1 print:text-black">
                      {formatMeritPositionBn(row.meritPosition)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* স্বাক্ষর অংশ (প্রিন্টে সুন্দরভাবে দেখাবে) */}
        <div className="mt-8 flex flex-wrap items-end justify-between gap-4 px-1 text-xs text-muted-foreground sm:mt-12 sm:px-4 print:mt-8 print:flex-nowrap print:break-inside-avoid print:px-4 print:text-[10px] print:text-black">
          <div className="border-t border-border pt-1.5 text-center print:border-slate-700">
            <p className="font-semibold">শ্রেণি শিক্ষকের স্বাক্ষর</p>
          </div>
          <div className="border-t border-border pt-1.5 text-center print:border-slate-700">
            <p className="font-semibold">পরীক্ষা নিয়ন্ত্রকের স্বাক্ষর</p>
          </div>
          <div className="text-center">
            {institution.headSignatureUrl && (
              <img
                src={institution.headSignatureUrl}
                alt="Signature"
                className="mx-auto mb-1 h-8 max-w-[110px] object-contain"
              />
            )}
            <div className="border-t border-border pt-1.5 print:border-slate-700">
              <p className="font-semibold">
                {institution.headName || institution.headTitle}
              </p>
              <p className="text-[11px]">{institution.headTitle}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
