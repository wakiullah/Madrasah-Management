"use client";

import { useMemo, useRef, useState } from "react";
import {
  Printer,
  Download,
  Loader2,
  UserCheck,
  BookOpen,
  CalendarDays,
  Users,
} from "lucide-react";
import { cn, toBnDigits } from "@/lib/utils";
import { downloadElementAsAutoSizePdf } from "@/lib/pdf";
import type { InstitutionSummary } from "@/modules/institution/institution.service";
import type { ClassOption } from "@/modules/students/student.service";
import type { StaffRow } from "@/modules/staff/staff.service";
import {
  DEFAULT_PERIODS,
  WEEK_DAYS,
  type ClassRoutineItem,
  type PeriodItem,
} from "../routine.constants";

const SEVEN_DAYS = [...WEEK_DAYS, "শুক্রবার"] as const;

interface TeacherWorkloadPanelProps {
  institution: InstitutionSummary;
  classes: ClassOption[];
  teachers: StaffRow[];
  classRoutines: ClassRoutineItem[];
}

export function TeacherWorkloadPanel({
  institution,
  classes,
  teachers,
  classRoutines,
}: TeacherWorkloadPanelProps) {
  const [viewMode, setViewMode] = useState<"summary" | "individual">("summary");
  const [selectedTeacherKey, setSelectedTeacherKey] = useState<string>(
    teachers[0]?.id ?? ""
  );
  const [includeFriday, setIncludeFriday] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const printRef = useRef<HTMLDivElement | null>(null);

  const classMap = useMemo(
    () => new Map(classes.map((c) => [c.id, c.name])),
    [classes]
  );

  // সকল শিক্ষকের সাপ্তাহিক সারসংক্ষেপ + প্রতিটি শিক্ষকের ঘন্টাভিত্তিক ক্লাস ম্যাপ
  const workloadRows = useMemo(() => {
    const map = new Map<
      string,
      {
        teacherId: string;
        name: string;
        designation: string;
        totalClasses: number;
        byDay: Record<string, number>;
        classSubjects: Set<string>;
        slots: Array<{
          day: string;
          periodNo: number;
          className: string;
          section: string;
          subject: string;
          room: string;
        }>;
      }
    >();

    for (const t of teachers) {
      map.set(t.id, {
        teacherId: t.id,
        name: t.name,
        designation: t.designation,
        totalClasses: 0,
        byDay: Object.fromEntries(SEVEN_DAYS.map((d) => [d, 0])),
        classSubjects: new Set(),
        slots: [],
      });
    }

    for (const routine of classRoutines) {
      const clsName = classMap.get(routine.classId) ?? "অনির্ধারিত";
      for (const entry of routine.entries) {
        if (!entry.teacherId && !entry.teacherName) continue;
        const key = entry.teacherId || `name:${entry.teacherName}`;
        if (!map.has(key)) {
          map.set(key, {
            teacherId: key,
            name: entry.teacherName || "অনির্ধারিত শিক্ষক",
            designation: "শিক্ষক",
            totalClasses: 0,
            byDay: Object.fromEntries(SEVEN_DAYS.map((d) => [d, 0])),
            classSubjects: new Set(),
            slots: [],
          });
        }
        const row = map.get(key)!;
        row.totalClasses += 1;
        if (entry.day in row.byDay) {
          row.byDay[entry.day] += 1;
        }
        if (entry.subject) {
          row.classSubjects.add(`${clsName}: ${entry.subject}`);
        }
        row.slots.push({
          day: entry.day,
          periodNo: entry.periodNo,
          className: clsName,
          section: routine.section,
          subject: entry.subject,
          room: entry.room,
        });
      }
    }

    return Array.from(map.values()).sort(
      (a, b) => b.totalClasses - a.totalClasses
    );
  }, [teachers, classRoutines, classMap]);

  // সব ক্লাস রুটিন থেকে ইউনিক পিরিয়ড তালিকা সংগ্রহ
  const allPeriods = useMemo<PeriodItem[]>(() => {
    const firstWithPeriods = classRoutines.find((r) => r.periods.length > 0);
    return firstWithPeriods ? firstWithPeriods.periods : DEFAULT_PERIODS;
  }, [classRoutines]);

  const activeTeacher =
    workloadRows.find((r) => r.teacherId === selectedTeacherKey) ??
    workloadRows[0] ??
    null;

  const displayDays = includeFriday ? SEVEN_DAYS : WEEK_DAYS;

  const totalWeeklyPeriods = workloadRows.reduce(
    (sum, r) => sum + r.totalClasses,
    0
  );

  async function handleDownloadPdf() {
    if (!printRef.current) return;
    setIsExporting(true);
    try {
      const name =
        viewMode === "individual" && activeTeacher
          ? `শিক্ষক-রুটিন-${activeTeacher.name}`
          : `শিক্ষকদের-সাপ্তাহিক-ক্লাস-${institution.activeSession}`;
      await downloadElementAsAutoSizePdf(printRef.current, name);
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* টপ কন্ট্রোল বার */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* ভিউ সুইচার */}
          <div className="inline-flex rounded-xl bg-secondary p-1">
            <button
              type="button"
              onClick={() => setViewMode("summary")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                viewMode === "summary"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Users className="h-3.5 w-3.5 text-primary" />
              <span>সকল শিক্ষকের তালিকা</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("individual")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                viewMode === "individual"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <CalendarDays className="h-3.5 w-3.5 text-primary" />
              <span>নির্দিষ্ট শিক্ষকের রুটিন</span>
            </button>
          </div>

          {viewMode === "individual" && workloadRows.length > 0 && (
            <>
              <select
                value={activeTeacher?.teacherId ?? ""}
                onChange={(e) => setSelectedTeacherKey(e.target.value)}
                className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none sm:w-auto sm:min-w-52"
              >
                {workloadRows.map((t) => (
                  <option key={t.teacherId} value={t.teacherId}>
                    {t.name} ({toBnDigits(t.totalClasses)}টি ক্লাস)
                  </option>
                ))}
              </select>

              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeFriday}
                  onChange={(e) => setIncludeFriday(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-primary"
                />
                <span>শুক্রবারসহ ৭ দিন</span>
              </label>
            </>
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

      {/* প্রিন্ট-রেডি এরিয়া */}
      {viewMode === "summary" ? (
        <div
          ref={printRef}
          className="rounded-2xl border border-border bg-white p-5 text-slate-900 shadow-xs print:rounded-none print:border-none print:p-[12mm] print:shadow-none"
        >
          <div className="border-b-2 border-slate-800 pb-3 text-center">
            <h2 className="font-bn-formal text-xl font-bold text-slate-950 sm:text-2xl">
              {institution.nameBn}
            </h2>
            <p className="text-xs text-slate-600">{institution.address}</p>
            <p className="mt-1.5 text-sm font-bold text-slate-900">
              শিক্ষকদের সাপ্তাহিক ক্লাস বণ্টন তালিকা — শিক্ষাবর্ষ:{" "}
              {institution.activeSession} (মোট {toBnDigits(totalWeeklyPeriods)}টি
              ক্লাস)
            </p>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-100 font-bold text-slate-900">
                  <th className="border border-slate-400 px-3 py-2.5 text-center">
                    ক্রম
                  </th>
                  <th className="border border-slate-400 px-3 py-2.5">
                    শিক্ষকের নাম ও পদবি
                  </th>
                  {WEEK_DAYS.map((day) => (
                    <th
                      key={day}
                      className="border border-slate-400 px-2 py-2.5 text-center text-xs"
                    >
                      {day}
                    </th>
                  ))}
                  <th className="border border-slate-400 px-3 py-2.5 text-center">
                    সপ্তাহে মোট
                  </th>
                  <th className="border border-slate-400 px-3 py-2.5">
                    নির্ধারিত শ্রেণি ও বিষয়
                  </th>
                  <th className="no-print border border-slate-400 px-2.5 py-2.5 text-center">
                    রুটিন
                  </th>
                </tr>
              </thead>
              <tbody>
                {workloadRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={WEEK_DAYS.length + 5}
                      className="border border-slate-400 px-4 py-10 text-center text-sm text-slate-500"
                    >
                      এখনো কোনো শিক্ষক যুক্ত করা হয়নি।
                    </td>
                  </tr>
                ) : (
                  workloadRows.map((row, idx) => (
                    <tr key={row.teacherId} className="hover:bg-slate-50">
                      <td className="border border-slate-400 px-3 py-2.5 text-center font-semibold">
                        {toBnDigits(idx + 1)}
                      </td>
                      <td className="border border-slate-400 px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <UserCheck className="no-print h-4 w-4 shrink-0 text-teal-700" />
                          <div>
                            <p className="font-bold text-slate-900">
                              {row.name}
                            </p>
                            <p className="text-[11px] text-slate-600">
                              {row.designation}
                            </p>
                          </div>
                        </div>
                      </td>
                      {WEEK_DAYS.map((day) => (
                        <td
                          key={day}
                          className="border border-slate-400 px-2 py-2.5 text-center font-semibold"
                        >
                          {row.byDay[day] > 0 ? toBnDigits(row.byDay[day]) : "—"}
                        </td>
                      ))}
                      <td className="border border-slate-400 bg-teal-50/70 px-3 py-2.5 text-center text-sm font-extrabold text-teal-900">
                        {toBnDigits(row.totalClasses)} টি
                      </td>
                      <td className="border border-slate-400 px-3 py-2.5 text-xs text-slate-700">
                        {row.classSubjects.size > 0
                          ? Array.from(row.classSubjects).join(" • ")
                          : "এখনো ক্লাস নির্ধারিত হয়নি"}
                      </td>
                      <td className="no-print border border-slate-400 px-2.5 py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTeacherKey(row.teacherId);
                            setViewMode("individual");
                          }}
                          className="rounded-lg bg-teal-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-800 cursor-pointer"
                        >
                          রুটিন দেখুন
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* নির্দিষ্ট শিক্ষকের ব্যক্তিগত ঘন্টাভিত্তিক সাপ্তাহিক রুটিন */
        activeTeacher && (
          <div
            ref={printRef}
            className="rounded-2xl border border-border bg-white p-6 text-slate-900 shadow-xs print:rounded-none print:border-none print:p-[12mm] print:shadow-none"
          >
            <div className="border-b-2 border-emerald-800 pb-3.5 text-center">
              <h2 className="font-bn-formal text-xl font-bold text-emerald-950 sm:text-2xl">
                {institution.nameBn}
              </h2>
              <p className="text-xs text-slate-600">{institution.address}</p>
              <div className="mt-2 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-emerald-800 px-4 py-0.5 text-xs font-bold text-emerald-950">
                <BookOpen className="h-3.5 w-3.5" />
                <span>শিক্ষকের ব্যক্তিগত ক্লাস রুটিন</span>
                <span>•</span>
                <span>শিক্ষাবর্ষ: {institution.activeSession}</span>
              </div>
            </div>

            {/* শিক্ষকের তথ্য বার */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs sm:text-sm">
              <div>
                <span className="text-slate-600">শিক্ষকের নাম: </span>
                <strong className="text-slate-950">{activeTeacher.name}</strong>
                <span className="ml-2 text-xs text-slate-600">
                  ({activeTeacher.designation})
                </span>
              </div>
              <div className="font-bold text-emerald-900">
                সপ্তাহে মোট ক্লাস: {toBnDigits(activeTeacher.totalClasses)} টি
              </div>
            </div>

            {/* ঘন্টাভিত্তিক সাপ্তাহিক টেবিল */}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-center text-xs">
                <thead>
                  <tr className="bg-emerald-50 font-bold text-emerald-950">
                    <th className="w-24 border border-slate-400 px-2 py-2.5">
                      বার
                    </th>
                    {allPeriods.map((p) => (
                      <th
                        key={p.periodNo}
                        className={cn(
                          "border border-slate-400 px-2 py-2",
                          p.isBreak && "w-14 bg-amber-50 text-amber-900"
                        )}
                      >
                        <div>{p.label}</div>
                        <div className="mt-0.5 text-[10px] font-medium text-slate-600">
                          {p.startTime}–{p.endTime}
                        </div>
                      </th>
                    ))}
                    <th className="w-20 border border-slate-400 px-2 py-2.5">
                      দৈনিক মোট
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {displayDays.map((day) => {
                    const dayTotal = activeTeacher.byDay[day] ?? 0;
                    return (
                      <tr key={day}>
                        <td className="border border-slate-400 bg-slate-50 px-2 py-3 font-bold text-slate-900">
                          {day}
                        </td>
                        {allPeriods.map((p) => {
                          if (p.isBreak) {
                            return (
                              <td
                                key={p.periodNo}
                                className="border border-slate-400 bg-amber-50/50 px-1 py-2 text-[11px] font-semibold text-amber-800"
                              >
                                বিরতি
                              </td>
                            );
                          }

                          const matching = activeTeacher.slots.filter(
                            (s) => s.day === day && s.periodNo === p.periodNo
                          );

                          return (
                            <td
                              key={p.periodNo}
                              className="border border-slate-400 px-2 py-2.5 align-middle"
                            >
                              {matching.length === 0 ? (
                                <span className="text-slate-300">—</span>
                              ) : (
                                <div className="space-y-1">
                                  {matching.map((slot, sIdx) => (
                                    <div key={sIdx}>
                                      <p className="font-bold text-slate-950">
                                        {slot.className} ({slot.section})
                                      </p>
                                      <p className="text-[11px] text-slate-700">
                                        {slot.subject}
                                      </p>
                                      {slot.room && (
                                        <p className="text-[10px] font-medium text-emerald-700">
                                          কক্ষ: {slot.room}
                                        </p>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </td>
                          );
                        })}
                        <td className="border border-slate-400 bg-emerald-50/50 px-2 py-2.5 font-extrabold text-emerald-950">
                          {dayTotal > 0 ? `${toBnDigits(dayTotal)} টি` : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* স্বাক্ষর */}
            <div className="mt-12 flex items-end justify-between px-4 text-xs text-slate-700">
              <div className="border-t border-slate-500 pt-1 text-center">
                <p className="font-semibold">শিক্ষকের স্বাক্ষর</p>
              </div>
              <div className="border-t border-slate-500 pt-1 text-center">
                <p className="font-semibold">
                  {institution.headName || institution.headTitle}
                </p>
                <p className="text-[11px]">{institution.headTitle}</p>
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
}
