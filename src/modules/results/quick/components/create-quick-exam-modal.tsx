"use client";

import { useEffect, useState, useTransition } from "react";
import { X, Plus, Trash2, Loader2, Zap } from "lucide-react";
import type { ExamSubject } from "../../grading";
import {
  createQuickExamAction,
  upsertQuickClassExamAction,
} from "../quick-result.actions";
import type { QuickExamItem } from "../quick-result.service";

interface EditableSubject extends ExamSubject {
  originalName?: string;
}

interface CreateQuickExamModalProps {
  isOpen: boolean;
  classSuggestions: string[];
  editingExam?: QuickExamItem | null;
  onClose: () => void;
  onCreated: (exam: QuickExamItem) => void;
  onUpdated?: (
    exam: QuickExamItem,
    renamedSubjects: { from: string; to: string }[]
  ) => void;
}

const PRESET_SUBJECTS: ExamSubject[] = [
  { name: "বাংলা", fullMarks: 100, passMarks: 33 },
  { name: "ইংরেজি", fullMarks: 100, passMarks: 33 },
  { name: "গণিত", fullMarks: 100, passMarks: 33 },
  { name: "বিজ্ঞান", fullMarks: 100, passMarks: 33 },
  { name: "ইসলাম ও নৈতিক শিক্ষা", fullMarks: 100, passMarks: 33 },
  { name: "আরবি ও কুরআন", fullMarks: 100, passMarks: 33 },
];

const DAKHIL_PRESET_SUBJECTS: EditableSubject[] = [
  { name: "বাংলা ১ম পত্র", fullMarks: 100, passMarks: 33, groupName: "বাংলা", isOptional: false },
  { name: "বাংলা ২য় পত্র", fullMarks: 100, passMarks: 33, groupName: "বাংলা", isOptional: false },
  { name: "ইংরেজি ১ম পত্র", fullMarks: 100, passMarks: 33, groupName: "ইংরেজি", isOptional: false },
  { name: "ইংরেজি ২য় পত্র", fullMarks: 100, passMarks: 33, groupName: "ইংরেজি", isOptional: false },
  { name: "কুরআন মাজীদ ও তাজভীদ", fullMarks: 100, passMarks: 33, groupName: "", isOptional: false },
  { name: "হাদিস শরীফ", fullMarks: 100, passMarks: 33, groupName: "", isOptional: false },
  { name: "আরবি ১ম পত্র", fullMarks: 100, passMarks: 33, groupName: "", isOptional: false },
  { name: "আরবি ২য় পত্র", fullMarks: 100, passMarks: 33, groupName: "", isOptional: false },
  { name: "আকাইদ ও ফিকহ", fullMarks: 100, passMarks: 33, groupName: "", isOptional: false },
  { name: "গণিত", fullMarks: 100, passMarks: 33, groupName: "", isOptional: false },
  { name: "তথ্য ও যোগাযোগ প্রযুক্তি", fullMarks: 50, passMarks: 17, groupName: "", isOptional: false },
  { name: "উচ্চতর গণিত / কৃষি (৪র্থ)", fullMarks: 100, passMarks: 33, groupName: "", isOptional: true },
];

const ALIM_PRESET_SUBJECTS: EditableSubject[] = [
  { name: "বাংলা ১ম পত্র", fullMarks: 100, passMarks: 33, groupName: "বাংলা", isOptional: false },
  { name: "বাংলা ২য় পত্র", fullMarks: 100, passMarks: 33, groupName: "বাংলা", isOptional: false },
  { name: "ইংরেজি ১ম পত্র", fullMarks: 100, passMarks: 33, groupName: "ইংরেজি", isOptional: false },
  { name: "ইংরেজি ২য় পত্র", fullMarks: 100, passMarks: 33, groupName: "ইংরেজি", isOptional: false },
  { name: "কুরআন মাজীদ", fullMarks: 100, passMarks: 33, groupName: "", isOptional: false },
  { name: "হাদিস ও উসুলুল হাদিস", fullMarks: 100, passMarks: 33, groupName: "", isOptional: false },
  { name: "আরবি ১ম পত্র", fullMarks: 100, passMarks: 33, groupName: "আরবি", isOptional: false },
  { name: "আরবি ২য় পত্র", fullMarks: 100, passMarks: 33, groupName: "আরবি", isOptional: false },
  { name: "আল-ফিকহ ১ম পত্র", fullMarks: 100, passMarks: 33, groupName: "ফিকহ", isOptional: false },
  { name: "আল-ফিকহ ২য় পত্র", fullMarks: 100, passMarks: 33, groupName: "ফিকহ", isOptional: false },
  { name: "তথ্য ও যোগাযোগ প্রযুক্তি", fullMarks: 100, passMarks: 33, groupName: "", isOptional: false },
  { name: "অতিরিক্ত / ৪র্থ বিষয়", fullMarks: 100, passMarks: 33, groupName: "", isOptional: true },
];

export function CreateQuickExamModal({
  isOpen,
  classSuggestions,
  editingExam = null,
  onClose,
  onCreated,
  onUpdated,
}: CreateQuickExamModalProps) {
  const isEditing = Boolean(editingExam);
  const [className, setClassName] = useState(classSuggestions[0] ?? "");
  const [name, setName] = useState("");
  const [examDate, setExamDate] = useState("");
  const [subjects, setSubjects] = useState<EditableSubject[]>([
    { name: "বাংলা", fullMarks: 100, passMarks: 33 },
    { name: "ইংরেজি", fullMarks: 100, passMarks: 33 },
    { name: "গণিত", fullMarks: 100, passMarks: 33 },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingExam) {
      setClassName(editingExam.className);
      setName(editingExam.name);
      setExamDate(editingExam.examDate);
      setSubjects(
        editingExam.subjects.map((s) => ({
          name: s.name,
          fullMarks: s.fullMarks,
          passMarks: s.passMarks,
          groupName: s.groupName ?? "",
          isOptional: Boolean(s.isOptional),
          originalName: s.name,
        }))
      );
    } else {
      setClassName(classSuggestions[0] ?? "");
      setName("");
      setExamDate("");
      setSubjects([
        { name: "বাংলা", fullMarks: 100, passMarks: 33 },
        { name: "ইংরেজি", fullMarks: 100, passMarks: 33 },
        { name: "গণিত", fullMarks: 100, passMarks: 33 },
      ]);
    }
  }, [isOpen, editingExam, classSuggestions]);

  if (!isOpen) return null;

  function addSubjectRow(preset?: ExamSubject) {
    if (preset) {
      if (subjects.some((s) => s.name === preset.name)) return;
      setSubjects((prev) => [...prev, { ...preset }]);
      return;
    }
    setSubjects((prev) => [
      ...prev,
      { name: "", fullMarks: 100, passMarks: 33 },
    ]);
  }

  function removeSubjectRow(idx: number) {
    if (subjects.length <= 1) return;
    setSubjects((prev) => prev.filter((_, i) => i !== idx));
  }

  function updateSubject(
    idx: number,
    patch: Partial<ExamSubject>
  ) {
    setSubjects((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanedSubjects = subjects
      .map((s) => ({
        name: s.name.trim(),
        fullMarks: Number(s.fullMarks) || 100,
        passMarks: Number(s.passMarks) || 0,
        groupName: s.groupName?.trim() || "",
        isOptional: Boolean(s.isOptional),
        originalName: s.originalName,
      }))
      .filter((s) => s.name.length > 0);

    if (!className.trim()) {
      setError("শ্রেণির নাম লিখুন বা নির্বাচন করুন।");
      return;
    }
    if (!name.trim()) {
      setError("পরীক্ষার নাম লিখুন।");
      return;
    }
    if (cleanedSubjects.length === 0) {
      setError("কমপক্ষে একটি বিষয় যুক্ত করুন।");
      return;
    }

    startTransition(async () => {
      if (editingExam) {
        const renamedSubjects = cleanedSubjects
          .filter((s) => s.originalName && s.originalName !== s.name)
          .map((s) => ({ from: s.originalName!, to: s.name }));

        const res = await upsertQuickClassExamAction({
          id: editingExam.id,
          className: className.trim(),
          name: name.trim(),
          examDate: examDate.trim(),
          subjects: cleanedSubjects.map(
            ({ name: n, fullMarks, passMarks, groupName, isOptional }) => ({
              name: n,
              fullMarks,
              passMarks,
              groupName,
              isOptional,
            })
          ),
          renamedSubjects,
        });

        if (!res.success || !res.exam) {
          setError(res.message);
          return;
        }

        onUpdated?.(res.exam, renamedSubjects);
        onClose();
        return;
      }

      const res = await createQuickExamAction({
        className: className.trim(),
        name: name.trim(),
        examDate: examDate.trim(),
        subjects: cleanedSubjects.map(
          ({ name: n, fullMarks, passMarks, groupName, isOptional }) => ({
            name: n,
            fullMarks,
            passMarks,
            groupName,
            isOptional,
          })
        ),
      });

      if (!res.success || !res.exam) {
        setError(res.message);
        return;
      }

      onCreated(res.exam);
      setName("");
      setExamDate("");
      onClose();
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-card p-4 shadow-xl sm:p-6">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Zap className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground">
                {isEditing
                  ? "কুইক পরীক্ষা ও বিষয় সম্পাদনা"
                  : "নতুন কুইক পরীক্ষা তৈরি করুন"}
              </h2>
              <p className="text-xs text-muted-foreground">
                {isEditing
                  ? "পরীক্ষার নাম, শ্রেণি এবং নতুন বিষয় যোগ/পরিবর্তন বা রিমুভ করুন"
                  : "শিক্ষার্থী আগে যুক্ত না করেই সরাসরি নাম-রোল দিয়ে ফলাফল তৈরি করুন"}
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                শ্রেণি / বিভাগ *
              </label>
              <input
                type="text"
                list="quick-class-suggestions"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="যেমন: পঞ্চম শ্রেণি"
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus:border-primary focus:outline-none"
                required
              />
              <datalist id="quick-class-suggestions">
                {classSuggestions.map((cls) => (
                  <option key={cls} value={cls} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                পরীক্ষার নাম *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="যেমন: বার্ষিক পরীক্ষা ২০২৬"
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus:border-primary focus:outline-none"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                পরীক্ষার সময় / তারিখ (ঐচ্ছিক)
              </label>
              <input
                type="text"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                placeholder="যেমন: নভেম্বর ২০২৬"
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          {/* বিষয়সমূহ */}
          <div className="space-y-2.5 rounded-xl border border-border bg-secondary/20 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-foreground">
                পরীক্ষার বিষয় ও নম্বর বণ্টন
              </span>
              <button
                type="button"
                onClick={() => addSubjectRow()}
                className="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/20 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>বিষয় যোগ করুন</span>
              </button>
            </div>

            {/* বোর্ড ও কুইক প্রিসেট */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-muted-foreground">
                বোর্ড প্রিসেট:
              </span>
              <button
                type="button"
                onClick={() =>
                  setSubjects(DAKHIL_PRESET_SUBJECTS.map((s) => ({ ...s })))
                }
                className="rounded-md border border-primary/40 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary hover:bg-primary/20 cursor-pointer"
              >
                দাখিল (৯ম–১০ম)
              </button>
              <button
                type="button"
                onClick={() =>
                  setSubjects(ALIM_PRESET_SUBJECTS.map((s) => ({ ...s })))
                }
                className="rounded-md border border-primary/40 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary hover:bg-primary/20 cursor-pointer"
              >
                আলিম (১ম–২য় বর্ষ)
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-muted-foreground">
                দ্রুত যোগ:
              </span>
              {PRESET_SUBJECTS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => addSubjectRow(preset)}
                  className="rounded-md border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:border-primary hover:text-primary cursor-pointer"
                >
                  + {preset.name}
                </button>
              ))}
            </div>

            <datalist id="quick-group-suggestions">
              <option value="বাংলা" />
              <option value="ইংরেজি" />
              <option value="আরবি" />
              <option value="ফিকহ" />
              <option value="কুরআন ও হাদিস" />
            </datalist>

            <div className="space-y-2 pt-1">
              {subjects.map((sub, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-border/70 bg-background/60 p-2"
                >
                  <div className="grid grid-cols-12 items-center gap-2">
                    <div className="col-span-6">
                      <input
                        type="text"
                        value={sub.name}
                        onChange={(e) =>
                          updateSubject(idx, { name: e.target.value })
                        }
                        placeholder="বিষয়ের নাম"
                        className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs focus:border-primary focus:outline-none"
                        required
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        min={1}
                        value={sub.fullMarks}
                        onChange={(e) =>
                          updateSubject(idx, {
                            fullMarks: Number(e.target.value),
                          })
                        }
                        title="পূর্ণমান"
                        placeholder="পূর্ণমান"
                        className="h-9 w-full rounded-lg border border-input bg-background px-2 text-center text-xs focus:border-primary focus:outline-none"
                        required
                      />
                    </div>
                    <div className="col-span-3">
                      <input
                        type="number"
                        min={0}
                        value={sub.passMarks}
                        onChange={(e) =>
                          updateSubject(idx, {
                            passMarks: Number(e.target.value),
                          })
                        }
                        title="পাস নম্বর"
                        placeholder="পাস নম্বর"
                        className="h-9 w-full rounded-lg border border-input bg-background px-2 text-center text-xs focus:border-primary focus:outline-none"
                        required
                      />
                    </div>
                    <div className="col-span-1 text-right">
                      <button
                        type="button"
                        onClick={() => removeSubjectRow(idx)}
                        disabled={subjects.length <= 1}
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-40 cursor-pointer"
                        title="বিষয় মুছুন"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* সংযুক্ত গ্রুপ ও ৪র্থ বিষয় অপশন */}
                  <div className="mt-1.5 flex flex-wrap items-center gap-3">
                    <div className="flex flex-1 items-center gap-1.5 min-w-[160px]">
                      <span className="shrink-0 text-[10px] font-medium text-muted-foreground">
                        সংযুক্ত গ্রুপ:
                      </span>
                      <input
                        type="text"
                        list="quick-group-suggestions"
                        value={sub.groupName ?? ""}
                        onChange={(e) =>
                          updateSubject(idx, { groupName: e.target.value })
                        }
                        placeholder="যেমন: বাংলা (ঐচ্ছিক)"
                        className="h-7 w-full rounded-md border border-input bg-background px-2 text-[11px] focus:border-primary focus:outline-none"
                      />
                    </div>

                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-foreground">
                      <input
                        type="checkbox"
                        checked={Boolean(sub.isOptional)}
                        onChange={(e) =>
                          updateSubject(idx, { isOptional: e.target.checked })
                        }
                        className="h-3.5 w-3.5 rounded border-input accent-primary"
                      />
                      <span>৪র্থ বিষয় (ঐচ্ছিক)</span>
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-border px-4 text-sm font-medium text-foreground hover:bg-secondary cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-xs hover:opacity-90 disabled:opacity-60 cursor-pointer"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {isEditing ? "পরিবর্তন সংরক্ষণ করুন" : "পরীক্ষা তৈরি করুন"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
