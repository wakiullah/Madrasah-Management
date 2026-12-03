"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Archive,
  Award,
  BookOpen,
  Calculator,
  ChevronRight,
  ClipboardEdit,
  FileSpreadsheet,
  GraduationCap,
  History,
  Loader2,
  RotateCcw,
  Save,
  Settings2,
  Table2,
  Users,
  X,
  Zap,
} from "lucide-react";
import { cn, toBnDigits } from "@/lib/utils";
import {
  computeStudentResult,
  rankClassResults,
  type ResultType,
} from "../../grading";
import type { ExamItem } from "../../result.service";
import { CombinedResultSheet } from "../../components/combined-result-sheet";
import { IndividualMarksheet } from "../../components/individual-marksheet";
import {
  archiveAndStartNewQuickExamAction,
  deleteQuickResultEntryAction,
  saveQuickResultsAction,
  upsertQuickClassExamAction,
} from "../quick-result.actions";
import type {
  QuickClassWorkspaceItem,
  QuickResultsWorkspaceData,
  QuickStudentEntry,
} from "../quick-result.service";
import { CreateQuickExamModal } from "./create-quick-exam-modal";
import { QuickMarksEntryTable } from "./quick-marks-entry-table";

type ActiveTab = "entry" | "combined" | "individual";

export function QuickResultsWorkspace({
  data,
  initialClassName = null,
}: {
  data: QuickResultsWorkspaceData;
  initialClassName?: string | null;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [classItems, setClassItems] = useState<QuickClassWorkspaceItem[]>(
    data.classes
  );
  const [selectedClassName, setSelectedClassName] = useState<string | null>(
    initialClassName
  );

  useEffect(() => {
    const urlClass = searchParams.get("class");
    setSelectedClassName(urlClass);
  }, [searchParams]);
  const [activeTab, setActiveTab] = useState<ActiveTab>("entry");
  const [resultModeOverride, setResultModeOverride] =
    useState<ResultType | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [isSubjectModalOpen, setIsSubjectModalOpen] = useState(false);
  const [viewingArchiveId, setViewingArchiveId] = useState<string | null>(null);
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);
  const [archiveNewName, setArchiveNewName] = useState("");
  const [archiveNewDate, setArchiveNewDate] = useState(
    data.institution.activeSession || "২০২৬"
  );
  const [archiveCopyStudents, setArchiveCopyStudents] = useState(true);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const activeClassItem = useMemo(() => {
    if (!selectedClassName) return null;
    return (
      classItems.find((c) => c.className === selectedClassName) ?? null
    );
  }, [classItems, selectedClassName]);

  const viewingArchivedBundle = useMemo(() => {
    if (!activeClassItem || !viewingArchiveId) return null;
    return (
      activeClassItem.archivedExams.find(
        (a) => a.exam.id === viewingArchiveId
      ) ?? null
    );
  }, [activeClassItem, viewingArchiveId]);

  const activeExam = viewingArchivedBundle?.exam ?? activeClassItem?.exam ?? null;
  const activeEntries =
    viewingArchivedBundle?.entries ?? activeClassItem?.entries ?? [];
  const isViewingArchive = Boolean(viewingArchivedBundle);

  const activeResultMode: ResultType =
    resultModeOverride ?? activeExam?.resultType ?? "GRADE";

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
      id: activeExam.id || activeExam.className,
      classId: activeExam.className,
      className: activeExam.className,
      name: activeExam.name,
      resultType: activeResultMode,
      subjects: activeExam.subjects,
      examDate: activeExam.examDate,
    };
  }, [activeExam, activeResultMode]);

  function openClass(className: string) {
    setSelectedClassName(className);
    setViewingArchiveId(null);
    setActiveTab("entry");
    setResultModeOverride(null);
    setSelectedStudentId("");
    setSaveFeedback(null);
    setHasUnsavedChanges(false);
    router.push(`/results/quick?class=${encodeURIComponent(className)}`, {
      scroll: false,
    });
  }

  function backToClasses() {
    setSelectedClassName(null);
    setViewingArchiveId(null);
    router.push("/results/quick", { scroll: false });
  }

  function handleArchiveAndStartNew(e: React.FormEvent) {
    e.preventDefault();
    if (!activeClassItem || !archiveNewName.trim()) return;

    startTransition(async () => {
      const res = await archiveAndStartNewQuickExamAction({
        currentExamId: activeClassItem.exam.id,
        className: activeClassItem.className,
        newExamName: archiveNewName.trim(),
        newExamDate: archiveNewDate.trim(),
        subjects: activeClassItem.exam.subjects,
        copyStudents: archiveCopyStudents,
        entries: activeClassItem.entries.map((ent) => ({
          roll: ent.roll,
          studentName: ent.studentName,
          fatherName: ent.fatherName,
          section: ent.section,
        })),
      });

      if (res.success && res.newExam) {
        updateActiveClass((prev) => ({
          ...prev,
          isSavedInDb: true,
          archivedExams: prev.exam.id
            ? [{ exam: { ...prev.exam, isArchived: true }, entries: prev.entries }, ...prev.archivedExams]
            : prev.archivedExams,
          exam: res.newExam!,
          entries: res.newEntries ?? [],
        }));
        setViewingArchiveId(null);
        setIsArchiveModalOpen(false);
        setArchiveNewName("");
        setHasUnsavedChanges(false);
        setActiveTab("entry");
      }

      setSaveFeedback({
        type: res.success ? "success" : "error",
        text: res.message,
      });
    });
  }

  function updateActiveClass(
    updater: (prev: QuickClassWorkspaceItem) => QuickClassWorkspaceItem
  ) {
    if (!selectedClassName) return;
    setClassItems((prev) =>
      prev.map((item) =>
        item.className === selectedClassName ? updater(item) : item
      )
    );
  }

  function handleSaveExamInfo() {
    if (!activeClassItem || !activeExam) return;
    if (!activeExam.name.trim()) {
      setSaveFeedback({
        type: "error",
        text: "পরীক্ষার নাম লিখুন।",
      });
      return;
    }

    startTransition(async () => {
      const res = await upsertQuickClassExamAction({
        id: activeExam.id,
        className: activeClassItem.className,
        name: activeExam.name.trim(),
        examDate: activeExam.examDate.trim(),
        subjects: activeExam.subjects,
      });

      if (res.success && res.exam) {
        updateActiveClass((prev) => ({
          ...prev,
          isSavedInDb: true,
          exam: res.exam!,
        }));
      }

      setSaveFeedback({
        type: res.success ? "success" : "error",
        text: res.message,
      });
    });
  }

  function handleAddRow() {
    if (!activeExam) return;
    setSaveFeedback(null);
    setHasUnsavedChanges(true);

    updateActiveClass((prev) => {
      const maxRoll = prev.entries.reduce((max, r) => Math.max(max, r.roll), 0);
      const newRow: QuickStudentEntry = {
        id: `temp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        quickExamId: prev.exam.id,
        roll: maxRoll + 1,
        studentName: "",
        fatherName: "",
        section: "",
        marks: prev.exam.subjects.map((s) => ({
          subjectName: s.name,
          obtained: 0,
          isAbsent: false,
        })),
      };
      return {
        ...prev,
        entries: [...prev.entries, newRow],
      };
    });
  }

  function handleUpdateRow(
    rowId: string,
    patch: Partial<Omit<QuickStudentEntry, "id" | "quickExamId">>
  ) {
    setSaveFeedback(null);
    setHasUnsavedChanges(true);

    updateActiveClass((prev) => ({
      ...prev,
      entries: prev.entries.map((row) =>
        row.id === rowId ? { ...row, ...patch } : row
      ),
    }));
  }

  function handleUpdateMark(
    rowId: string,
    subjectName: string,
    patch: { obtained?: number; isAbsent?: boolean }
  ) {
    setSaveFeedback(null);
    setHasUnsavedChanges(true);

    updateActiveClass((prev) => ({
      ...prev,
      entries: prev.entries.map((row) => {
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
    }));
  }

  function handleDeleteRow(rowId: string) {
    const isSavedInDb = !rowId.startsWith("temp-");

    updateActiveClass((prev) => ({
      ...prev,
      entries: prev.entries.filter((r) => r.id !== rowId),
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

  function handleResetMarksOnly() {
    if (!activeClassItem || activeEntries.length === 0) return;
    if (
      !window.confirm(
        "সকল শিক্ষার্থীর নাম ও রোল ঠিক রেখে শুধু নম্বরগুলো শূন্য (০) করতে চান? (পরিবর্তন স্থায়ী করতে সংরক্ষণ বাটনে ক্লিক করবেন)"
      )
    ) {
      return;
    }

    setHasUnsavedChanges(true);
    setSaveFeedback(null);
    updateActiveClass((prev) => ({
      ...prev,
      entries: prev.entries.map((entry) => ({
        ...entry,
        marks: prev.exam.subjects.map((s) => ({
          subjectName: s.name,
          obtained: 0,
          isAbsent: false,
        })),
      })),
    }));
  }

  function handleSaveAll() {
    if (!activeClassItem || !activeExam) return;
    if (activeEntries.length === 0) return;

    if (!activeExam.name.trim()) {
      setSaveFeedback({
        type: "error",
        text: "অনুগ্রহ করে পরীক্ষার নাম লিখুন।",
      });
      return;
    }

    const emptyName = activeEntries.find((e) => !e.studentName.trim());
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
        className: activeClassItem.className,
        examName: activeExam.name.trim(),
        examDate: activeExam.examDate.trim(),
        subjects: activeExam.subjects,
        entries: activeEntries.map((e) => ({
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
        updateActiveClass((prev) => ({
          ...prev,
          isSavedInDb: true,
          exam: {
            ...prev.exam,
            id: res.quickExamId || prev.exam.id,
          },
          entries: res.entries!,
        }));
      }

      setSaveFeedback({
        type: res.success ? "success" : "error",
        text: res.message,
      });
    });
  }

  // হোম ভিউ: সরাসরি সব শ্রেণির কার্ড গ্রিড
  if (!activeClassItem || !activeExam || !sheetExamItem) {
    return (
      <div className="space-y-6">
        <div className="no-print">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Zap className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                কুইক রেজাল্ট
              </h1>
              <p className="text-xs text-muted-foreground sm:text-sm">
                যে শ্রেণির ফলাফল তৈরি করবেন তার ওপর ক্লিক করুন — আলাদা পরীক্ষা তৈরির ঝামেলা ছাড়াই সরাসরি কাজ শুরু করুন।
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {classItems.map((item) => {
            const count = item.entries.length;
            const isBoardClass =
              item.className.includes("দাখিল") ||
              item.className.includes("আলিম") ||
              item.className.includes("এইচএসসি");

            return (
              <button
                key={item.className}
                type="button"
                onClick={() => openClass(item.className)}
                className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-4 text-left shadow-xs transition-all hover:border-primary/50 hover:shadow-md cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors",
                        isBoardClass
                          ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                          : "bg-primary/10 text-primary"
                      )}
                    >
                      <GraduationCap className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-foreground group-hover:text-primary sm:text-base">
                        {item.className}
                      </h2>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {item.exam.name}
                        {item.exam.examDate ? ` • ${item.exam.examDate}` : ""}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3 text-[11px]">
                  <span className="inline-flex items-center gap-1 font-medium text-muted-foreground">
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>{toBnDigits(item.exam.subjects.length)}টি বিষয়</span>
                  </span>

                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold",
                      count > 0
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                        : "bg-secondary text-muted-foreground"
                    )}
                  >
                    <Users className="h-3 w-3" />
                    <span>
                      {count > 0
                        ? `${toBnDigits(count)} জন`
                        : "নতুন শুরু"}
                    </span>
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // শ্রেণির ভেতরের ওয়ার্কস্পেস
  return (
    <div className="space-y-5">
      {/* টপ হেডার + ব্যাক বাটন */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={backToClasses}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-secondary cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>সকল শ্রেণি</span>
          </button>

          <div>
            <h1 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
              {activeClassItem.className}
            </h1>
            <p className="text-[11px] text-muted-foreground">
              {toBnDigits(activeExam.subjects.length)}টি বিষয় •{" "}
              {toBnDigits(activeEntries.length)} জন শিক্ষার্থী
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeClassItem.archivedExams.length > 0 && (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-2.5 h-9">
              <History className="h-3.5 w-3.5 text-muted-foreground" />
              <select
                value={viewingArchiveId ?? ""}
                onChange={(e) => {
                  const val = e.target.value || null;
                  setViewingArchiveId(val);
                  setSelectedStudentId("");
                  if (val && activeTab === "entry") {
                    setActiveTab("combined");
                  }
                }}
                className="bg-transparent text-xs font-semibold text-foreground focus:outline-none cursor-pointer"
              >
                <option value="">বর্তমান: {activeClassItem.exam.name}</option>
                {activeClassItem.archivedExams.map((a) => (
                  <option key={a.exam.id} value={a.exam.id}>
                    আর্কাইভ: {a.exam.name} {a.exam.examDate ? `(${a.exam.examDate})` : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          {!isViewingArchive && (
            <>
              <button
                type="button"
                onClick={() => setIsSubjectModalOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-secondary cursor-pointer"
              >
                <Settings2 className="h-3.5 w-3.5 text-primary" />
                <span>বিষয় পরিবর্তন / যোগ</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setArchiveNewName("");
                  setArchiveNewDate(activeClassItem.exam.examDate || "২০২৬");
                  setIsArchiveModalOpen(true);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 px-3 text-xs font-semibold text-primary hover:bg-primary/20 cursor-pointer"
                title="আগের পরীক্ষাটি আর্কাইভে রেখে নতুন পরীক্ষা শুরু করুন"
              >
                <Archive className="h-3.5 w-3.5" />
                <span>নতুন পরীক্ষা (আর্কাইভ)</span>
              </button>

              {activeEntries.length > 0 && (
                <button
                  type="button"
                  onClick={handleResetMarksOnly}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 text-xs font-semibold text-amber-700 hover:bg-amber-500/20 dark:text-amber-400 cursor-pointer"
                  title="নাম ও রোল রেখে শুধু নম্বর ০ করুন"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>নম্বর রিসেট</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {isViewingArchive ? (
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs">
          <div className="flex items-center gap-2 font-medium text-amber-800 dark:text-amber-300">
            <Archive className="h-4 w-4 shrink-0" />
            <span>
              আপনি পূর্ববর্তী আর্কাইভকৃত পরীক্ষা{" "}
              <strong>&ldquo;{activeExam.name}&rdquo;</strong> দেখছেন (শুধুমাত্র দেখার ও প্রিন্টের জন্য)।
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setViewingArchiveId(null);
              setSelectedStudentId("");
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-amber-600 px-3 text-xs font-semibold text-white hover:bg-amber-700 cursor-pointer"
          >
            <span>সক্রিয় পরীক্ষায় ফিরুন</span>
          </button>
        </div>
      ) : (
        /* সরাসরি পরীক্ষার নাম ও সাল এডিট বার */
        <div className="no-print rounded-2xl border border-border bg-card p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-[2]">
            <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
              পরীক্ষার নাম (পরিবর্তন করতে চাইলে সরাসরি লিখুন) *
            </label>
            <input
              type="text"
              value={activeExam.name}
              onChange={(e) => {
                const val = e.target.value;
                setSaveFeedback(null);
                updateActiveClass((prev) => ({
                  ...prev,
                  exam: { ...prev.exam, name: val },
                }));
              }}
              placeholder="যেমন: বার্ষিক পরীক্ষা"
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-semibold focus:border-primary focus:outline-none sm:text-sm"
            />
          </div>

          <div className="flex-1 sm:max-w-[200px]">
            <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
              সাল / সময়
            </label>
            <input
              type="text"
              value={activeExam.examDate}
              onChange={(e) => {
                const val = e.target.value;
                setSaveFeedback(null);
                updateActiveClass((prev) => ({
                  ...prev,
                  exam: { ...prev.exam, examDate: val },
                }));
              }}
              placeholder="যেমন: ২০২৬"
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium focus:border-primary focus:outline-none sm:text-sm"
            />
          </div>

          <button
            type="button"
            onClick={handleSaveExamInfo}
            disabled={isPending}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-4 text-xs font-semibold text-primary hover:bg-primary/20 disabled:opacity-50 cursor-pointer"
          >
            {isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            <span>নাম ও সাল সেভ</span>
          </button>
        </div>
      </div>
      )}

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

      {activeTab === "entry" && !isViewingArchive && (
        <QuickMarksEntryTable
          exam={activeExam}
          entries={activeEntries}
          onAddRow={handleAddRow}
          onUpdateRow={handleUpdateRow}
          onUpdateMark={handleUpdateMark}
          onDeleteRow={handleDeleteRow}
          onImportEntries={(imported) => {
            setHasUnsavedChanges(true);
            setSaveFeedback({
              type: "success",
              text: `${toBnDigits(imported.length)} জন শিক্ষার্থীর তথ্য CSV থেকে লোড হয়েছে। স্থায়ীভাবে সেভ করতে "সব সংরক্ষণ করুন" বাটনে ক্লিক করুন।`,
            });
            updateActiveClass((prev) => ({
              ...prev,
              entries: [...prev.entries, ...imported],
            }));
          }}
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

      <CreateQuickExamModal
        isOpen={isSubjectModalOpen}
        classSuggestions={classItems.map((c) => c.className)}
        editingExam={activeExam}
        onClose={() => setIsSubjectModalOpen(false)}
        onCreated={() => {}}
        onUpdated={(updatedExam, renamedSubjects) => {
          const renameMap = new Map<string, string>();
          for (const r of renamedSubjects) {
            renameMap.set(r.from, r.to);
          }
          const validSubjectNames = new Set(
            updatedExam.subjects.map((s) => s.name)
          );

          updateActiveClass((prev) => ({
            ...prev,
            isSavedInDb: true,
            exam: updatedExam,
            entries: prev.entries.map((entry) => ({
              ...entry,
              marks: entry.marks
                .map((m) => ({
                  ...m,
                  subjectName: renameMap.get(m.subjectName) ?? m.subjectName,
                }))
                .filter((m) => validSubjectNames.has(m.subjectName)),
            })),
          }));

          setSaveFeedback({
            type: "success",
            text: "পরীক্ষা ও বিষয়সমূহ সফলভাবে হালনাগাদ হয়েছে।",
          });
        }}
      />

      {/* আর্কাইভ ও নতুন পরীক্ষা মোডাল */}
      {isArchiveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Archive className="h-4 w-4 text-primary" />
                <h2 className="text-base font-bold text-foreground">
                  নতুন পরীক্ষা শুরু করুন
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsArchiveModalOpen(false)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-secondary cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleArchiveAndStartNew} className="mt-4 space-y-4">
              <p className="text-xs text-muted-foreground">
                বর্তমান <strong>{activeClassItem.exam.name}</strong>-এর ফলাফল আর্কাইভে সংরক্ষিত থাকবে এবং আপনি নিচের নামে নতুন পরীক্ষা শুরু করতে পারবেন।
              </p>

              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground">
                  নতুন পরীক্ষার নাম *
                </label>
                <input
                  required
                  type="text"
                  value={archiveNewName}
                  onChange={(e) => setArchiveNewName(e.target.value)}
                  placeholder="যেমন: অর্ধবার্ষিক পরীক্ষা / বার্ষিক পরীক্ষা"
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground">
                  সাল / সময়
                </label>
                <input
                  type="text"
                  value={archiveNewDate}
                  onChange={(e) => setArchiveNewDate(e.target.value)}
                  placeholder="যেমন: ২০২৬"
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus:border-primary focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-secondary/30 p-3 text-xs font-medium text-foreground">
                <input
                  type="checkbox"
                  checked={archiveCopyStudents}
                  onChange={(e) => setArchiveCopyStudents(e.target.checked)}
                  className="h-4 w-4 rounded border-input accent-primary"
                />
                <span>
                  আগের {toBnDigits(activeClassItem.entries.length)} জন শিক্ষার্থীর নাম ও রোল কপি করুন (শূন্য নম্বরসহ)
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsArchiveModalOpen(false)}
                  className="h-9 rounded-lg border border-border px-4 text-xs font-medium text-foreground hover:bg-secondary cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>আর্কাইভ করে শুরু করুন</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
