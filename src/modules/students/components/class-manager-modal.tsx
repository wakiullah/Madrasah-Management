"use client";

import { useState, useTransition } from "react";
import { X, Plus, Trash2, Pencil, Loader2, AlertCircle, Layers } from "lucide-react";
import { toBnDigits } from "@/lib/utils";
import type { ClassOption } from "../student.service";
import {
  createClassAction,
  updateClassAction,
  deleteClassAction,
} from "@/modules/academics/class.actions";

interface ClassManagerModalProps {
  classes: ClassOption[];
  studentCountByClass: Record<string, number>;
  onClassesChange: (next: ClassOption[]) => void;
  onClose: () => void;
}

export function ClassManagerModal({
  classes,
  studentCountByClass,
  onClassesChange,
  onClose,
}: ClassManagerModalProps) {
  const [name, setName] = useState("");
  const [sectionsText, setSectionsText] = useState("ক, খ");
  const [numericOrder, setNumericOrder] = useState(String(classes.length + 1));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function startEdit(cls: ClassOption) {
    setEditingId(cls.id);
    setName(cls.name);
    setSectionsText(cls.sections.join(", "));
    setNumericOrder(String(cls.numericOrder));
    setErrorMsg(null);
  }

  function resetForm() {
    setEditingId(null);
    setName("");
    setSectionsText("ক, খ");
    setNumericOrder(String(classes.length + 1));
    setErrorMsg(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const sections = sectionsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      name: name.trim(),
      numericOrder: Number(numericOrder) || classes.length + 1,
      sections: sections.length ? sections : ["ক"],
    };

    startTransition(async () => {
      const res = editingId
        ? await updateClassAction(editingId, payload)
        : await createClassAction(payload);

      if (!res.success || !res.classItem) {
        setErrorMsg(res.message);
        return;
      }

      const saved = res.classItem;
      const updated = editingId
        ? classes.map((c) => (c.id === editingId ? saved : c))
        : [...classes, saved];

      updated.sort((a, b) => a.numericOrder - b.numericOrder);
      onClassesChange(updated);
      resetForm();
    });
  }

  function handleDelete(cls: ClassOption) {
    const count = studentCountByClass[cls.id] ?? 0;
    if (count > 0) {
      setErrorMsg(
        `"${cls.name}"-এ ${toBnDigits(count)} জন শিক্ষার্থী রয়েছে। আগে তাদের সরিয়ে তারপর শ্রেণি মুছুন।`
      );
      return;
    }

    const ok = window.confirm(`আপনি কি "${cls.name}" শ্রেণিটি মুছে ফেলতে চান?`);
    if (!ok) return;

    setErrorMsg(null);
    startTransition(async () => {
      const res = await deleteClassAction(cls.id);
      if (!res.success) {
        setErrorMsg(res.message);
        return;
      }
      onClassesChange(classes.filter((c) => c.id !== cls.id));
    });
  }

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-border bg-card shadow-xl">
        {/* হেডার */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Layers className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">
                শ্রেণি ও শাখা পরিচালনা
              </h2>
              <p className="text-xs text-muted-foreground">
                আপনার মাদ্রাসা বা স্কুলের শ্রেণি, বিভাগ ও শাখা তৈরি বা সম্পাদনা করুন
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

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs font-medium text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* ফর্ম */}
          <form
            onSubmit={handleSubmit}
            className="rounded-xl border border-border bg-secondary/40 p-4"
          >
            <p className="mb-3 text-xs font-bold text-foreground">
              {editingId ? "শ্রেণি সম্পাদনা করুন" : "নতুন শ্রেণি / বিভাগ যুক্ত করুন"}
            </p>
            <div className="grid gap-3 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                  শ্রেণি / বিভাগের নাম *
                </label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="যেমন: নাজেরা / মীযান / নবম শ্রেণি"
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                  শাখাসমূহ (কমা দিয়ে)
                </label>
                <input
                  type="text"
                  value={sectionsText}
                  onChange={(e) => setSectionsText(e.target.value)}
                  placeholder="ক, খ, গ"
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                  ক্রম নং
                </label>
                <input
                  type="number"
                  min={1}
                  value={numericOrder}
                  onChange={(e) => setNumericOrder(e.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>
            </div>
            <div className="mt-3 flex items-center justify-end gap-2">
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="h-9 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-secondary cursor-pointer"
                >
                  বাতিল
                </button>
              )}
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                {isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                <span>{editingId ? "আপডেট করুন" : "যুক্ত করুন"}</span>
              </button>
            </div>
          </form>

          {/* বিদ্যমান শ্রেণির তালিকা */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-muted-foreground">
              বিদ্যমান শ্রেণিসমূহ ({toBnDigits(classes.length)}টি)
            </p>
            <div className="divide-y divide-border overflow-hidden rounded-xl border border-border">
              {classes.map((cls) => {
                const count = studentCountByClass[cls.id] ?? 0;
                return (
                  <div
                    key={cls.id}
                    className="flex items-center justify-between gap-3 bg-card px-4 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground">
                          {cls.name}
                        </span>
                        <span className="rounded-md bg-secondary px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                          {toBnDigits(count)} জন
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        শাখা: {cls.sections.join(", ")}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(cls)}
                        title="সম্পাদনা"
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(cls)}
                        disabled={isPending}
                        title="মুছে ফেলুন"
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
