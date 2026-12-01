"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Plus,
  Trash2,
  ClipboardEdit,
  Table2,
  FileSpreadsheet,
  Award,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { ResultsWorkspaceData, ExamItem } from "../result.service";
import {
  computeStudentResult,
  rankClassResults,
  type SubjectMarkInput,
} from "../grading";
import { deleteExamAction, saveClassMarksAction } from "../result.actions";
import { CreateExamModal } from "./create-exam-modal";
import { CombinedResultSheet } from "./combined-result-sheet";
import { IndividualMarksheet } from "./individual-marksheet";
import { MarksEntryPanel } from "./marks-entry-panel";

type ActiveTab = "entry" | "combined" | "individual";

export function ResultsWorkspace({ data }: { data: ResultsWorkspaceData }) {
  const [exams, setExams] = useState<ExamItem[]>(data.exams);
  const [resultsByExam, setResultsByExam] = useState(data.resultsByExam);
  const [selectedClassFilter, setSelectedClassFilter] = useState("ALL");
  const [selectedExamId, setSelectedExamId] = useState<string>(
    data.exams[0]?.id ?? ""
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>("entry");
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredExams = useMemo(() => {
    if (selectedClassFilter === "ALL") return exams;
    return exams.filter((e) => e.classId === selectedClassFilter);
  }, [exams, selectedClassFilter]);

  const activeExam = useMemo(() => {
    return (
      filteredExams.find((e) => e.id === selectedExamId) ??
      filteredExams[0] ??
      null
    );
  }, [filteredExams, selectedExamId]);

  const classStudents = useMemo(() => {
    if (!activeExam) return [];
    return data.students
      .filter((s) => s.classId === activeExam.classId)
      .sort((a, b) => a.roll - b.roll);
  }, [data.students, activeExam]);

  const computedResults = useMemo(() => {
    if (!activeExam) return [];
    const examMarks = resultsByExam[activeExam.id] ?? {};
    const raw = classStudents.map((student) => {
      const marks = examMarks[student.id] ?? [];
      return computeStudentResult(student, activeExam.subjects, marks);
    });
    return rankClassResults(raw, activeExam.resultType);
  }, [activeExam, classStudents, resultsByExam]);

  function getMarkValue(studentId: string, subjectName: string): SubjectMarkInput {
    if (!activeExam) {
      return { subjectName, obtained: 0, isAbsent: false };
    }
    const studentMarks = resultsByExam[activeExam.id]?.[studentId] ?? [];
    const found = studentMarks.find((m) => m.subjectName === subjectName);
    return found ?? { subjectName, obtained: 0, isAbsent: false };
  }

  function updateMark(
    studentId: string,
    subjectName: string,
    patch: Partial<SubjectMarkInput>
  ) {
    if (!activeExam) return;
    setSaveFeedback(null);
    setHasUnsavedChanges(true);

    setResultsByExam((prev) => {
      const examMap = { ...(prev[activeExam.id] ?? {}) };
      const existingList = [...(examMap[studentId] ?? [])];
      const idx = existingList.findIndex((m) => m.subjectName === subjectName);

      const current: SubjectMarkInput =
        idx >= 0
          ? existingList[idx]
          : { subjectName, obtained: 0, isAbsent: false };

      const updated: SubjectMarkInput = {
        ...current,
        ...patch,
      };

      if (idx >= 0) {
        existingList[idx] = updated;
      } else {
        existingList.push(updated);
      }

      examMap[studentId] = existingList;
      return {
        ...prev,
        [activeExam.id]: examMap,
      };
    });
  }

  function handleSaveAllMarks() {
    if (!activeExam) return;
    setSaveFeedback(null);

    const examMarks = resultsByExam[activeExam.id] ?? {};
    const entries = classStudents.map((student) => ({
      studentId: student.id,
      roll: student.roll,
      name: student.name,
      fatherName: student.fatherName,
      section: student.section,
      marks: activeExam.subjects.map((sub) => {
        const found = (examMarks[student.id] ?? []).find(
          (m) => m.subjectName === sub.name
        );
        return {
          subjectName: sub.name,
          obtained: found?.obtained ?? 0,
          isAbsent: found?.isAbsent ?? false,
        };
      }),
    }));

    startTransition(async () => {
      const res = await saveClassMarksAction({
        examId: activeExam.id,
        classId: activeExam.classId,
        subjects: activeExam.subjects,
        entries,
      });

      if (res.success) {
        setHasUnsavedChanges(false);
      }
      setSaveFeedback({
        type: res.success ? "success" : "error",
        text: res.message,
      });
    });
  }

  function handleDeleteExam() {
    if (!activeExam) return;
    const ok = window.confirm(
      `আপনি কি "${activeExam.name}" পরীক্ষা এবং এর সমস্ত নম্বর মুছে ফেলতে চান?`
    );
    if (!ok) return;

    startTransition(async () => {
      const res = await deleteExamAction(activeExam.id);
      if (res.success) {
        const nextExams = exams.filter((e) => e.id !== activeExam.id);
        setExams(nextExams);
        setSelectedExamId(nextExams[0]?.id ?? "");
        setHasUnsavedChanges(false);
      }
    });
  }

  return (
    <div className="space-y-5">
      {/* হেডার */}
      <div className="no-print flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            ফলাফল ব্যবস্থাপনা
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            গ্রেড ভিত্তিক (সম্মিলিত ও আলাদা মার্কশিট) এবং গ্রেড ছাড়া ফলাফল তৈরি ও প্রিন্ট
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-xs hover:opacity-90 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>নতুন পরীক্ষা তৈরি</span>
        </button>
      </div>

      {/* শ্রেণি ও পরীক্ষা নির্বাচন বার */}
      <div className="no-print flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-4">
        <select
          value={selectedClassFilter}
          onChange={(e) => {
            setSelectedClassFilter(e.target.value);
            setSaveFeedback(null);
            setHasUnsavedChanges(false);
          }}
          className="h-10 rounded-xl border border-input bg-background px-3 text-sm font-medium text-foreground focus:border-primary focus:outline-none"
        >
          <option value="ALL">সকল শ্রেণি</option>
          {data.classes.map((cls) => (
            <option key={cls.id} value={cls.id}>
              {cls.name}
            </option>
          ))}
        </select>

        <select
          value={activeExam?.id ?? ""}
          onChange={(e) => {
            setSelectedExamId(e.target.value);
            setSelectedStudentId("");
            setSaveFeedback(null);
            setHasUnsavedChanges(false);
          }}
          className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm font-semibold text-foreground focus:border-primary focus:outline-none sm:w-auto sm:min-w-56"
        >
          {filteredExams.length === 0 ? (
            <option value="">কোনো পরীক্ষা নেই</option>
          ) : (
            filteredExams.map((exam) => (
              <option key={exam.id} value={exam.id}>
                {exam.name} — {exam.className} (
                {exam.resultType === "GRADE" ? "গ্রেড ভিত্তিক" : "গ্রেড ছাড়া"})
              </option>
            ))
          )}
        </select>

        {activeExam && (
          <>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold",
                activeExam.resultType === "GRADE"
                  ? "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300"
                  : "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
              )}
            >
              <Award className="h-3.5 w-3.5" />
              {activeExam.resultType === "GRADE"
                ? "গ্রেড ভিত্তিক (GPA ৫.০)"
                : "গ্রেড ছাড়া (নম্বর ভিত্তিক)"}
            </span>

            <button
              type="button"
              onClick={handleDeleteExam}
              disabled={isPending}
              title="পরীক্ষা মুছুন"
              className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">পরীক্ষা মুছুন</span>
            </button>
          </>
        )}
      </div>

      {/* কোনো পরীক্ষা না থাকলে খালি অবস্থা */}
      {!activeExam ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-6 text-center sm:p-12">
          <Award className="mx-auto h-10 w-10 text-muted-foreground/60" />
          <h2 className="mt-3 text-base font-bold text-foreground">
            এখনো কোনো পরীক্ষা তৈরি করা হয়নি
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            উপরের &ldquo;নতুন পরীক্ষা তৈরি&rdquo; বাটনে ক্লিক করে গ্রেড ভিত্তিক অথবা গ্রেড ছাড়া পরীক্ষা তৈরি করুন।
          </p>
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>প্রথম পরীক্ষা তৈরি করুন</span>
          </button>
        </div>
      ) : (
        <>
          {/* ৩টি মূল ট্যাব */}
          <div className="no-print grid grid-cols-3 gap-1.5 rounded-2xl border border-border bg-card p-1.5">
            {(
              [
                {
                  key: "entry",
                  label: "নম্বর এন্ট্রি",
                  icon: ClipboardEdit,
                },
                {
                  key: "combined",
                  label: "সম্মিলিত ফলাফল",
                  icon: Table2,
                },
                {
                  key: "individual",
                  label: "আলাদা মার্কশিট",
                  icon: FileSpreadsheet,
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={cn(
                    "inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all cursor-pointer sm:text-sm",
                    activeTab === tab.key
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* ট্যাব ১: নম্বর এন্ট্রি */}
          {activeTab === "entry" && (
            <MarksEntryPanel
              exam={activeExam}
              results={computedResults}
              getMarkValue={getMarkValue}
              onUpdateMark={updateMark}
              onSaveAll={handleSaveAllMarks}
              isPending={isPending}
              hasUnsavedChanges={hasUnsavedChanges}
              saveFeedback={saveFeedback}
            />
          )}

          {/* ট্যাব ২: সম্মিলিত ফলাফল */}
          {activeTab === "combined" && (
            <CombinedResultSheet
              institution={data.institution}
              exam={activeExam}
              results={computedResults}
              onSelectStudent={(studentId) => {
                setSelectedStudentId(studentId);
                setActiveTab("individual");
              }}
            />
          )}

          {/* ট্যাব ৩: আলাদা মার্কশিট */}
          {activeTab === "individual" && (
            <IndividualMarksheet
              institution={data.institution}
              exam={activeExam}
              results={computedResults}
              selectedStudentId={selectedStudentId}
              onSelectStudent={setSelectedStudentId}
            />
          )}
        </>
      )}

      {/* নতুন পরীক্ষা তৈরির মডাল */}
      {isCreateModalOpen && (
        <CreateExamModal
          classes={data.classes}
          defaultClassId={
            selectedClassFilter !== "ALL"
              ? selectedClassFilter
              : (data.classes[0]?.id ?? "")
          }
          onCreated={(created) => {
            setExams((prev) => [created, ...prev]);
            setSelectedExamId(created.id);
            setActiveTab("entry");
            setHasUnsavedChanges(false);
          }}
          onClose={() => setIsCreateModalOpen(false)}
        />
      )}
    </div>
  );
}
