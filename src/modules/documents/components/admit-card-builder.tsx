"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Printer, Scissors, CalendarClock } from "lucide-react";
import { toBnDigits } from "@/lib/utils";
import type { InstitutionSummary } from "@/modules/institution/institution.service";
import type { ClassOption, StudentRow } from "@/modules/students/student.service";
import type { ExamRoutineItem } from "@/modules/routines/routine.constants";

interface AdmitCardBuilderProps {
  institution: InstitutionSummary;
  classes: ClassOption[];
  students: StudentRow[];
  examRoutines: ExamRoutineItem[];
}

function chunkIntoPairs<T>(items: T[]): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += 2) {
    result.push(items.slice(i, i + 2));
  }
  return result;
}

export function AdmitCardBuilder({
  institution,
  classes,
  students,
  examRoutines,
}: AdmitCardBuilderProps) {
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id ?? "");
  const [selectedStudentId, setSelectedStudentId] = useState("ALL");
  const [selectedRoutineId, setSelectedRoutineId] = useState<string>("AUTO");
  const [includeRoutine, setIncludeRoutine] = useState(true);

  const [manualExamName, setManualExamName] = useState(
    `বার্ষিক পরীক্ষা ${institution.activeSession}`
  );
  const [instructions, setInstructions] = useState(
    "১. পরীক্ষা শুরুর ১৫ মিনিট পূর্বে হলে উপস্থিত থাকতে হবে। ২. প্রবেশপত্র ছাড়া হলে প্রবেশ নিষেধ।"
  );

  const classExamRoutines = useMemo(
    () => examRoutines.filter((r) => r.classId === selectedClassId),
    [examRoutines, selectedClassId]
  );

  const activeExamRoutine = useMemo(() => {
    if (classExamRoutines.length === 0) return null;
    if (selectedRoutineId === "AUTO") return classExamRoutines[0];
    return (
      classExamRoutines.find((r) => r.id === selectedRoutineId) ??
      classExamRoutines[0]
    );
  }, [classExamRoutines, selectedRoutineId]);

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.classId === selectedClassId)
        .sort((a, b) => a.roll - b.roll),
    [students, selectedClassId]
  );

  const targetStudents = useMemo(() => {
    if (selectedStudentId === "ALL") return classStudents;
    return classStudents.filter((s) => s.id === selectedStudentId);
  }, [classStudents, selectedStudentId]);

  // প্রতি A4 পেজে ঠিক ২টি করে প্রবেশপত্রের গ্রুপ
  const a4Pages = useMemo(
    () => chunkIntoPairs(targetStudents),
    [targetStudents]
  );

  const displayExamName = activeExamRoutine?.examName || manualExamName;
  const displayInstructions =
    activeExamRoutine?.instructions?.trim() || instructions;

  const routineEntries =
    includeRoutine && activeExamRoutine ? activeExamRoutine.entries : [];
  // ৫টি বা তার বেশি বিষয় থাকলে স্বয়ংক্রিয়ভাবে ২-কলাম কম্প্যাক্ট রুটিন হবে যাতে এক A4 পেজে ২টি প্রবেশপত্র সহজেই ধরে
  const isCompactTwoCol = routineEntries.length >= 5;
  const isExtraDense = routineEntries.length >= 9;

  return (
    <div className="space-y-5">
      {/* কন্ট্রোল ফর্ম (প্রিন্টে লুকানো) */}
      <div className="no-print rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              শ্রেণি নির্বাচন করুন *
            </label>
            <select
              value={selectedClassId}
              onChange={(e) => {
                setSelectedClassId(e.target.value);
                setSelectedStudentId("ALL");
                setSelectedRoutineId("AUTO");
              }}
              className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm font-medium text-foreground focus:border-primary focus:outline-none"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              শিক্ষার্থী (সবাই অথবা নির্দিষ্ট একজন)
            </label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm font-medium text-foreground focus:border-primary focus:outline-none"
            >
              <option value="ALL">
                পুরো শ্রেণি ({toBnDigits(classStudents.length)} জন •{" "}
                {toBnDigits(Math.ceil(classStudents.length / 2))} পাতা A4)
              </option>
              {classStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  রোল {toBnDigits(s.roll)} — {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              সংযুক্ত পরীক্ষার রুটিন
            </label>
            {classExamRoutines.length > 0 ? (
              <select
                value={activeExamRoutine?.id ?? "AUTO"}
                onChange={(e) => setSelectedRoutineId(e.target.value)}
                className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm font-semibold text-foreground focus:border-primary focus:outline-none"
              >
                {classExamRoutines.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.examName} ({toBnDigits(r.entries.length)}টি বিষয়)
                  </option>
                ))}
              </select>
            ) : (
              <div className="flex h-10 items-center justify-between rounded-xl border border-dashed border-amber-300 bg-amber-50/70 px-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                <span>এই শ্রেণির রুটিন নেই</span>
                <Link
                  href="/routines"
                  className="font-bold underline hover:text-primary"
                >
                  তৈরি করুন
                </Link>
              </div>
            )}
          </div>

          {!activeExamRoutine && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                পরীক্ষার নাম *
              </label>
              <input
                type="text"
                value={manualExamName}
                onChange={(e) => setManualExamName(e.target.value)}
                className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </div>
          )}

          <div className="flex flex-wrap items-end gap-3 sm:col-span-2 lg:col-span-3">
            <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-background px-3.5 text-xs font-semibold text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={includeRoutine}
                onChange={(e) => setIncludeRoutine(e.target.checked)}
                className="h-4 w-4 rounded accent-primary"
              />
              <CalendarClock className="h-4 w-4 text-primary" />
              <span>প্রবেশপত্রে পরীক্ষার রুটিন দেখাও</span>
            </label>

            <span className="text-xs text-muted-foreground">
              প্রতি A4 পেজে ঠিক ২টি করে প্রবেশপত্র সেট করা আছে
              {isCompactTwoCol ? " (বড় রুটিনের জন্য অটো ২-কলাম মোড চালু)" : ""}
            </span>

            <button
              type="button"
              onClick={() => window.print()}
              disabled={targetStudents.length === 0}
              className="ml-auto inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-xs hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>
                প্রিন্ট ({toBnDigits(targetStudents.length)}টি •{" "}
                {toBnDigits(a4Pages.length)} পাতা A4)
              </span>
            </button>
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              সংক্ষিপ্ত নির্দেশাবলি
            </label>
            <input
              type="text"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs text-foreground focus:border-primary focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* A4 শিট প্রিভিউ ও প্রিন্ট — প্রতি A4 পাতায় ঠিক ২টি প্রবেশপত্র */}
      {targetStudents.length === 0 ? (
        <div className="no-print rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          নির্বাচিত শ্রেণিতে কোনো শিক্ষার্থী পাওয়া যায়নি। আগে শিক্ষার্থী তালিকায় গিয়ে ছাত্র-ছাত্রী যুক্ত করুন।
        </div>
      ) : (
        <div className="space-y-6 print:space-y-0">
          {a4Pages.map((pair, pageIdx) => (
            <div
              key={pageIdx}
              className="rounded-2xl border border-border bg-secondary/45 p-3 sm:p-5 print:rounded-none print:border-none print:bg-transparent print:p-0"
            >
              <div className="no-print mb-2.5 flex items-center justify-between px-1 text-xs font-semibold text-muted-foreground">
                <span>
                  A4 পাতা {toBnDigits(pageIdx + 1)} / {toBnDigits(a4Pages.length)}
                </span>
                <span>এই পাতায় {toBnDigits(pair.length)}টি প্রবেশপত্র</span>
              </div>

              {/* আসল A4 পাতা (210mm × 297mm) */}
              <div className="mx-auto flex aspect-[210/297] w-full max-w-[794px] flex-col justify-between overflow-hidden bg-white p-5 text-slate-900 shadow-md print:aspect-auto print:h-[297mm] print:w-[210mm] print:max-w-none print:break-after-page print:p-[8mm] print:shadow-none">
                {pair.map((student, slotIdx) => (
                  <div
                    key={student.id}
                    className="flex flex-1 flex-col justify-between"
                  >
                    {/* একটি প্রবেশপত্র (সর্বোচ্চ অর্ধেক A4 উচ্চতা) */}
                    <div
                      className={`font-bn-formal flex flex-1 flex-col justify-between border-2 border-slate-800 bg-white ${
                        isExtraDense ? "p-3" : "p-3.5"
                      }`}
                    >
                      <div>
                        {/* সাধারণ পরিষ্কার প্রাতিষ্ঠানিক হেডার */}
                        <div className="border-b border-slate-800 pb-1.5 text-center">
                          <h2
                            className={`font-bold leading-tight text-slate-950 ${
                              isExtraDense ? "text-base" : "text-lg"
                            }`}
                          >
                            {institution.nameBn}
                          </h2>
                          <p className="text-[10px] text-slate-700">
                            {institution.address}
                            {institution.phone
                              ? ` • মোবাইল: ${institution.phone}`
                              : ""}
                            {institution.eiinOrCode
                              ? ` • EIIN: ${institution.eiinOrCode}`
                              : ""}
                          </p>
                          <div className="mt-1 flex items-center justify-center gap-2">
                            <span className="inline-block rounded-full border border-slate-800 px-3 py-0.5 text-[10px] font-bold">
                              প্রবেশপত্র (ADMIT CARD)
                            </span>
                            <span className="text-[11px] font-bold text-slate-800">
                              {displayExamName} ({institution.activeSession})
                            </span>
                          </div>
                        </div>

                        {/* শিক্ষার্থীর তথ্য */}
                        <div className="mt-2 grid grid-cols-12 items-center gap-2 rounded border border-slate-300 bg-slate-50/70 px-2.5 py-1.5 text-[11px]">
                          <div className="col-span-9 grid grid-cols-2 gap-x-3 gap-y-0.5">
                            <p className="truncate">
                              <span className="text-slate-600">নাম: </span>
                              <strong className="text-slate-950">
                                {student.name}
                              </strong>
                            </p>
                            <p className="truncate">
                              <span className="text-slate-600">পিতা: </span>
                              <strong>{student.fatherName}</strong>
                            </p>
                            <p className="truncate">
                              <span className="text-slate-600">শ্রেণি: </span>
                              <strong>
                                {student.className} (শাখা: {student.section})
                              </strong>
                            </p>
                            <p className="truncate">
                              <span className="text-slate-600">শিক্ষাবর্ষ: </span>
                              <strong>{institution.activeSession}</strong>
                            </p>
                          </div>
                          <div className="col-span-3 rounded border border-slate-400 bg-white py-1 text-center">
                            <span className="block text-[9px] font-semibold text-slate-500">
                              রোল নং
                            </span>
                            <span className="text-lg font-extrabold leading-none text-slate-950">
                              {toBnDigits(student.roll)}
                            </span>
                          </div>
                        </div>

                        {/* পরীক্ষার রুটিন — ছোট হলে ১ কলাম, বড় হলে অটো ২-কলাম কম্প্যাক্ট */}
                        {routineEntries.length > 0 && (
                          <div className="mt-2">
                            {isCompactTwoCol ? (
                              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9.5px]">
                                {routineEntries.map((entry, eIdx) => (
                                  <div
                                    key={eIdx}
                                    className="flex items-center justify-between gap-1 border-b border-slate-300 py-0.5"
                                  >
                                    <span className="truncate font-bold text-slate-900">
                                      {entry.subject}
                                    </span>
                                    <span className="shrink-0 text-slate-700">
                                      {entry.date} ({entry.dayName}) • {entry.time}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <table className="w-full border-collapse text-left text-[10px]">
                                <thead>
                                  <tr className="bg-slate-100 font-bold text-slate-900">
                                    <th className="border border-slate-400 px-1.5 py-0.5">
                                      তারিখ
                                    </th>
                                    <th className="border border-slate-400 px-1.5 py-0.5">
                                      বার
                                    </th>
                                    <th className="border border-slate-400 px-1.5 py-0.5">
                                      বিষয়
                                    </th>
                                    <th className="border border-slate-400 px-1.5 py-0.5">
                                      সময়
                                    </th>
                                    <th className="border border-slate-400 px-1.5 py-0.5 text-center">
                                      কক্ষ
                                    </th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {routineEntries.map((entry, eIdx) => (
                                    <tr key={eIdx}>
                                      <td className="border border-slate-400 px-1.5 py-0.5 font-semibold">
                                        {entry.date}
                                      </td>
                                      <td className="border border-slate-400 px-1.5 py-0.5">
                                        {entry.dayName}
                                      </td>
                                      <td className="border border-slate-400 px-1.5 py-0.5 font-bold">
                                        {entry.subject}
                                      </td>
                                      <td className="border border-slate-400 px-1.5 py-0.5">
                                        {entry.time}
                                      </td>
                                      <td className="border border-slate-400 px-1.5 py-0.5 text-center">
                                        {entry.room || "—"}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            )}
                          </div>
                        )}
                      </div>

                      {/* নির্দেশাবলি ও স্বাক্ষর */}
                      <div className="mt-2">
                        {displayInstructions.trim() && (
                          <p className="truncate text-[9.5px] text-slate-600">
                            <strong>নির্দেশনা:</strong>{" "}
                            {displayInstructions.replace(/\n+/g, " ")}
                          </p>
                        )}
                        <div className="mt-5 flex items-end justify-between px-2 text-[10px] text-slate-700">
                          <div className="border-t border-slate-500 pt-0.5 text-center">
                            <p className="font-semibold">শ্রেণি শিক্ষকের স্বাক্ষর</p>
                          </div>
                          <div className="border-t border-slate-500 pt-0.5 text-center">
                            <p className="font-semibold">
                              {institution.headName || institution.headTitle}
                            </p>
                            <p className="text-[9px]">{institution.headTitle}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* দুই প্রবেশপত্রের মাঝে কাটার দাগ */}
                    {slotIdx === 0 && (
                      <div className="my-2.5 flex items-center gap-2 text-slate-400">
                        <Scissors className="h-3.5 w-3.5 shrink-0" />
                        <div className="h-px flex-1 border-t border-dashed border-slate-400" />
                      </div>
                    )}
                  </div>
                ))}

                {/* যদি শেষ পাতায় শুধু ১জন শিক্ষার্থী থাকে তবে নিচের অর্ধেক ফাঁকা রাখা যাতে প্রথমটির সাইজ ঠিক অর্ধেক A4 থাকে */}
                {pair.length === 1 && <div className="flex-1" />}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
