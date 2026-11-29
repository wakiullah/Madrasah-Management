"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import {
  Save,
  Printer,
  Download,
  Clock,
  Plus,
  Trash2,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  X,
  Pencil,
} from "lucide-react";
import { cn, toBnDigits } from "@/lib/utils";
import { downloadElementAsAutoSizePdf } from "@/lib/pdf";
import type { InstitutionSummary } from "@/modules/institution/institution.service";
import type { ClassOption } from "@/modules/students/student.service";
import type { StaffRow } from "@/modules/staff/staff.service";
import {
  DEFAULT_PERIODS,
  WEEK_DAYS,
  type ClassRoutineEntry,
  type ClassRoutineItem,
  type PeriodItem,
} from "../routine.constants";
import { saveClassRoutineAction } from "../routine.actions";

interface ClassRoutinePanelProps {
  institution: InstitutionSummary;
  classes: ClassOption[];
  teachers: StaffRow[];
  routines: ClassRoutineItem[];
  onRoutinesChange: React.Dispatch<React.SetStateAction<ClassRoutineItem[]>>;
}

export function ClassRoutinePanel({
  institution,
  classes,
  teachers,
  routines,
  onRoutinesChange: setRoutines,
}: ClassRoutinePanelProps) {
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id ?? "");
  const selectedClassObj = classes.find((c) => c.id === selectedClassId);
  const [selectedSection, setSelectedSection] = useState(
    selectedClassObj?.sections[0] ?? "ক"
  );

  const [showPeriodEditor, setShowPeriodEditor] = useState(false);
  const [editingCell, setEditingCell] = useState<{
    day: string;
    periodNo: number;
  } | null>(null);
  const [cellForm, setCellForm] = useState({
    subject: "",
    teacherId: "",
    teacherName: "",
    room: "",
  });

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isPending, startTransition] = useTransition();
  const printRef = useRef<HTMLDivElement | null>(null);

  const activeRoutine = useMemo(() => {
    const found = routines.find(
      (r) => r.classId === selectedClassId && r.section === selectedSection
    );
    return (
      found ?? {
        id: "",
        classId: selectedClassId,
        section: selectedSection,
        periods: DEFAULT_PERIODS,
        entries: [],
      }
    );
  }, [routines, selectedClassId, selectedSection]);

  const classMap = useMemo(
    () => new Map(classes.map((c) => [c.id, c.name])),
    [classes]
  );

  function upsertLocalRoutine(
    updater: (current: ClassRoutineItem) => ClassRoutineItem
  ) {
    setFeedback(null);
    setRoutines((prev) => {
      const idx = prev.findIndex(
        (r) => r.classId === selectedClassId && r.section === selectedSection
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = updater(next[idx]);
        return next;
      }
      return [...prev, updater(activeRoutine)];
    });
  }

  function getEntry(day: string, periodNo: number): ClassRoutineEntry | null {
    return (
      activeRoutine.entries.find(
        (e) => e.day === day && e.periodNo === periodNo
      ) ?? null
    );
  }

  // অন্য শ্রেণিতে একই দিনে ও পিরিয়ডে এই শিক্ষক আছেন কিনা চেক
  function findTeacherConflict(
    teacherId: string,
    day: string,
    periodNo: number
  ): string | null {
    if (!teacherId) return null;
    for (const r of routines) {
      if (r.classId === selectedClassId && r.section === selectedSection) {
        continue;
      }
      const conflict = r.entries.find(
        (e) =>
          e.day === day && e.periodNo === periodNo && e.teacherId === teacherId
      );
      if (conflict) {
        const clsName = classMap.get(r.classId) ?? "অন্য শ্রেণি";
        return `${clsName} (${r.section})`;
      }
    }
    return null;
  }

  function openCellModal(day: string, periodNo: number) {
    const existing = getEntry(day, periodNo);
    setEditingCell({ day, periodNo });
    setCellForm({
      subject: existing?.subject ?? "",
      teacherId: existing?.teacherId ?? "",
      teacherName: existing?.teacherName ?? "",
      room: existing?.room ?? "",
    });
  }

  function saveCell(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCell) return;

    const { day, periodNo } = editingCell;
    upsertLocalRoutine((curr) => {
      const filtered = curr.entries.filter(
        (en) => !(en.day === day && en.periodNo === periodNo)
      );
      if (
        cellForm.subject.trim() ||
        cellForm.teacherName.trim() ||
        cellForm.room.trim()
      ) {
        filtered.push({
          day,
          periodNo,
          subject: cellForm.subject.trim(),
          teacherId: cellForm.teacherId,
          teacherName: cellForm.teacherName.trim(),
          room: cellForm.room.trim(),
        });
      }
      return { ...curr, entries: filtered };
    });

    setEditingCell(null);
  }

  function clearCell() {
    if (!editingCell) return;
    const { day, periodNo } = editingCell;
    upsertLocalRoutine((curr) => ({
      ...curr,
      entries: curr.entries.filter(
        (en) => !(en.day === day && en.periodNo === periodNo)
      ),
    }));
    setEditingCell(null);
  }

  function addPeriod() {
    upsertLocalRoutine((curr) => {
      const nextNo =
        curr.periods.reduce((m, p) => Math.max(m, p.periodNo), 0) + 1;
      const newPeriod: PeriodItem = {
        periodNo: nextNo,
        label: `${toBnDigits(nextNo)}ম পিরিয়ড`,
        startTime: "০১:১৫",
        endTime: "০২:০০",
        isBreak: false,
      };
      return { ...curr, periods: [...curr.periods, newPeriod] };
    });
  }

  function updatePeriod(periodNo: number, patch: Partial<PeriodItem>) {
    upsertLocalRoutine((curr) => ({
      ...curr,
      periods: curr.periods.map((p) =>
        p.periodNo === periodNo ? { ...p, ...patch } : p
      ),
    }));
  }

  function removePeriod(periodNo: number) {
    if (activeRoutine.periods.length <= 1) return;
    upsertLocalRoutine((curr) => ({
      ...curr,
      periods: curr.periods.filter((p) => p.periodNo !== periodNo),
      entries: curr.entries.filter((e) => e.periodNo !== periodNo),
    }));
  }

  function handleSaveRoutine() {
    setFeedback(null);
    startTransition(async () => {
      const res = await saveClassRoutineAction({
        classId: selectedClassId,
        section: selectedSection,
        periods: activeRoutine.periods,
        entries: activeRoutine.entries,
      });
      setFeedback({
        type: res.success ? "success" : "error",
        text: res.message,
      });
    });
  }

  async function handleDownloadPdf() {
    if (!printRef.current) return;
    setIsExporting(true);
    try {
      await downloadElementAsAutoSizePdf(
        printRef.current,
        `ক্লাস-রুটিন-${selectedClassObj?.name ?? ""}-${selectedSection}`
      );
    } finally {
      setIsExporting(false);
    }
  }

  const editingConflict = editingCell
    ? findTeacherConflict(
        cellForm.teacherId,
        editingCell.day,
        editingCell.periodNo
      )
    : null;

  return (
    <div className="space-y-4">
      {/* কন্ট্রোল বার */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedClassId}
            onChange={(e) => {
              const nextId = e.target.value;
              setSelectedClassId(nextId);
              const nextSec =
                classes.find((c) => c.id === nextId)?.sections[0] ?? "ক";
              setSelectedSection(nextSec);
              setFeedback(null);
            }}
            className="h-10 rounded-xl border border-input bg-background px-3 text-sm font-semibold text-foreground focus:border-primary focus:outline-none"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={selectedSection}
            onChange={(e) => {
              setSelectedSection(e.target.value);
              setFeedback(null);
            }}
            className="h-10 rounded-xl border border-input bg-background px-3 text-sm font-medium text-foreground focus:border-primary focus:outline-none"
          >
            {(selectedClassObj?.sections ?? ["ক"]).map((sec) => (
              <option key={sec} value={sec}>
                শাখা: {sec}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowPeriodEditor((v) => !v)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-secondary cursor-pointer"
          >
            <Clock className="h-3.5 w-3.5 text-primary" />
            <span>পিরিয়ড ও সময়</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSaveRoutine}
            disabled={isPending}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-xs hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            {isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            <span>সংরক্ষণ</span>
          </button>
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
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:bg-secondary cursor-pointer"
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
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* পিরিয়ড ও সময় কাস্টমাইজার */}
      {showPeriodEditor && (
        <div className="no-print space-y-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-foreground">
              পিরিয়ড ও সময়সূচি সম্পাদনা
            </h3>
            <button
              type="button"
              onClick={addPeriod}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-semibold text-primary hover:bg-secondary cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>নতুন পিরিয়ড</span>
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {activeRoutine.periods.map((p) => (
              <div
                key={p.periodNo}
                className="flex flex-col gap-2 rounded-xl border border-border bg-background/60 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={p.label}
                    onChange={(e) =>
                      updatePeriod(p.periodNo, { label: e.target.value })
                    }
                    className="h-8 flex-1 rounded-lg border border-input bg-card px-2 text-xs font-semibold text-foreground"
                  />
                  <button
                    type="button"
                    onClick={() => removePeriod(p.periodNo)}
                    className="rounded p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex items-center gap-1.5 text-xs">
                  <input
                    type="text"
                    value={p.startTime}
                    onChange={(e) =>
                      updatePeriod(p.periodNo, { startTime: e.target.value })
                    }
                    className="h-8 w-20 rounded-lg border border-input bg-card px-2 text-center text-xs text-foreground"
                  />
                  <span>—</span>
                  <input
                    type="text"
                    value={p.endTime}
                    onChange={(e) =>
                      updatePeriod(p.periodNo, { endTime: e.target.value })
                    }
                    className="h-8 w-20 rounded-lg border border-input bg-card px-2 text-center text-xs text-foreground"
                  />
                  <label className="ml-auto inline-flex items-center gap-1 text-[11px] text-muted-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={p.isBreak}
                      onChange={(e) =>
                        updatePeriod(p.periodNo, { isBreak: e.target.checked })
                      }
                      className="h-3.5 w-3.5 rounded accent-primary"
                    />
                    <span>বিরতি</span>
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* প্রিন্ট-রেডি ক্লাস রুটিন শিট */}
      <div
        ref={printRef}
        className="rounded-2xl border border-border bg-white p-5 text-slate-900 shadow-xs print:rounded-none print:border-none print:p-[12mm] print:shadow-none"
      >
        {/* হেডার */}
        <div className="border-b-2 border-emerald-800 pb-3 text-center">
          <h2 className="font-bn-formal text-xl font-bold text-emerald-950 sm:text-2xl">
            {institution.nameBn}
          </h2>
          <p className="text-xs text-slate-600">{institution.address}</p>
          <div className="mt-2 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-emerald-800 px-4 py-0.5 text-xs font-bold text-emerald-900">
            <span>সাপ্তাহিক ক্লাস রুটিন</span>
            <span>•</span>
            <span>
              {selectedClassObj?.name} (শাখা: {selectedSection})
            </span>
            <span>•</span>
            <span>শিক্ষাবর্ষ: {institution.activeSession}</span>
          </div>
        </div>

        <p className="no-print mt-3 text-xs text-slate-500">
          যেকোনো ঘরে ক্লিক করে বিষয়, শিক্ষক ও কক্ষ নম্বর যুক্ত বা পরিবর্তন করুন।
        </p>

        {/* রুটিন টেবিল */}
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-center text-xs">
            <thead>
              <tr className="bg-emerald-50 font-bold text-emerald-950">
                <th className="w-24 border border-slate-400 px-2 py-2.5">
                  বার / সময়
                </th>
                {activeRoutine.periods.map((p) => (
                  <th
                    key={p.periodNo}
                    className={cn(
                      "border border-slate-400 px-2 py-2",
                      p.isBreak && "w-16 bg-amber-50 text-amber-900"
                    )}
                  >
                    <div>{p.label}</div>
                    <div className="mt-0.5 text-[10px] font-medium text-slate-600">
                      {p.startTime} – {p.endTime}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {WEEK_DAYS.map((day) => (
                <tr key={day}>
                  <td className="border border-slate-400 bg-slate-50 px-2 py-3 font-bold text-slate-900">
                    {day}
                  </td>
                  {activeRoutine.periods.map((p) => {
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

                    const entry = getEntry(day, p.periodNo);
                    const conflict = entry?.teacherId
                      ? findTeacherConflict(entry.teacherId, day, p.periodNo)
                      : null;

                    return (
                      <td
                        key={p.periodNo}
                        onClick={() => openCellModal(day, p.periodNo)}
                        className={cn(
                          "group cursor-pointer border border-slate-400 px-2 py-2.5 align-middle transition-colors hover:bg-emerald-50/60",
                          conflict && "bg-amber-50"
                        )}
                      >
                        {entry ? (
                          <div className="space-y-0.5">
                            <p className="font-bold text-slate-900">
                              {entry.subject || "—"}
                            </p>
                            {entry.teacherName && (
                              <p className="text-[11px] text-slate-600">
                                {entry.teacherName}
                              </p>
                            )}
                            {entry.room && (
                              <p className="text-[10px] font-medium text-emerald-700">
                                কক্ষ: {entry.room}
                              </p>
                            )}
                            {conflict && (
                              <p className="no-print mt-0.5 inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-700">
                                <AlertTriangle className="h-3 w-3" />
                                <span>{conflict}</span>
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="no-print inline-flex items-center gap-1 text-[11px] text-slate-300 group-hover:text-emerald-700">
                            <Pencil className="h-3 w-3" />
                            <span>যোগ</span>
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* স্বাক্ষর */}
        <div className="mt-12 flex items-end justify-between px-4 text-xs text-slate-700">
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

      {/* সেল এডিট মডাল */}
      {editingCell && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-base font-bold text-foreground">
                  ক্লাস নির্ধারণ করুন
                </h3>
                <p className="text-xs text-muted-foreground">
                  {editingCell.day} •{" "}
                  {
                    activeRoutine.periods.find(
                      (p) => p.periodNo === editingCell.periodNo
                    )?.label
                  }
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingCell(null)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {editingConflict && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  সতর্কতা: এই শিক্ষক একই সময়ে{" "}
                  <strong>{editingConflict}</strong>-এ নির্ধারিত আছেন।
                </span>
              </div>
            )}

            <form onSubmit={saveCell} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground">
                  বিষয়ের নাম *
                </label>
                <input
                  type="text"
                  value={cellForm.subject}
                  onChange={(e) =>
                    setCellForm({ ...cellForm, subject: e.target.value })
                  }
                  placeholder="যেমন: বাংলা / কুরআন মাজীদ / গণিত"
                  className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground">
                  শিক্ষক নির্বাচন করুন
                </label>
                <select
                  value={cellForm.teacherId}
                  onChange={(e) => {
                    const tid = e.target.value;
                    const tName =
                      teachers.find((t) => t.id === tid)?.name ?? "";
                    setCellForm({
                      ...cellForm,
                      teacherId: tid,
                      teacherName: tName,
                    });
                  }}
                  className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                >
                  <option value="">শিক্ষক নির্বাচন করুন (ঐচ্ছিক)</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.designation})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground">
                  কক্ষ নম্বর (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={cellForm.room}
                  onChange={(e) =>
                    setCellForm({ ...cellForm, room: e.target.value })
                  }
                  placeholder="যেমন: ১০১"
                  className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3.5">
                <button
                  type="button"
                  onClick={clearCell}
                  className="text-xs font-semibold text-destructive hover:underline cursor-pointer"
                >
                  ঘর খালি করুন
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingCell(null)}
                    className="h-9 rounded-lg border border-border bg-card px-3.5 text-xs font-medium text-foreground hover:bg-secondary cursor-pointer"
                  >
                    বাতিল
                  </button>
                  <button
                    type="submit"
                    className="h-9 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-90 cursor-pointer"
                  >
                    বসান
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
