"use client";

import { useState } from "react";
import { Printer, Layers } from "lucide-react";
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

function SingleMarksheetCard({
  institution,
  exam,
  student,
}: {
  institution: InstitutionSummary;
  exam: ExamItem;
  student: ComputedStudentResult;
}) {
  const isGradeBased = exam.resultType === "GRADE";

  return (
    <div className="rounded-2xl border-2 border-primary/30 bg-white p-6 text-slate-900 shadow-sm print:break-after-page print:rounded-none print:border-slate-800 print:shadow-none">
      {/* প্রাতিষ্ঠানিক হেডার */}
      <div className="border-b-2 border-teal-700 pb-4 text-center print:border-slate-800">
        {institution.padTopText && (
          <p className="text-xs font-medium text-teal-800">
            {institution.padTopText}
          </p>
        )}
        {institution.nameAr && (
          <p dir="rtl" className="mt-0.5 text-base font-bold text-slate-800">
            {institution.nameAr}
          </p>
        )}
        <h2 className="mt-1 text-2xl font-extrabold text-teal-900 print:text-black">
          {institution.nameBn}
        </h2>
        <p className="text-xs text-slate-600">{institution.address}</p>
        <div className="mt-2.5 inline-block rounded-full border border-teal-700 px-5 py-1 text-sm font-bold text-teal-900 print:border-slate-800 print:text-black">
          {isGradeBased ? "একাডেমিক ট্রান্সক্রিপ্ট / নম্বরপত্র" : "ফলাফল ও নম্বরপত্র"}
        </div>
        <p className="mt-1.5 text-xs font-semibold text-slate-700">
          {exam.name} {exam.examDate ? `(${exam.examDate})` : ""} — শিক্ষাবর্ষ:{" "}
          {institution.activeSession}
        </p>
      </div>

      {/* শিক্ষার্থীর তথ্য ও গ্রেডিং স্কেল */}
      <div className="mt-5 grid gap-4 sm:grid-cols-12">
        <div
          className={`space-y-1.5 rounded-xl border border-slate-300 p-4 text-xs sm:text-sm ${
            isGradeBased ? "sm:col-span-7" : "sm:col-span-12"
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
          <div className="overflow-hidden rounded-xl border border-slate-300 text-[11px] sm:col-span-5">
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
      <div className="mt-5 overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs sm:text-sm">
          <thead>
            <tr className="bg-slate-100 font-bold text-slate-900">
              <th className="border border-slate-400 px-3 py-2 text-center">ক্রম</th>
              <th className="border border-slate-400 px-3 py-2">বিষয়ের নাম</th>
              <th className="border border-slate-400 px-3 py-2 text-center">পূর্ণমান</th>
              <th className="border border-slate-400 px-3 py-2 text-center">পাস নম্বর</th>
              <th className="border border-slate-400 px-3 py-2 text-center">প্রাপ্ত নম্বর</th>
              {isGradeBased ? (
                <>
                  <th className="border border-slate-400 px-3 py-2 text-center">লেটার গ্রেড</th>
                  <th className="border border-slate-400 px-3 py-2 text-center">গ্রেড পয়েন্ট</th>
                </>
              ) : (
                <th className="border border-slate-400 px-3 py-2 text-center">অবস্থা</th>
              )}
            </tr>
          </thead>
          <tbody>
            {student.subjects.map((sub, idx) => (
              <tr key={sub.subjectName}>
                <td className="border border-slate-400 px-3 py-2 text-center">
                  {toBnDigits(idx + 1)}
                </td>
                <td className="border border-slate-400 px-3 py-2 font-medium">
                  {sub.subjectName}
                </td>
                <td className="border border-slate-400 px-3 py-2 text-center">
                  {toBnDigits(sub.fullMarks)}
                </td>
                <td className="border border-slate-400 px-3 py-2 text-center">
                  {toBnDigits(sub.passMarks)}
                </td>
                <td
                  className={`border border-slate-400 px-3 py-2 text-center font-bold ${
                    !sub.isPassed ? "text-red-700" : "text-slate-900"
                  }`}
                >
                  {sub.isAbsent ? "অনুপস্থিত" : toBnDigits(sub.obtained)}
                </td>
                {isGradeBased ? (
                  <>
                    <td
                      className={`border border-slate-400 px-3 py-2 text-center font-bold ${
                        !sub.isPassed ? "text-red-700" : ""
                      }`}
                    >
                      {sub.letterGrade}
                    </td>
                    <td className="border border-slate-400 px-3 py-2 text-center">
                      {toBnDigits(sub.gradePoint.toFixed(2))}
                    </td>
                  </>
                ) : (
                  <td
                    className={`border border-slate-400 px-3 py-2 text-center font-semibold ${
                      sub.isPassed ? "text-emerald-700" : "text-red-700"
                    }`}
                  >
                    {sub.isPassed ? "উত্তীর্ণ" : "অকৃতকার্য"}
                  </td>
                )}
              </tr>
            ))}

            {/* সর্বমোট সারি */}
            <tr className="bg-slate-50 font-bold">
              <td
                colSpan={2}
                className="border border-slate-400 px-3 py-2.5 text-right"
              >
                সর্বমোট
              </td>
              <td className="border border-slate-400 px-3 py-2.5 text-center">
                {toBnDigits(student.totalFullMarks)}
              </td>
              <td className="border border-slate-400 px-3 py-2.5 text-center">—</td>
              <td className="border border-slate-400 px-3 py-2.5 text-center text-teal-900">
                {toBnDigits(student.totalObtained)} ({toBnDigits(student.percentage)}%)
              </td>
              {isGradeBased ? (
                <>
                  <td className="border border-slate-400 px-3 py-2.5 text-center">
                    {student.letterGrade}
                  </td>
                  <td className="border border-slate-400 px-3 py-2.5 text-center">
                    GPA: {toBnDigits(student.gpa.toFixed(2))}
                  </td>
                </>
              ) : (
                <td
                  className={`border border-slate-400 px-3 py-2.5 text-center ${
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
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-800">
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
          </span>
        )}
        <span>
          মেধাক্রম: <strong>{formatMeritPositionBn(student.meritPosition)}</strong>
        </span>
      </div>

      {/* স্বাক্ষর */}
      <div className="mt-14 flex items-end justify-between px-4 text-xs text-slate-700">
        <div className="border-t border-slate-500 pt-1 text-center">
          <p className="font-semibold">অভিভাবকের স্বাক্ষর</p>
        </div>
        <div className="border-t border-slate-500 pt-1 text-center">
          <p className="font-semibold">শ্রেণি শিক্ষকের স্বাক্ষর</p>
        </div>
        <div className="border-t border-slate-500 pt-1 text-center">
          <p className="font-semibold">
            {institution.headName || institution.headTitle}
          </p>
          <p className="text-[11px]">{institution.headTitle}</p>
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

  const activeStudent =
    results.find((r) => r.studentId === selectedStudentId) ?? results[0];

  function handlePrintSingle() {
    setPrintAllMode(false);
    setTimeout(() => window.print(), 50);
  }

  function handlePrintAll() {
    setPrintAllMode(true);
    setTimeout(() => {
      window.print();
      setPrintAllMode(false);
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
            className="h-10 min-w-60 rounded-lg border border-input bg-background px-3 text-sm font-medium text-foreground focus:border-primary focus:outline-none"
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
        <div className="space-y-8">
          {results.map((student) => (
            <SingleMarksheetCard
              key={student.studentId}
              institution={institution}
              exam={exam}
              student={student}
            />
          ))}
        </div>
      ) : (
        activeStudent && (
          <SingleMarksheetCard
            institution={institution}
            exam={exam}
            student={activeStudent}
          />
        )
      )}
    </div>
  );
}
