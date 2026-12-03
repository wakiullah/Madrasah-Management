"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Search,
  Printer,
  Loader2,
  AlertCircle,
  GraduationCap,
  Type,
} from "lucide-react";
import type { PublicResultPortalData } from "../public-result.service";
import { searchPublicStudentResultAction } from "../public-result.actions";
import type { ComputedStudentResult } from "../grading";
import type { ExamItem } from "../result.service";
import { SingleMarksheetCard } from "./individual-marksheet";

export function PublicResultPortal({
  data,
}: {
  data: PublicResultPortalData;
}) {
  const [selectedClass, setSelectedClass] = useState<string>(
    data.classes[0] ?? ""
  );
  const filteredExams = useMemo(() => {
    return data.exams.filter((e) => e.className === selectedClass);
  }, [data.exams, selectedClass]);

  const [selectedExamKey, setSelectedExamKey] = useState<string>(
    filteredExams[0]?.key ?? data.exams[0]?.key ?? ""
  );
  const [rollInput, setRollInput] = useState("");
  const [fontMode, setFontMode] = useState<"sans" | "serif">("serif");
  const [resultData, setResultData] = useState<{
    exam: ExamItem;
    student: ComputedStudentResult;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleClassChange(cls: string) {
    setSelectedClass(cls);
    const first = data.exams.find((e) => e.className === cls);
    setSelectedExamKey(first?.key ?? "");
    setResultData(null);
    setErrorMsg(null);
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setResultData(null);

    if (!selectedExamKey) {
      setErrorMsg("অনুগ্রহ করে পরীক্ষা নির্বাচন করুন।");
      return;
    }
    if (!rollInput.trim()) {
      setErrorMsg("অনুগ্রহ করে রোল নম্বর লিখুন।");
      return;
    }

    startTransition(async () => {
      const res = await searchPublicStudentResultAction({
        examKey: selectedExamKey,
        rollInput,
      });

      if (!res.success || !res.exam || !res.student) {
        setErrorMsg(res.message || "ফলাফল পাওয়া যায়নি।");
        return;
      }

      setResultData({ exam: res.exam, student: res.student });
    });
  }

  function handlePrint() {
    if (!resultData) return;
    const prevTitle = document.title;
    const title = `${resultData.student.name} (রোল ${resultData.student.roll}) - ${resultData.exam.className} - ${resultData.exam.name}`;
    document.title = title.replace(/[\\/:*?"<>|]/g, "-");
    window.addEventListener(
      "afterprint",
      () => {
        document.title = prevTitle;
      },
      { once: true }
    );
    window.print();
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 print:bg-white">
      <div className="mx-auto max-w-4xl px-3 py-6 sm:px-6 sm:py-10 print:max-w-none print:p-0">
        {/* পাবলিক হেডার */}
        <div className="no-print mb-6 rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-xs sm:p-6">
          {data.institution.logoUrl ? (
            <img
              src={data.institution.logoUrl}
              alt={data.institution.nameBn}
              className="mx-auto mb-2 h-16 w-16 object-contain"
            />
          ) : (
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-700/10 text-teal-800">
              <GraduationCap className="h-6 w-6" />
            </div>
          )}
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            {data.institution.nameBn}
          </h1>
          <p className="mt-0.5 text-xs text-slate-600">
            {data.institution.address}
          </p>
          <div className="mt-2.5 inline-block rounded-full bg-teal-700/10 px-4 py-1 text-xs font-bold text-teal-800">
            অনলাইন ফলাফল ও মার্কশিট পোর্টাল ({data.institution.activeSession})
          </div>
        </div>

        {/* অনুসন্ধান ফর্ম */}
        <form
          onSubmit={handleSearch}
          className="no-print mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6"
        >
          {data.exams.length === 0 ? (
            <p className="py-4 text-center text-sm text-slate-600">
              এখনো কোনো পরীক্ষার ফলাফল প্রকাশিত হয়নি।
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-12 sm:items-end">
              <div className="sm:col-span-4">
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  শ্রেণি নির্বাচন করুন *
                </label>
                <select
                  value={selectedClass}
                  onChange={(e) => handleClassChange(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 focus:border-teal-700 focus:outline-none"
                >
                  {data.classes.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-4">
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  পরীক্ষা নির্বাচন করুন *
                </label>
                <select
                  value={selectedExamKey}
                  onChange={(e) => {
                    setSelectedExamKey(e.target.value);
                    setResultData(null);
                    setErrorMsg(null);
                  }}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 focus:border-teal-700 focus:outline-none"
                >
                  {filteredExams.map((ex) => (
                    <option key={ex.key} value={ex.key}>
                      {ex.name} {ex.examDate ? `(${ex.examDate})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  রোল নম্বর *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={rollInput}
                  onChange={(e) => setRollInput(e.target.value)}
                  placeholder="যেমন: ১"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-center text-sm font-bold text-slate-900 focus:border-teal-700 focus:outline-none"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
                >
                  {isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                  <span>খুঁজুন</span>
                </button>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </form>

        {/* ফলাফল ও প্রিন্ট */}
        {resultData && (
          <div className="space-y-4">
            <div className="no-print flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
              <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
                <Type className="ml-1.5 h-3.5 w-3.5 text-slate-500" />
                <button
                  type="button"
                  onClick={() => setFontMode("serif")}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                    fontMode === "serif"
                      ? "bg-teal-700 text-white"
                      : "text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  Noto Serif Bengali
                </button>
                <button
                  type="button"
                  onClick={() => setFontMode("sans")}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                    fontMode === "sans"
                      ? "bg-teal-700 text-white"
                      : "text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  হিন্দ শিলিগুড়ি
                </button>
              </div>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                <span>মার্কশিট প্রিন্ট / PDF সেভ করুন</span>
              </button>
            </div>

            <SingleMarksheetCard
              institution={data.institution}
              exam={resultData.exam}
              student={resultData.student}
              fontMode={fontMode}
            />
          </div>
        )}
      </div>
    </div>
  );
}
