"use client";

import { useState } from "react";
import { Printer, Layers, Type } from "lucide-react";
import { toBnDigits } from "@/lib/utils";
import type { InstitutionSummary } from "@/modules/institution/institution.service";
import type { ExamItem } from "../result.service";
import {
  BD_GRADING_SCALE,
  formatMeritPositionBn,
  type ComputedStudentResult,
} from "../grading";

interface IndividualMarksheetProps {
  institution: InstitutionSummary;
  exam: ExamItem;
  results: ComputedStudentResult[];
  selectedStudentId: string;
  onSelectStudent: (studentId: string) => void;
}

export function SingleMarksheetCard({
  institution,
  exam,
  student,
  fontMode = "serif",
}: {
  institution: InstitutionSummary;
  exam: ExamItem;
  student: ComputedStudentResult;
  fontMode?: "sans" | "serif";
}) {
  const isGradeBased = exam.resultType === "GRADE";
  const isDenseSubjects = student.subjects.length > 8;

  return (
    <div
      className={`rounded-2xl border-2 border-primary/30 bg-white p-4 text-slate-900 shadow-sm sm:p-6 print:box-border print:flex print:h-[296mm] print:max-h-[296mm] print:flex-col print:justify-between print:overflow-hidden print:break-inside-avoid print:break-after-page print:last:break-after-auto print:rounded-none print:border-2 print:border-slate-800 print:p-6 print:shadow-none ${
        fontMode === "serif" ? "font-bn-formal" : "font-sans"
      }`}
    >
      <div>
        {/* প্রাতিষ্ঠানিক হেডার */}
        <div className="flex items-center justify-between gap-3 border-b-2 border-teal-700 pb-3 print:border-slate-800 print:pb-2">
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
              <p className="text-xs font-medium text-teal-800">
                {institution.padTopText}
              </p>
            )}
            {institution.nameAr && (
              <p dir="rtl" className="mt-0.5 text-base font-bold text-slate-800 print:text-sm">
                {institution.nameAr}
              </p>
            )}
            <h2 className="mt-0.5 text-2xl font-bold text-teal-900 print:text-xl print:text-black">
              {institution.nameBn}
            </h2>
            <p className="text-xs text-slate-600">{institution.address}</p>
            <div className="mt-2 inline-block rounded-full border border-teal-700 px-5 py-1 text-sm font-bold text-teal-900 print:mt-1 print:border-slate-800 print:px-4 print:py-0.5 print:text-xs print:text-black">
              {isGradeBased ? "একাডেমিক ট্রান্সক্রিপ্ট / নম্বরপত্র" : "ফলাফল ও নম্বরপত্র"}
            </div>
            <p className="mt-1.5 text-xs font-semibold text-slate-700 print:mt-1 print:text-[11px]">
              {exam.name} {exam.examDate ? `(${exam.examDate})` : ""} — শিক্ষাবর্ষ:{" "}
              {institution.activeSession}
            </p>
          </div>
          {institution.logoUrl && (
            <div
              className="hidden w-16 shrink-0 sm:block sm:w-20 print:block print:w-16"
              aria-hidden="true"
            />
          )}
        </div>

        {/* শিক্ষার্থীর তথ্য ও গ্রেডিং স্কেল */}
        <div className="mt-5 grid gap-4 sm:grid-cols-12 print:mt-3 print:grid-cols-12 print:gap-3">
          <div
            className={`space-y-1.5 rounded-xl border border-slate-300 p-4 text-xs sm:text-sm print:space-y-1 print:p-2.5 print:text-[11px] ${
              isGradeBased ? "sm:col-span-7 print:col-span-7" : "sm:col-span-12 print:col-span-12"
            }`}
          >
          <div className="grid grid-cols-3 gap-2">
            <span className="font-medium text-slate-600">শিক্ষার্থীর নাম</span>
            <span className="col-span-2 font-bold text-slate-900">
              : {student.name}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <span className="font-medium text-slate-600">পিতার নাম</span>
            <span className="col-span-2 font-semibold text-slate-800">
              : {student.fatherName}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <span className="font-medium text-slate-600">শ্রেণি ও শাখা</span>
            <span className="col-span-2 font-semibold text-slate-800">
              : {exam.className} (শাখা: {student.section})
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <span className="font-medium text-slate-600">রোল নম্বর</span>
            <span className="col-span-2 font-bold text-slate-900">
              : {toBnDigits(student.roll)}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <span className="font-medium text-slate-600">শ্রেণিতে মেধাক্রম</span>
            <span className="col-span-2 font-bold text-teal-800">
              : {formatMeritPositionBn(student.meritPosition)}
            </span>
          </div>
        </div>

        {isGradeBased && (
          <div className="overflow-hidden rounded-xl border border-slate-300 text-[11px] sm:col-span-5 print:col-span-5 print:text-[10px]">
            <table className="w-full border-collapse text-center">
              <thead>
                <tr className="bg-slate-100 font-bold text-slate-800">
                  <th className="border-b border-slate-300 px-2 py-1">নম্বর (%)</th>
                  <th className="border-b border-l border-slate-300 px-2 py-1">গ্রেড</th>
                  <th className="border-b border-l border-slate-300 px-2 py-1">পয়েন্ট</th>
                </tr>
              </thead>
              <tbody>
                {BD_GRADING_SCALE.map((row) => (
                  <tr key={row.grade} className="border-b border-slate-200 last:border-b-0">
                    <td className="px-2 py-0.5">
                      {toBnDigits(row.min)}–{toBnDigits(row.max)}
                    </td>
                    <td className="border-l border-slate-200 px-2 py-0.5 font-semibold">
                      {row.grade}
                    </td>
                    <td className="border-l border-slate-200 px-2 py-0.5">
                      {toBnDigits(row.point.toFixed(2))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* বিষয়ভিত্তিক নম্বর টেবিল */}
      <div className="mt-5 overflow-x-auto print:mt-3 print:overflow-visible">
        <table
          className={`w-full border-collapse text-left text-xs sm:text-sm ${
            isDenseSubjects
              ? "print:text-[10.5px] print:leading-tight"
              : "print:text-xs"
          }`}
        >
          <thead>
            <tr className="bg-slate-100 font-bold text-slate-900">
              <th className={`border border-slate-400 px-3 py-2 text-center ${isDenseSubjects ? "print:px-2 print:py-1" : "print:px-2.5 print:py-1.5"}`}>ক্রম</th>
              <th className={`border border-slate-400 px-3 py-2 ${isDenseSubjects ? "print:px-2 print:py-1" : "print:px-2.5 print:py-1.5"}`}>বিষয়ের নাম</th>
              <th className={`border border-slate-400 px-3 py-2 text-center ${isDenseSubjects ? "print:px-2 print:py-1" : "print:px-2.5 print:py-1.5"}`}>পূর্ণমান</th>
              <th className={`border border-slate-400 px-3 py-2 text-center ${isDenseSubjects ? "print:px-2 print:py-1" : "print:px-2.5 print:py-1.5"}`}>পাস নম্বর</th>
              <th className={`border border-slate-400 px-3 py-2 text-center ${isDenseSubjects ? "print:px-2 print:py-1" : "print:px-2.5 print:py-1.5"}`}>প্রাপ্ত নম্বর</th>
              {isGradeBased ? (
                <>
                  <th className={`border border-slate-400 px-3 py-2 text-center ${isDenseSubjects ? "print:px-2 print:py-1" : "print:px-2.5 print:py-1.5"}`}>লেটার গ্রেড</th>
                  <th className={`border border-slate-400 px-3 py-2 text-center ${isDenseSubjects ? "print:px-2 print:py-1" : "print:px-2.5 print:py-1.5"}`}>গ্রেড পয়েন্ট</th>
                </>
              ) : (
                <th className={`border border-slate-400 px-3 py-2 text-center ${isDenseSubjects ? "print:px-2 print:py-1" : "print:px-2.5 print:py-1.5"}`}>অবস্থা</th>
              )}
            </tr>
          </thead>
          <tbody>
            {student.subjects.map((sub, idx) => {
              const hasGroup = Boolean(sub.groupName);
              const isSameAsPrev =
                hasGroup &&
                idx > 0 &&
                student.subjects[idx - 1]?.groupName === sub.groupName;

              let groupRowSpan = 1;
              if (hasGroup && !isSameAsPrev) {
                for (let j = idx + 1; j < student.subjects.length; j++) {
                  if (student.subjects[j]?.groupName === sub.groupName) {
                    groupRowSpan++;
                  } else {
                    break;
                  }
                }
              }

              const effectivePassed = sub.groupIsPassed ?? sub.isPassed;
              const effectiveGrade = sub.groupLetterGrade ?? sub.letterGrade;
              const effectiveGp = sub.groupGradePoint ?? sub.gradePoint;

              return (
              <tr key={sub.subjectName}>
                <td className={`border border-slate-400 px-3 py-2 text-center ${isDenseSubjects ? "print:px-2 print:py-1" : "print:px-2.5 print:py-1.5"}`}>
                  {toBnDigits(idx + 1)}
                </td>
                <td className={`border border-slate-400 px-3 py-2 font-medium ${isDenseSubjects ? "print:px-2 print:py-1" : "print:px-2.5 print:py-1.5"}`}>
                  <span>{sub.subjectName}</span>
                  {sub.isOptional && (
                    <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 print:border print:border-slate-400 print:bg-transparent print:text-slate-700">
                      ৪র্থ বিষয়
                    </span>
                  )}
                </td>
                <td className={`border border-slate-400 px-3 py-2 text-center ${isDenseSubjects ? "print:px-2 print:py-1" : "print:px-2.5 print:py-1.5"}`}>
                  {toBnDigits(sub.fullMarks)}
                </td>
                <td className={`border border-slate-400 px-3 py-2 text-center ${isDenseSubjects ? "print:px-2 print:py-1" : "print:px-2.5 print:py-1.5"}`}>
                  {toBnDigits(sub.passMarks)}
                </td>
                <td
                  className={`border border-slate-400 px-3 py-2 text-center font-bold ${isDenseSubjects ? "print:px-2 print:py-1" : "print:px-2.5 print:py-1.5"} ${
                    !effectivePassed ? "text-red-700" : "text-slate-900"
                  }`}
                >
                  {sub.isAbsent ? "অনুপস্থিত" : toBnDigits(sub.obtained)}
                </td>
                {!isSameAsPrev && (
                  isGradeBased ? (
                    <>
                      <td
                        rowSpan={groupRowSpan}
                        className={`border border-slate-400 px-3 py-2 text-center font-bold ${isDenseSubjects ? "print:px-2 print:py-1" : "print:px-2.5 print:py-1.5"} ${
                          !effectivePassed ? "text-red-700" : ""
                        }`}
                      >
                        {effectiveGrade}
                      </td>
                      <td
                        rowSpan={groupRowSpan}
                        className={`border border-slate-400 px-3 py-2 text-center ${isDenseSubjects ? "print:px-2 print:py-1" : "print:px-2.5 print:py-1.5"}`}
                      >
                        {toBnDigits(effectiveGp.toFixed(2))}
                      </td>
                    </>
                  ) : (
                    <td
                      rowSpan={groupRowSpan}
                      className={`border border-slate-400 px-3 py-2 text-center font-semibold ${isDenseSubjects ? "print:px-2 print:py-1" : "print:px-2.5 print:py-1.5"} ${
                        effectivePassed ? "text-emerald-700" : "text-red-700"
                      }`}
                    >
                      {effectivePassed ? "উত্তীর্ণ" : "অকৃতকার্য"}
                    </td>
                  )
                )}
              </tr>
              );
            })}

            {/* সর্বমোট সারি */}
            <tr className="bg-slate-50 font-bold">
              <td
                colSpan={2}
                className={`border border-slate-400 px-3 py-2.5 text-right ${isDenseSubjects ? "print:px-2 print:py-1" : "print:px-2.5 print:py-1.5"}`}
              >
                সর্বমোট
              </td>
              <td className={`border border-slate-400 px-3 py-2.5 text-center ${isDenseSubjects ? "print:px-2 print:py-1" : "print:px-2.5 print:py-1.5"}`}>
                {toBnDigits(student.totalFullMarks)}
              </td>
              <td className={`border border-slate-400 px-3 py-2.5 text-center ${isDenseSubjects ? "print:px-2 print:py-1" : "print:px-2.5 print:py-1.5"}`}>—</td>
              <td className={`border border-slate-400 px-3 py-2.5 text-center text-teal-900 ${isDenseSubjects ? "print:px-2 print:py-1" : "print:px-2.5 print:py-1.5"}`}>
                {toBnDigits(student.totalObtained)} ({toBnDigits(student.percentage)}%)
              </td>
              {isGradeBased ? (
                <>
                  <td className={`border border-slate-400 px-3 py-2.5 text-center ${isDenseSubjects ? "print:px-2 print:py-1" : "print:px-2.5 print:py-1.5"}`}>
                    {student.letterGrade}
                  </td>
                  <td className={`border border-slate-400 px-3 py-2.5 text-center ${isDenseSubjects ? "print:px-2 print:py-1" : "print:px-2.5 print:py-1.5"}`}>
                    GPA: {toBnDigits(student.gpa.toFixed(2))}
                  </td>
                </>
              ) : (
                <td
                  className={`border border-slate-400 px-3 py-2.5 text-center ${isDenseSubjects ? "print:px-2 print:py-1" : "print:px-2.5 print:py-1.5"} ${
                    student.isPassed ? "text-emerald-700" : "text-red-700"
                  }`}
                >
                  {student.isPassed ? "উত্তীর্ণ" : "অকৃতকার্য"}
                </td>
              )}
            </tr>
          </tbody>
        </table>
      </div>

      {/* ফলাফল সারসংক্ষেপ */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-800 print:mt-2.5 print:py-2">
        <span>
          চূড়ান্ত ফলাফল:{" "}
          <strong
            className={student.isPassed ? "text-emerald-700" : "text-red-700"}
          >
            {student.isPassed ? "উত্তীর্ণ" : "অকৃতকার্য"}
          </strong>
        </span>
        {isGradeBased && (
          <span>
            অর্জিত GPA:{" "}
            <strong>
              {toBnDigits(student.gpa.toFixed(2))} ({student.letterGrade})
            </strong>
            {student.optionalBonusGpa > 0 && (
              <span className="ml-1.5 text-[11px] font-normal text-slate-600">
                (৪র্থ বিষয় বোনাস: +{toBnDigits(student.optionalBonusGpa.toFixed(2))})
              </span>
            )}
          </span>
        )}
        <span>
          মেধাক্রম: <strong>{formatMeritPositionBn(student.meritPosition)}</strong>
        </span>
      </div>

      </div>

      {/* স্বাক্ষর */}
      <div className="mt-8 flex flex-wrap items-end justify-between gap-4 px-1 text-xs text-slate-700 sm:mt-14 sm:px-4 print:mt-6 print:flex-nowrap print:px-4">
        <div className="border-t border-slate-500 pt-1 text-center">
          <p className="font-semibold">অভিভাবকের স্বাক্ষর</p>
        </div>
        <div className="border-t border-slate-500 pt-1 text-center">
          <p className="font-semibold">শ্রেণি শিক্ষকের স্বাক্ষর</p>
        </div>
        <div className="text-center">
          {institution.headSignatureUrl && (
            <img
              src={institution.headSignatureUrl}
              alt="Signature"
              className="mx-auto mb-1 h-9 max-w-[120px] object-contain"
            />
          )}
          <div className="border-t border-slate-500 pt-1">
            <p className="font-semibold">
              {institution.headName || institution.headTitle}
            </p>
            <p className="text-[11px]">{institution.headTitle}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function IndividualMarksheet({
  institution,
  exam,
  results,
  selectedStudentId,
  onSelectStudent,
}: IndividualMarksheetProps) {
  const [printAllMode, setPrintAllMode] = useState(false);
  const [fontMode, setFontMode] = useState<"sans" | "serif">("serif");

  const activeStudent =
    results.find((r) => r.studentId === selectedStudentId) ?? results[0];

  function printWithTitle(title: string, onDone?: () => void) {
    const prevTitle = document.title;
    document.title = title.replace(/[\\/:*?"<>|]/g, "-");
    window.addEventListener(
      "afterprint",
      () => {
        document.title = prevTitle;
        onDone?.();
      },
      { once: true }
    );
    window.print();
  }

  function handlePrintSingle() {
    setPrintAllMode(false);
    const title = activeStudent
      ? `${activeStudent.name} (রোল ${activeStudent.roll}) - ${exam.className} - ${exam.name}`
      : `${exam.className} - ${exam.name} - মার্কশিট`;
    setTimeout(() => printWithTitle(title), 50);
  }

  function handlePrintAll() {
    setPrintAllMode(true);
    const title = `${exam.className} - ${exam.name} - সকল মার্কশিট`;
    setTimeout(() => {
      printWithTitle(title, () => setPrintAllMode(false));
    }, 100);
  }

  if (results.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
        এই শ্রেণিতে কোনো শিক্ষার্থী পাওয়া যায়নি।
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* শিক্ষার্থী সিলেক্টর ও প্রিন্ট কন্ট্রোল */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-semibold text-muted-foreground">
            শিক্ষার্থী নির্বাচন করুন:
          </label>
          <select
            value={activeStudent?.studentId ?? ""}
            onChange={(e) => onSelectStudent(e.target.value)}
            className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-medium text-foreground focus:border-primary focus:outline-none sm:w-auto sm:min-w-60"
          >
            {results.map((r) => (
              <option key={r.studentId} value={r.studentId}>
                রোল {toBnDigits(r.roll)} — {r.name} (
                {exam.resultType === "GRADE"
                  ? `GPA ${toBnDigits(r.gpa.toFixed(2))}`
                  : `${toBnDigits(r.totalObtained)} নম্বর`}
                )
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-background p-1">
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
            onClick={handlePrintSingle}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-xs hover:opacity-90 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>এই মার্কশিট প্রিন্ট</span>
          </button>
          <button
            type="button"
            onClick={handlePrintAll}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-secondary cursor-pointer"
          >
            <Layers className="h-4 w-4 text-primary" />
            <span>সব মার্কশিট একসাথে প্রিন্ট ({toBnDigits(results.length)}টি)</span>
          </button>
        </div>
      </div>

      {/* মার্কশিট প্রিভিউ / প্রিন্ট এরিয়া */}
      {printAllMode ? (
        <div className="space-y-8 print:space-y-0">
          {results.map((student) => (
            <SingleMarksheetCard
              key={student.studentId}
              institution={institution}
              exam={exam}
              student={student}
              fontMode={fontMode}
            />
          ))}
        </div>
      ) : (
        activeStudent && (
          <SingleMarksheetCard
            institution={institution}
            exam={exam}
            student={activeStudent}
            fontMode={fontMode}
          />
        )
      )}
    </div>
  );
}
