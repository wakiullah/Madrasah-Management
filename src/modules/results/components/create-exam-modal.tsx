"use client";

import { useState, useTransition } from "react";
import { X, Plus, Trash2, Loader2, AlertCircle, Award } from "lucide-react";
import type { ClassOption } from "@/modules/students/student.service";
import type { ExamItem } from "../result.service";
import type { ResultType } from "../grading";
import { createExamAction } from "../result.actions";
import {
  ALIM_DEFAULT_SUBJECTS,
  DAKHIL_DEFAULT_SUBJECTS,
} from "../quick/quick-result.constants";

interface SubjectDraft {
  key: string;
  name: string;
  fullMarks: string;
  passMarks: string;
  groupName: string;
  isOptional: boolean;
}

interface CreateExamModalProps {
  classes: ClassOption[];
  defaultClassId: string;
  onCreated: (exam: ExamItem) => void;
  onClose: () => void;
}

const DEFAULT_SUBJECTS: SubjectDraft[] = [
  { key: "s-1", name: "বাংলা", fullMarks: "100", passMarks: "33", groupName: "", isOptional: false },
  { key: "s-2", name: "ইংরেজি", fullMarks: "100", passMarks: "33", groupName: "", isOptional: false },
  { key: "s-3", name: "গণিত", fullMarks: "100", passMarks: "33", groupName: "", isOptional: false },
  { key: "s-4", name: "আরবি ও কুরআন", fullMarks: "100", passMarks: "33", groupName: "", isOptional: false },
  { key: "s-5", name: "ইসলাম ও নৈতিক শিক্ষা", fullMarks: "100", passMarks: "33", groupName: "", isOptional: false },
];

export function CreateExamModal({
  classes,
  defaultClassId,
  onCreated,
  onClose,
}: CreateExamModalProps) {
  const [classId, setClassId] = useState(
    defaultClassId || classes[0]?.id || ""
  );
  const [name, setName] = useState("");
  const [examDate, setExamDate] = useState("");
  const [resultType, setResultType] = useState<ResultType>("GRADE");
  const [subjects, setSubjects] = useState<SubjectDraft[]>(DEFAULT_SUBJECTS);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function addSubject() {
    setSubjects((prev) => [
      ...prev,
      {
        key: `s-${Date.now()}-${prev.length}`,
        name: "",
        fullMarks: "100",
        passMarks: "33",
        groupName: "",
        isOptional: false,
      },
    ]);
  }

  function applyBoardPreset(list: typeof DAKHIL_DEFAULT_SUBJECTS) {
    setSubjects(
      list.map((s, idx) => ({
        key: `preset-${Date.now()}-${idx}`,
        name: s.name,
        fullMarks: String(s.fullMarks),
        passMarks: String(s.passMarks),
        groupName: s.groupName ?? "",
        isOptional: Boolean(s.isOptional),
      }))
    );
  }

  function updateSubject(
    key: string,
    field: keyof SubjectDraft,
    value: string | boolean
  ) {
    setSubjects((prev) =>
      prev.map((s) => (s.key === key ? { ...s, [field]: value } : s))
    );
  }

  function removeSubject(key: string) {
    if (subjects.length <= 1) return;
    setSubjects((prev) => prev.filter((s) => s.key !== key));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const validSubjects = subjects
      .filter((s) => s.name.trim())
      .map((s) => ({
        name: s.name.trim(),
        fullMarks: Number(s.fullMarks) || 100,
        passMarks: Number(s.passMarks) || 0,
        groupName: s.groupName.trim(),
        isOptional: s.isOptional,
      }));

    if (validSubjects.length === 0) {
      setErrorMsg("কমপক্ষে একটি বিষয়ের নাম লিখুন।");
      return;
    }

    const className =
      classes.find((c) => c.id === classId)?.name ?? "অনির্ধারিত";

    startTransition(async () => {
      const res = await createExamAction({
        classId,
        className,
        name,
        resultType,
        examDate,
        subjects: validSubjects,
      });

      if (!res.success || !res.exam) {
        setErrorMsg(res.message);
        return;
      }

      onCreated(res.exam);
      onClose();
    });
  }

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-2xl border border-border bg-card shadow-xl">
        {/* হেডার */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Award className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">
                নতুন পরীক্ষা তৈরি করুন
              </h2>
              <p className="text-xs text-muted-foreground">
                গ্রেড ভিত্তিক অথবা গ্রেড ছাড়া ফলাফলের জন্য পরীক্ষা ও বিষয় নির্ধারণ করুন
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto p-6">
            {errorMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs font-medium text-destructive">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* পরীক্ষার ধরন নির্বাচন */}
            <div>
              <label className="mb-2 block text-xs font-semibold text-foreground">
                ফলাফলের ধরন নির্বাচন করুন *
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setResultType("GRADE")}
                  className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                    resultType === "GRADE"
                      ? "border-primary bg-primary/10 ring-1 ring-primary"
                      : "border-border bg-background hover:bg-secondary/60"
                  }`}
                >
                  <p className="text-sm font-bold text-foreground">
                    গ্রেড ভিত্তিক ফলাফল (GPA ৫.০)
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    লেটার গ্রেড (A+ থেকে F), GPA, মোট নম্বর ও মেধাক্রমসহ
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setResultType("NON_GRADE")}
                  className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                    resultType === "NON_GRADE"
                      ? "border-primary bg-primary/10 ring-1 ring-primary"
                      : "border-border bg-background hover:bg-secondary/60"
                  }`}
                >
                  <p className="text-sm font-bold text-foreground">
                    গ্রেড ছাড়া ফলাফল (নম্বর ভিত্তিক)
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    শুধুমাত্র প্রাপ্ত নম্বর, মোট নম্বর, শতকরা হার ও মেধাক্রম
                  </p>
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-foreground">
                  শ্রেণি / বিভাগ *
                </label>
                <select
                  required
                  value={classId}
                  onChange={(e) => setClassId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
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
                  পরীক্ষার সময় / মাস
                </label>
                <input
                  type="text"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  placeholder="যেমন: নভেম্বর ২০২৬"
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-foreground">
                  পরীক্ষার নাম *
                </label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="যেমন: বার্ষিক পরীক্ষা ২০২৬ / অর্ধবার্ষিক পরীক্ষা"
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            {/* বিষয়সমূহ */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-foreground">
                  পরীক্ষার বিষয়সমূহ, পূর্ণমান ও পাস নম্বর *
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyBoardPreset(DAKHIL_DEFAULT_SUBJECTS)}
                    className="rounded-lg border border-primary/40 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary hover:bg-primary/20 cursor-pointer"
                  >
                    দাখিল প্রিসেট
                  </button>
                  <button
                    type="button"
                    onClick={() => applyBoardPreset(ALIM_DEFAULT_SUBJECTS)}
                    className="rounded-lg border border-primary/40 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary hover:bg-primary/20 cursor-pointer"
                  >
                    আলিম প্রিসেট
                  </button>
                  <button
                    type="button"
                    onClick={addSubject}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-semibold text-primary hover:bg-secondary cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>বিষয় যোগ করুন</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {subjects.map((sub) => (
                  <div
                    key={sub.key}
                    className="rounded-xl border border-border/70 bg-secondary/15 p-2.5"
                  >
                    <div className="grid grid-cols-12 items-center gap-2">
                      <div className="col-span-6">
                        <input
                          required
                          type="text"
                          value={sub.name}
                          onChange={(e) =>
                            updateSubject(sub.key, "name", e.target.value)
                          }
                          placeholder="বিষয়ের নাম"
                          className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                        />
                      </div>
                      <div className="col-span-2">
                        <input
                          required
                          type="number"
                          min={1}
                          value={sub.fullMarks}
                          onChange={(e) =>
                            updateSubject(sub.key, "fullMarks", e.target.value)
                          }
                          title="পূর্ণমান"
                          placeholder="পূর্ণমান"
                          className="h-9 w-full rounded-lg border border-input bg-background px-2 text-sm text-foreground focus:border-primary focus:outline-none"
                        />
                      </div>
                      <div className="col-span-3">
                        <input
                          required
                          type="number"
                          min={0}
                          value={sub.passMarks}
                          onChange={(e) =>
                            updateSubject(sub.key, "passMarks", e.target.value)
                          }
                          title="পাস নম্বর"
                          placeholder="পাস নম্বর"
                          className="h-9 w-full rounded-lg border border-input bg-background px-2 text-sm text-foreground focus:border-primary focus:outline-none"
                        />
                      </div>
                      <div className="col-span-1 text-right">
                        <button
                          type="button"
                          onClick={() => removeSubject(sub.key)}
                          disabled={subjects.length <= 1}
                          className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-3">
                      <div className="flex flex-1 items-center gap-1.5 min-w-[160px]">
                        <span className="shrink-0 text-[10px] font-medium text-muted-foreground">
                          সংযুক্ত গ্রুপ:
                        </span>
                        <input
                          type="text"
                          value={sub.groupName}
                          onChange={(e) =>
                            updateSubject(sub.key, "groupName", e.target.value)
                          }
                          placeholder="যেমন: বাংলা (ঐচ্ছিক)"
                          className="h-7 w-full rounded-md border border-input bg-background px-2 text-[11px] focus:border-primary focus:outline-none"
                        />
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-foreground">
                        <input
                          type="checkbox"
                          checked={sub.isOptional}
                          onChange={(e) =>
                            updateSubject(sub.key, "isOptional", e.target.checked)
                          }
                          className="h-3.5 w-3.5 rounded border-input accent-primary"
                        />
                        <span>৪র্থ বিষয় (ঐচ্ছিক)</span>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-muted-foreground">
                কলাম ক্রম: বিষয়ের নাম | পূর্ণমান (যেমন ১০০ বা ৫০) | পাস নম্বর (যেমন ৩৩ বা ২০)
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-border px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-secondary cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60 cursor-pointer"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>পরীক্ষা তৈরি করুন</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
