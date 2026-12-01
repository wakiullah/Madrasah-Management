"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Plus,
  Trash2,
  ClipboardEdit,
  Table2,
  FileSpreadsheet,
  Zap,
  Award,
  Calculator,
  Pencil,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  computeStudentResult,
  rankClassResults,
  type ResultType,
} from "../../grading";
import type { ExamItem } from "../../result.service";
import { CombinedResultSheet } from "../../components/combined-result-sheet";
import { IndividualMarksheet } from "../../components/individual-marksheet";
import {
  deleteQuickExamAction,
  deleteQuickResultEntryAction,
  saveQuickResultsAction,
} from "../quick-result.actions";
import type {
  QuickExamItem,
  QuickResultsWorkspaceData,
  QuickStudentEntry,
} from "../quick-result.service";
import { CreateQuickExamModal } from "./create-quick-exam-modal";
import { QuickMarksEntryTable } from "./quick-marks-entry-table";

type ActiveTab = "entry" | "combined" | "individual";

export function QuickResultsWorkspace({
  data,
}: {
  data: QuickResultsWorkspaceData;
}) {
  const [exams, setExams] = useState<QuickExamItem[]>(data.exams);
  const [entriesByExam, setEntriesByExam] = useState<
    Record<string, QuickStudentEntry[]>
  >(data.entriesByExam);
  const [selectedClassFilter, setSelectedClassFilter] = useState("ALL");
  const [selectedExamId, setSelectedExamId] = useState<string>(
    data.exams[0]?.id ?? ""
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>("entry");
  const [resultModeOverride, setResultModeOverride] =
    useState<ResultType | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<QuickExamItem | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const availableClasses = useMemo(() => {
    return Array.from(new Set(exams.map((e) => e.className)));
  }, [exams]);

  const filteredExams = useMemo(() => {
    if (selectedClassFilter === "ALL") return exams;
    return exams.filter((e) => e.className === selectedClassFilter);
  }, [exams, selectedClassFilter]);

  const activeExam = useMemo(() => {
    return (
      filteredExams.find((e) => e.id === selectedExamId) ??
      filteredExams[0] ??
      null
    );
  }, [filteredExams, selectedExamId]);

  const activeResultMode: ResultType =
    resultModeOverride ?? activeExam?.resultType ?? "GRADE";

  const activeEntries = useMemo(() => {
    if (!activeExam) return [];
    return entriesByExam[activeExam.id] ?? [];
  }, [activeExam, entriesByExam]);

  const computedResults = useMemo(() => {
    if (!activeExam) return [];
    const raw = activeEntries.map((entry) =>
      computeStudentResult(
        {
          id: entry.id,
          roll: entry.roll,
          name: entry.studentName || "নামহীন",
          fatherName: entry.fatherName,
          section: entry.section || "—",
        },
        activeExam.subjects,
        entry.marks
      )
    );
    return rankClassResults(raw, activeResultMode);
  }, [activeExam, activeEntries, activeResultMode]);

  const sheetExamItem: ExamItem | null = useMemo(() => {
    if (!activeExam) return null;
    return {
      id: activeExam.id,
      classId: activeExam.className,
      className: activeExam.className,
      name: activeExam.name,
      resultType: activeResultMode,
      subjects: activeExam.subjects,
      examDate: activeExam.examDate,
    };
  }, [activeExam, activeResultMode]);

  function handleAddRow() {
    if (!activeExam) return;
    setSaveFeedback(null);
    setHasUnsavedChanges(true);

    setEntriesByExam((prev) => {
      const current = prev[activeExam.id] ?? [];
      const maxRoll = current.reduce((max, r) => Math.max(max, r.roll), 0);
      const newRow: QuickStudentEntry = {
        id: `temp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        quickExamId: activeExam.id,
        roll: maxRoll + 1,
        studentName: "",
        fatherName: "",
        section: "",
        marks: activeExam.subjects.map((s) => ({
          subjectName: s.name,
          obtained: 0,
          isAbsent: false,
        })),
      };
      return {
        ...prev,
        [activeExam.id]: [...current, newRow],
      };
    });
  }

  function handleUpdateRow(
    rowId: string,
    patch: Partial<Omit<QuickStudentEntry, "id" | "quickExamId">>
  ) {
    if (!activeExam) return;
    setSaveFeedback(null);
    setHasUnsavedChanges(true);

    setEntriesByExam((prev) => {
      const current = prev[activeExam.id] ?? [];
      return {
        ...prev,
        [activeExam.id]: current.map((row) =>
          row.id === rowId ? { ...row, ...patch } : row
        ),
      };
    });
  }

  function handleUpdateMark(
    rowId: string,
    subjectName: string,
    patch: { obtained?: number; isAbsent?: boolean }
  ) {
    if (!activeExam) return;
    setSaveFeedback(null);
    setHasUnsavedChanges(true);

    setEntriesByExam((prev) => {
      const current = prev[activeExam.id] ?? [];
      return {
        ...prev,
        [activeExam.id]: current.map((row) => {
          if (row.id !== rowId) return row;
          const existingIdx = row.marks.findIndex(
            (m) => m.subjectName === subjectName
          );
          const nextMarks = [...row.marks];
          if (existingIdx >= 0) {
            nextMarks[existingIdx] = { ...nextMarks[existingIdx], ...patch };
          } else {
            nextMarks.push({
              subjectName,
              obtained: patch.obtained ?? 0,
              isAbsent: patch.isAbsent ?? false,
            });
          }
          return { ...row, marks: nextMarks };
        }),
      };
    });
  }

  function handleDeleteRow(rowId: string) {
    if (!activeExam) return;
    const isSavedInDb = !rowId.startsWith("temp-") && !rowId.startsWith("qentry-");

    setEntriesByExam((prev) => ({
      ...prev,
      [activeExam.id]: (prev[activeExam.id] ?? []).filter(
        (r) => r.id !== rowId
      ),
    }));

    if (isSavedInDb) {
      startTransition(async () => {
        const res = await deleteQuickResultEntryAction(rowId);
        setSaveFeedback({
          type: res.success ? "success" : "error",
          text: res.message,
        });
      });
    }
  }

  function handleSaveAll() {
    if (!activeExam) return;
    const currentEntries = entriesByExam[activeExam.id] ?? [];
    if (currentEntries.length === 0) return;

    const emptyName = currentEntries.find((e) => !e.studentName.trim());
    if (emptyName) {
      setSaveFeedback({
        type: "error",
        text: `রোল ${emptyName.roll}-এর শিক্ষার্থীর নাম লিখুন।`,
      });
      return;
    }

    startTransition(async () => {
      const res = await saveQuickResultsAction({
        quickExamId: activeExam.id,
        subjects: activeExam.subjects,
        entries: currentEntries.map((e) => ({
          id: e.id.startsWith("temp-") ? undefined : e.id,
          roll: e.roll,
          studentName: e.studentName.trim(),
          fatherName: e.fatherName.trim(),
          section: e.section.trim(),
          marks: e.marks,
        })),
      });

      if (res.success && res.entries) {
        setHasUnsavedChanges(false);
        setEntriesByExam((prev) => ({
          ...prev,
          [activeExam.id]: res.entries!,
        }));
      }

      setSaveFeedback({
        type: res.success ? "success" : "error",
        text: res.message,
      });
    });
  }

  function handleDeleteExam() {
    if (!activeExam) return;
    if (
      !window.confirm(
        `আপনি কি "${activeExam.name}" (${activeExam.className}) এবং এর সকল ফলাফল মুছে ফেলতে চান?`
      )
    ) {
      return;
    }

    const deletingId = activeExam.id;
    startTransition(async () => {
      const res = await deleteQuickExamAction(deletingId);
      if (res.success) {
        setExams((prev) => prev.filter((e) => e.id !== deletingId));
        setEntriesByExam((prev) => {
          const copy = { ...prev };
          delete copy[deletingId];
          return copy;
        });
        setSelectedExamId("");
        setSaveFeedback(null);
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* হেডার (প্রিন্টে দেখাবে না) */}
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Zap className="h-4 w-4" />
            </span>
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              কুইক রেজাল্ট
            </h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            শিক্ষার্থী আগে যুক্ত না করেই সরাসরি নাম, রোল ও নম্বর দিয়ে দ্রুত ফলাফল ও মার্কশিট তৈরি করুন।
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingExam(null);
            setIsCreateModalOpen(true);
          }}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-xs hover:opacity-90 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>নতুন কুইক পরীক্ষা</span>
        </button>
      </div>

      {/* পরীক্ষা নির্বাচন ও ফিল্টার বার */}
      <div className="no-print flex flex-col gap-3 rounded-2xl border border-border bg-card p-3.5 sm:flex-row sm:flex-wrap sm:items-end sm:p-4">
        <div className="w-full sm:min-w-[170px] sm:flex-1 sm:max-w-[220px]">
          <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
            শ্রেণি ফিল্টার
          </label>
          <select
            value={selectedClassFilter}
            onChange={(e) => {
              setSelectedClassFilter(e.target.value);
              setSelectedExamId("");
              setResultModeOverride(null);
            }}
            className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium focus:border-primary focus:outline-none"
          >
            <option value="ALL">সকল শ্রেণি</option>
            {availableClasses.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>
        </div>

        <div className="w-full sm:min-w-[220px] sm:flex-[2]">
          <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
            কুইক পরীক্ষা নির্বাচন করুন
          </label>
          <select
            value={activeExam?.id ?? ""}
            onChange={(e) => {
              setSelectedExamId(e.target.value);
              setSelectedStudentId("");
              setResultModeOverride(null);
              setSaveFeedback(null);
              setHasUnsavedChanges(false);
            }}
            className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium focus:border-primary focus:outline-none"
          >
            {filteredExams.length === 0 ? (
              <option value="">কোনো কুইক পরীক্ষা নেই</option>
            ) : (
              filteredExams.map((exam) => (
                <option key={exam.id} value={exam.id}>
                  {exam.className} — {exam.name}
                  {exam.examDate ? ` (${exam.examDate})` : ""}
                </option>
              ))
            )}
          </select>
        </div>

        {activeExam && (
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <button
              type="button"
              onClick={() => {
                setEditingExam(activeExam);
                setIsCreateModalOpen(true);
              }}
              disabled={isPending}
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-secondary sm:flex-none cursor-pointer"
              title="পরীক্ষা ও বিষয় সম্পাদনা করুন"
            >
              <Pencil className="h-3.5 w-3.5 text-primary" />
              <span>সম্পাদনা / বিষয়</span>
            </button>
            <button
              type="button"
              onClick={handleDeleteExam}
              disabled={isPending}
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3 text-xs font-semibold text-destructive hover:bg-destructive/20 sm:flex-none cursor-pointer"
              title="পরীক্ষা মুছুন"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>পরীক্ষা মুছুন</span>
            </button>
          </div>
        )}
      </div>

      {!activeExam || !sheetExamItem ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-6 text-center sm:p-12">
          <Zap className="mx-auto h-10 w-10 text-muted-foreground/50" />
          <h3 className="mt-3 text-base font-semibold text-foreground">
            কোনো কুইক পরীক্ষা পাওয়া যায়নি
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            শুরু করতে &ldquo;নতুন কুইক পরীক্ষা&rdquo; বাটনে ক্লিক করে শ্রেণি ও বিষয় যুক্ত করুন।
          </p>
        </div>
      ) : (
        <>
          {/* ট্যাব সুইচার ও মেধাক্রম মোড */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap rounded-xl bg-secondary p-1">
              <button
                type="button"
                onClick={() => setActiveTab("entry")}
                className={cn(
                  "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer",
                  activeTab === "entry"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <ClipboardEdit className="h-4 w-4" />
                <span>দ্রুত নম্বর এন্ট্রি</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("combined")}
                className={cn(
                  "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer",
                  activeTab === "combined"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Table2 className="h-4 w-4" />
                <span>সম্মিলিত ফলাফল ও মেধাক্রম</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("individual")}
                className={cn(
                  "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer",
                  activeTab === "individual"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <FileSpreadsheet className="h-4 w-4" />
                <span>একক মার্কশিট</span>
              </button>
            </div>

            {activeTab !== "entry" && (
              <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-1.5">
                <span className="text-[11px] font-semibold text-muted-foreground">
                  ফলাফল ও মেধাক্রম:
                </span>
                <button
                  type="button"
                  onClick={() => setResultModeOverride("GRADE")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer",
                    activeResultMode === "GRADE"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-secondary"
                  )}
                >
                  <Award className="h-3.5 w-3.5" />
                  <span>জিপিএ-৫ ভিত্তিক</span>
                </button>
                <button
                  type="button"
                  onClick={() => setResultModeOverride("NON_GRADE")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer",
                    activeResultMode === "NON_GRADE"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-secondary"
                  )}
                >
                  <Calculator className="h-3.5 w-3.5" />
                  <span>মোট নম্বর ভিত্তিক</span>
                </button>
              </div>
            )}
          </div>

          {activeTab === "entry" && (
            <QuickMarksEntryTable
              exam={activeExam}
              entries={activeEntries}
              onAddRow={handleAddRow}
              onUpdateRow={handleUpdateRow}
              onUpdateMark={handleUpdateMark}
              onDeleteRow={handleDeleteRow}
              onSaveAll={handleSaveAll}
              isPending={isPending}
              hasUnsavedChanges={hasUnsavedChanges}
              saveFeedback={saveFeedback}
            />
          )}

          {activeTab === "combined" && (
            <CombinedResultSheet
              institution={data.institution}
              exam={sheetExamItem}
              results={computedResults}
              onSelectStudent={(studentId) => {
                setSelectedStudentId(studentId);
                setActiveTab("individual");
              }}
            />
          )}

          {activeTab === "individual" && (
            <IndividualMarksheet
              institution={data.institution}
              exam={sheetExamItem}
              results={computedResults}
              selectedStudentId={selectedStudentId}
              onSelectStudent={setSelectedStudentId}
            />
          )}
        </>
      )}

      <CreateQuickExamModal
        isOpen={isCreateModalOpen}
        classSuggestions={data.classSuggestions}
        editingExam={editingExam}
        onClose={() => {
          setIsCreateModalOpen(false);
          setEditingExam(null);
        }}
        onCreated={(newExam) => {
          setExams((prev) => [newExam, ...prev]);
          setSelectedClassFilter("ALL");
          setSelectedExamId(newExam.id);
          setResultModeOverride(null);
          setActiveTab("entry");
          setSaveFeedback(null);
        }}
        onUpdated={(updatedExam, renamedSubjects) => {
          setExams((prev) =>
            prev.map((e) => (e.id === updatedExam.id ? updatedExam : e))
          );

          const renameMap = new Map<string, string>();
          for (const r of renamedSubjects) {
            renameMap.set(r.from, r.to);
          }
          const validSubjectNames = new Set(
            updatedExam.subjects.map((s) => s.name)
          );

          setEntriesByExam((prev) => {
            const current = prev[updatedExam.id] ?? [];
            return {
              ...prev,
              [updatedExam.id]: current.map((entry) => ({
                ...entry,
                marks: entry.marks
                  .map((m) => ({
                    ...m,
                    subjectName: renameMap.get(m.subjectName) ?? m.subjectName,
                  }))
                  .filter((m) => validSubjectNames.has(m.subjectName)),
              })),
            };
          });

          setSaveFeedback({
            type: "success",
            text: "পরীক্ষা ও বিষয়সমূহ সফলভাবে হালনাগাদ হয়েছে।",
          });
        }}
      />
    </div>
  );
}
