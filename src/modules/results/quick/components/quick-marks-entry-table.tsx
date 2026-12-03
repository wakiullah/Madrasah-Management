"use client";

import { useRef, useState } from "react";
import {
  Plus,
  Trash2,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Keyboard,
  LayoutGrid,
  Table2,
  UserRound,
  Search,
  ChevronDown,
  ChevronUp,
  X,
  Download,
  Upload,
} from "lucide-react";
import { toBnDigits, cn } from "@/lib/utils";
import { computeStudentResult } from "../../grading";
import type { QuickExamItem, QuickStudentEntry } from "../quick-result.service";

interface QuickMarksEntryTableProps {
  exam: QuickExamItem;
  entries: QuickStudentEntry[];
  onAddRow: (focusName?: boolean) => void;
  onUpdateRow: (
    rowId: string,
    patch: Partial<Omit<QuickStudentEntry, "id" | "quickExamId">>
  ) => void;
  onUpdateMark: (
    rowId: string,
    subjectName: string,
    patch: { obtained?: number; isAbsent?: boolean }
  ) => void;
  onDeleteRow: (rowId: string) => void;
  onImportEntries: (entries: QuickStudentEntry[]) => void;
  onSaveAll: () => void;
  isPending: boolean;
  hasUnsavedChanges: boolean;
  saveFeedback: { type: "success" | "error"; text: string } | null;
}

const NO_SPINNER_CLASS =
  "[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none";

function toEnDigits(str: string): string {
  const bn = "০১২৩৪৫৬৭৮৯";
  return str.replace(/[০-৯]/g, (d) => String(bn.indexOf(d)));
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function QuickMarksEntryTable({
  exam,
  entries,
  onAddRow,
  onUpdateRow,
  onUpdateMark,
  onDeleteRow,
  onImportEntries,
  onSaveAll,
  isPending,
  hasUnsavedChanges,
  saveFeedback,
}: QuickMarksEntryTableProps) {
  const [viewMode, setViewMode] = useState<"cards" | "table">("table");
  const [searchQuery, setSearchQuery] = useState("");
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const nameRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const markRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const filteredEntries = entries.filter((row) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      row.studentName.toLowerCase().includes(q) ||
      String(row.roll).includes(q) ||
      toBnDigits(row.roll).includes(q)
    );
  });

  const allCollapsed =
    filteredEntries.length > 0 &&
    filteredEntries.every((row) => collapsedIds[row.id]);

  function toggleCollapse(rowId: string) {
    setCollapsedIds((prev) => ({
      ...prev,
      [rowId]: !prev[rowId],
    }));
  }

  function toggleCollapseAll() {
    if (allCollapsed) {
      setCollapsedIds({});
    } else {
      const next: Record<string, boolean> = {};
      for (const row of filteredEntries) {
        next[row.id] = true;
      }
      setCollapsedIds(next);
    }
  }

  function focusSubjectInput(rowId: string, startIdx: number): boolean {
    for (let i = startIdx; i < exam.subjects.length; i++) {
      const el = markRefs.current[`${rowId}__${i}`];
      if (el && !el.disabled) {
        el.focus();
        el.select();
        return true;
      }
    }
    return false;
  }

  function handleSubjectEnter(rowIdx: number, rowId: string, subIdx: number) {
    const moved = focusSubjectInput(rowId, subIdx + 1);
    if (moved) return;

    // সর্বশেষ বিষয়ে এন্টার দিলে পরের সারি থাকলে সেখানে যাবে, নইলে নতুন সারি তৈরি করবে
    const nextRow = filteredEntries[rowIdx + 1];
    if (nextRow) {
      setCollapsedIds((prev) => ({ ...prev, [nextRow.id]: false }));
      setTimeout(() => {
        const nextName = nameRefs.current[nextRow.id];
        if (nextName) {
          nextName.focus();
          nextName.select();
        }
      }, 20);
    } else {
      handleAddAndFocus();
    }
  }

  function handleDownloadSampleCsv() {
    const headers = [
      "রোল",
      "শিক্ষার্থীর নাম",
      "পিতার নাম",
      ...exam.subjects.map((s) => s.name),
    ];
    const sampleRow = [
      "1",
      "নমুনা শিক্ষার্থী",
      "পিতার নাম",
      ...exam.subjects.map(() => "80"),
    ];
    const csv = "\uFEFF" + [headers, sampleRow].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${exam.className} - নমুনা ফরম্যাট.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const text = (await file.text()).replace(/^\uFEFF/, "");
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    if (lines.length < 2) return;

    const headerCells = parseCsvLine(lines[0]);
    const subjectIndexMap = new Map<string, number>();
    exam.subjects.forEach((sub, idx) => {
      const foundIdx = headerCells.findIndex(
        (h) => h === sub.name || h.startsWith(`${sub.name} (`)
      );
      subjectIndexMap.set(sub.name, foundIdx >= 0 ? foundIdx : 3 + idx);
    });

    const imported: QuickStudentEntry[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cells = parseCsvLine(lines[i]);
      const rollNum = Math.max(1, Number(toEnDigits(cells[0] || "")) || i);
      const studentName = (cells[1] || "").trim();
      if (!studentName) continue;
      const fatherName = (cells[2] || "").trim();

      const marks = exam.subjects.map((sub) => {
        const colIdx = subjectIndexMap.get(sub.name) ?? -1;
        const rawVal = colIdx >= 0 ? (cells[colIdx] || "").trim() : "0";
        const isAbsent =
          rawVal === "অনু" ||
          rawVal === "অনুপস্থিত" ||
          rawVal.toLowerCase() === "abs" ||
          rawVal.toLowerCase() === "absent";
        const num = isAbsent
          ? 0
          : Math.max(0, Math.min(sub.fullMarks, Number(toEnDigits(rawVal)) || 0));
        return {
          subjectName: sub.name,
          obtained: num,
          isAbsent,
        };
      });

      imported.push({
        id: `temp-${Date.now()}-${i}`,
        quickExamId: exam.id,
        roll: rollNum,
        studentName,
        fatherName,
        section: "",
        marks,
      });
    }

    if (imported.length > 0) {
      onImportEntries(imported);
    }
  }

  function handleAddAndFocus() {
    if (searchQuery) setSearchQuery("");
    onAddRow(true);
    setTimeout(() => {
      const keys = Object.keys(nameRefs.current);
      const lastKey = keys[keys.length - 1];
      if (lastKey) {
        nameRefs.current[lastKey]?.focus();
      }
    }, 30);
  }

  return (
    <div className="space-y-4 pb-16">
      {/* টপ কন্ট্রোল বার */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* সার্চ বক্স */}
          <div className="relative w-full lg:max-w-xs">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="নাম বা রোল দিয়ে খুঁজুন..."
              className="h-9 w-full rounded-lg border border-input bg-background pr-8 pl-9 text-xs font-medium focus:border-primary focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute top-2 right-2 rounded p-0.5 text-muted-foreground hover:text-foreground cursor-pointer"
                aria-label="সার্চ মুছুন"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* ভিউ মোড সুইচার */}
            <div className="inline-flex rounded-lg bg-secondary p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                  viewMode === "table"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Table2 className="h-3.5 w-3.5" />
                <span>টেবিল ভিউ</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                  viewMode === "cards"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>কার্ড ভিউ</span>
              </button>
            </div>

            {viewMode === "cards" && filteredEntries.length > 0 && (
              <button
                type="button"
                onClick={toggleCollapseAll}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-secondary cursor-pointer"
              >
                {allCollapsed ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronUp className="h-3.5 w-3.5" />
                )}
                <span>{allCollapsed ? "সব খুলুন" : "সব গুটিয়ে রাখুন"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadSampleCsv}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-secondary cursor-pointer"
              title="এক্সেল/CSV নমুনা ফরম্যাট ডাউনলোড করুন"
            >
              <Download className="h-3.5 w-3.5 text-primary" />
              <span>নমুনা CSV</span>
            </button>

            <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-secondary">
              <Upload className="h-3.5 w-3.5 text-primary" />
              <span>CSV ইমপোর্ট</span>
              <input
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={handleCsvUpload}
              />
            </label>

            <button
              type="button"
              onClick={handleAddAndFocus}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-3.5 text-xs font-semibold text-primary hover:bg-primary/20 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>নতুন শিক্ষার্থী</span>
            </button>

            <button
              type="button"
              onClick={onSaveAll}
              disabled={isPending || entries.length === 0}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-xs hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>
                {hasUnsavedChanges ? "সব সংরক্ষণ করুন *" : "সব সংরক্ষণ করুন"}
              </span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <Keyboard className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span>
            নাম্বার লিখে{" "}
            <kbd className="rounded border border-border bg-secondary px-1.5 py-0.5 text-[10px] font-semibold">
              Enter
            </kbd>{" "}
            চাপলে পরের ঘরে এবং শেষ বিষয়ে চাপলে নতুন সারি তৈরি হবে।
          </span>
        </div>
      </div>

      {saveFeedback && (
        <div
          className={cn(
            "flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium",
            saveFeedback.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
              : "border-destructive/30 bg-destructive/10 text-destructive"
          )}
        >
          {saveFeedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{saveFeedback.text}</span>
        </div>
      )}

      {entries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-4 py-12 text-center text-sm text-muted-foreground">
          এখনো কোনো শিক্ষার্থী যোগ করা হয়নি। &ldquo;নতুন শিক্ষার্থী&rdquo;
          বাটনে ক্লিক করে নাম, রোল ও নম্বর এন্ট্রি শুরু করুন।
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          &ldquo;{searchQuery}&rdquo; অনুযায়ী কোনো শিক্ষার্থী পাওয়া যায়নি।
        </div>
      ) : viewMode === "cards" ? (
        /* কার্ড ভিউ: কলাপ্স/এক্সপ্যান্ড সুবিধাসহ */
        <div className="space-y-3">
          {filteredEntries.map((row, idx) => {
            const isCollapsed = Boolean(collapsedIds[row.id]);
            const computed = computeStudentResult(
              {
                id: row.id,
                roll: row.roll,
                name: row.studentName || "নামহীন",
                fatherName: row.fatherName,
                section: row.section,
              },
              exam.subjects,
              row.marks
            );

            return (
              <div
                key={row.id}
                className="rounded-2xl border border-border bg-card p-3.5 shadow-xs transition-colors hover:border-primary/30 sm:p-4"
              >
                {/* কার্ড হেডার: রোল, নাম, পিতার নাম ও লাইভ ফলাফল */}
                <div
                  className={cn(
                    "flex flex-wrap items-center gap-2.5 sm:gap-3",
                    !isCollapsed && "border-b border-border/70 pb-3"
                  )}
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-bold text-muted-foreground">
                    {toBnDigits(idx + 1)}
                  </div>

                  {isCollapsed ? (
                    <button
                      type="button"
                      onClick={() => toggleCollapse(row.id)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                    >
                      <span className="inline-flex h-7 min-w-9 items-center justify-center rounded-md bg-secondary/70 px-2 text-xs font-bold text-foreground">
                        রোল {toBnDigits(row.roll)}
                      </span>
                      <span className="truncate text-sm font-semibold text-foreground">
                        {row.studentName || "নামহীন শিক্ষার্থী"}
                      </span>
                    </button>
                  ) : (
                    <>
                      <div className="w-20 sm:w-24">
                        <label className="mb-1 block text-[10px] font-semibold text-muted-foreground">
                          রোল *
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={row.roll}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) =>
                            onUpdateRow(row.id, {
                              roll: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className={cn(
                            "h-9 w-full rounded-lg border border-input bg-background px-2 text-center text-xs font-bold focus:border-primary focus:outline-none",
                            NO_SPINNER_CLASS
                          )}
                        />
                      </div>

                      <div className="min-w-[160px] flex-1">
                        <label className="mb-1 block text-[10px] font-semibold text-muted-foreground">
                          শিক্ষার্থীর নাম *
                        </label>
                        <div className="relative">
                          <UserRound className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground/60" />
                          <input
                            ref={(el) => {
                              nameRefs.current[row.id] = el;
                            }}
                            type="text"
                            value={row.studentName}
                            onChange={(e) =>
                              onUpdateRow(row.id, { studentName: e.target.value })
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                focusSubjectInput(row.id, 0);
                              }
                            }}
                            placeholder="শিক্ষার্থীর পুরো নাম লিখুন"
                            className="h-9 w-full rounded-lg border border-input bg-background pr-3 pl-8 text-xs font-medium focus:border-primary focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="min-w-[140px] flex-1">
                        <label className="mb-1 block text-[10px] font-semibold text-muted-foreground">
                          পিতার নাম (ঐচ্ছিক)
                        </label>
                        <input
                          type="text"
                          value={row.fatherName}
                          onChange={(e) =>
                            onUpdateRow(row.id, { fatherName: e.target.value })
                          }
                          placeholder="পিতার নাম"
                          className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs focus:border-primary focus:outline-none"
                        />
                      </div>
                    </>
                  )}

                  {/* লাইভ সামারি ব্যাজ + কলাপ্স + ডিলিট */}
                  <div
                    className={cn(
                      "ml-auto flex items-center gap-2",
                      !isCollapsed && "pt-3 sm:pt-4"
                    )}
                  >
                    <div className="rounded-xl border border-border bg-secondary/40 px-2.5 py-1 text-right sm:px-3 sm:py-1.5">
                      <div className="text-[11px] font-bold text-foreground sm:text-xs">
                        মোট: {toBnDigits(computed.totalObtained)} /{" "}
                        {toBnDigits(computed.totalFullMarks)}
                      </div>
                      <div
                        className={cn(
                          "text-[10px] font-semibold sm:text-[11px]",
                          computed.isPassed
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-muted-foreground"
                        )}
                      >
                        GPA {toBnDigits(computed.gpa.toFixed(2))} (
                        {computed.letterGrade}) • {toBnDigits(computed.percentage)}
                        %
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleCollapse(row.id)}
                      className="rounded-lg border border-border p-2 text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
                      title={isCollapsed ? "বিস্তারিত দেখুন" : "গুটিয়ে রাখুন"}
                    >
                      {isCollapsed ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronUp className="h-4 w-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteRow(row.id)}
                      className="rounded-lg border border-transparent p-2 text-muted-foreground hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                      title="এই শিক্ষার্থী মুছুন"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* বিষয়ভিত্তিক নম্বরের গ্রিড (কলাপ্স করা না থাকলে দেখাবে) */}
                {!isCollapsed && (
                  <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {exam.subjects.map((sub, subIdx) => {
                    const mark = row.marks.find(
                      (m) => m.subjectName === sub.name
                    ) ?? {
                      subjectName: sub.name,
                      obtained: 0,
                      isAbsent: false,
                    };
                    const isLastSub = subIdx === exam.subjects.length - 1;
                    const showFailHint =
                      !mark.isAbsent &&
                      mark.obtained > 0 &&
                      mark.obtained < sub.passMarks;

                    return (
                      <div
                        key={sub.name}
                        className={cn(
                          "rounded-xl border p-2.5 transition-colors",
                          mark.isAbsent
                            ? "border-border/60 bg-secondary/30 opacity-75"
                            : showFailHint
                              ? "border-destructive/40 bg-destructive/5"
                              : "border-border bg-background"
                        )}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <span className="line-clamp-1 text-[11px] font-semibold text-foreground" title={sub.name}>
                            {sub.name}
                          </span>
                          <span className="shrink-0 text-[10px] text-muted-foreground">
                            /{toBnDigits(sub.fullMarks)}
                          </span>
                        </div>
                        {(sub.groupName || sub.isOptional) && (
                          <div className="mt-0.5 flex flex-wrap gap-1">
                            {sub.groupName && (
                              <span className="rounded bg-primary/10 px-1 py-0.2 text-[9px] font-medium text-primary">
                                {sub.groupName}
                              </span>
                            )}
                            {sub.isOptional && (
                              <span className="rounded bg-amber-500/15 px-1 py-0.2 text-[9px] font-medium text-amber-700 dark:text-amber-400">
                                ৪র্থ
                              </span>
                            )}
                          </div>
                        )}

                        <div className="mt-1.5 flex items-center gap-2">
                          <input
                            ref={(el) => {
                              markRefs.current[`${row.id}__${subIdx}`] = el;
                            }}
                            type="number"
                            min={0}
                            max={sub.fullMarks}
                            disabled={mark.isAbsent}
                            value={mark.isAbsent ? "" : mark.obtained}
                            placeholder="০"
                            onFocus={(e) => e.target.select()}
                            onChange={(e) =>
                              onUpdateMark(row.id, sub.name, {
                                obtained: Math.max(
                                  0,
                                  Math.min(
                                    sub.fullMarks,
                                    Number(e.target.value) || 0
                                  )
                                ),
                              })
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleSubjectEnter(idx, row.id, subIdx);
                              }
                            }}
                            className={cn(
                              "h-8 w-full rounded-lg border bg-card px-2 text-center text-sm font-bold focus:border-primary focus:outline-none disabled:opacity-40",
                              showFailHint
                                ? "border-destructive/50 text-destructive"
                                : "border-input text-foreground",
                              NO_SPINNER_CLASS
                            )}
                          />

                          <label
                            className="inline-flex shrink-0 cursor-pointer items-center gap-1 text-[10px] font-medium text-muted-foreground"
                            title="অনুপস্থিত"
                          >
                            <input
                              type="checkbox"
                              checked={mark.isAbsent}
                              onChange={(e) =>
                                onUpdateMark(row.id, sub.name, {
                                  isAbsent: e.target.checked,
                                })
                              }
                              className="h-3.5 w-3.5 rounded border-input accent-primary"
                            />
                            <span>অনু</span>
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* টেবিল ভিউ: স্টিকি রোল ও নাম কলামসহ */
        <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-xs">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-secondary/60 text-muted-foreground">
                <th className="w-[56px] min-w-[56px] bg-secondary/95 px-2 py-3 text-center font-semibold md:sticky md:left-0 md:z-20 md:w-[76px] md:min-w-[76px] md:px-2.5 md:backdrop-blur-xs">
                  রোল *
                </th>
                <th className="min-w-[135px] border-r border-border bg-secondary/95 px-2.5 py-3 font-semibold md:sticky md:left-[76px] md:z-20 md:min-w-[180px] md:px-3 md:backdrop-blur-xs">
                  শিক্ষার্থীর নাম *
                </th>
                <th className="min-w-[120px] px-2.5 py-3 font-semibold md:min-w-[140px] md:px-3">
                  পিতার নাম (ঐচ্ছিক)
                </th>
                {exam.subjects.map((sub) => (
                  <th
                    key={sub.name}
                    className="min-w-[88px] px-2 py-3 text-center font-semibold md:min-w-[105px] md:px-2.5"
                  >
                    <div className="truncate max-w-[120px] mx-auto" title={sub.name}>
                      {sub.name}
                    </div>
                    <div className="text-[10px] font-normal text-muted-foreground">
                      পূর্ণ: {toBnDigits(sub.fullMarks)} | পাস:{" "}
                      {toBnDigits(sub.passMarks)}
                    </div>
                    {(sub.groupName || sub.isOptional) && (
                      <div className="mt-0.5 flex justify-center gap-1">
                        {sub.groupName && (
                          <span className="rounded bg-primary/10 px-1 text-[9px] font-medium text-primary">
                            {sub.groupName}
                          </span>
                        )}
                        {sub.isOptional && (
                          <span className="rounded bg-amber-500/15 px-1 text-[9px] font-medium text-amber-700 dark:text-amber-400">
                            ৪র্থ বিষয়
                          </span>
                        )}
                      </div>
                    )}
                  </th>
                ))}
                <th className="min-w-[115px] px-3 py-3 text-center font-semibold">
                  মোট / জিপিএ
                </th>
                <th className="w-12 px-2 py-3 text-center font-semibold">
                  মুছুন
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {filteredEntries.map((row, rowIdx) => {
                const computed = computeStudentResult(
                  {
                    id: row.id,
                    roll: row.roll,
                    name: row.studentName || "নামহীন",
                    fatherName: row.fatherName,
                    section: row.section,
                  },
                  exam.subjects,
                  row.marks
                );

                return (
                  <tr
                    key={row.id}
                    className="group transition-colors hover:bg-secondary/20"
                  >
                    <td className="bg-card px-2 py-2.5 group-hover:bg-secondary/20 md:sticky md:left-0 md:z-10 md:px-2.5">
                      <input
                        type="number"
                        min={1}
                        value={row.roll}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) =>
                          onUpdateRow(row.id, {
                            roll: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className={cn(
                          "h-9 w-full rounded-lg border border-input bg-background px-1.5 text-center text-xs font-bold focus:border-primary focus:outline-none md:px-2",
                          NO_SPINNER_CLASS
                        )}
                      />
                    </td>

                    <td className="border-r border-border bg-card px-2.5 py-2.5 group-hover:bg-secondary/20 md:sticky md:left-[76px] md:z-10 md:px-3">
                      <input
                        ref={(el) => {
                          nameRefs.current[row.id] = el;
                        }}
                        type="text"
                        value={row.studentName}
                        onChange={(e) =>
                          onUpdateRow(row.id, { studentName: e.target.value })
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            focusSubjectInput(row.id, 0);
                          }
                        }}
                        placeholder="শিক্ষার্থীর নাম"
                        className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs font-medium focus:border-primary focus:outline-none"
                      />
                    </td>

                    <td className="px-3 py-2.5">
                      <input
                        type="text"
                        value={row.fatherName}
                        onChange={(e) =>
                          onUpdateRow(row.id, { fatherName: e.target.value })
                        }
                        placeholder="পিতার নাম"
                        className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs focus:border-primary focus:outline-none"
                      />
                    </td>

                    {exam.subjects.map((sub, subIdx) => {
                      const mark = row.marks.find(
                        (m) => m.subjectName === sub.name
                      ) ?? {
                        subjectName: sub.name,
                        obtained: 0,
                        isAbsent: false,
                      };
                      const isLastSub = subIdx === exam.subjects.length - 1;
                      const showFailHint =
                        !mark.isAbsent &&
                        mark.obtained > 0 &&
                        mark.obtained < sub.passMarks;

                      return (
                        <td key={sub.name} className="px-2 py-2.5">
                          <div className="flex flex-col items-center gap-1">
                            <input
                              ref={(el) => {
                                markRefs.current[`${row.id}__${subIdx}`] = el;
                              }}
                              type="number"
                              min={0}
                              max={sub.fullMarks}
                              disabled={mark.isAbsent}
                              value={mark.isAbsent ? "" : mark.obtained}
                              placeholder="০"
                              onFocus={(e) => e.target.select()}
                              onChange={(e) =>
                                onUpdateMark(row.id, sub.name, {
                                  obtained: Math.max(
                                    0,
                                    Math.min(
                                      sub.fullMarks,
                                      Number(e.target.value) || 0
                                    )
                                  ),
                                })
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleSubjectEnter(rowIdx, row.id, subIdx);
                                }
                              }}
                              className={cn(
                                "h-9 w-16 rounded-lg border bg-background px-1.5 text-center text-xs font-bold focus:border-primary focus:outline-none disabled:opacity-40 md:w-20 md:px-2",
                                showFailHint
                                  ? "border-destructive/60 text-destructive"
                                  : "border-input text-foreground",
                                NO_SPINNER_CLASS
                              )}
                            />
                            <label className="inline-flex cursor-pointer items-center gap-1 text-[10px] text-muted-foreground">
                              <input
                                type="checkbox"
                                checked={mark.isAbsent}
                                onChange={(e) =>
                                  onUpdateMark(row.id, sub.name, {
                                    isAbsent: e.target.checked,
                                  })
                                }
                                className="h-3 w-3 rounded border-input accent-primary"
                              />
                              <span>অনু</span>
                            </label>
                          </div>
                        </td>
                      );
                    })}

                    <td className="px-3 py-2.5 text-center">
                      <div className="font-bold text-foreground">
                        {toBnDigits(computed.totalObtained)} /{" "}
                        {toBnDigits(computed.totalFullMarks)}
                      </div>
                      <div
                        className={cn(
                          "mt-0.5 text-[11px] font-semibold",
                          computed.isPassed
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-muted-foreground"
                        )}
                      >
                        {computed.letterGrade} ({toBnDigits(computed.gpa.toFixed(2))})
                      </div>
                    </td>

                    <td className="px-2 py-2.5 text-center">
                      <button
                        type="button"
                        onClick={() => onDeleteRow(row.id)}
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                        title="এই শিক্ষার্থী মুছুন"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {entries.length > 0 && (
        <div className="flex justify-start">
          <button
            type="button"
            onClick={handleAddAndFocus}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-dashed border-primary/50 bg-primary/5 px-4 text-xs font-semibold text-primary hover:bg-primary/10 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>আরও একজন শিক্ষার্থী যোগ করুন</span>
          </button>
        </div>
      )}
    </div>
  );
}
