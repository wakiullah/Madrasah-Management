"use client";

import { useState, useTransition } from "react";
import { X, Plus, Trash2, Loader2, AlertCircle, UsersRound } from "lucide-react";
import { toBnDigits } from "@/lib/utils";
import type { ClassOption, StudentRow } from "../student.service";
import { createBulkStudentsAction } from "../student.actions";

interface BulkDraftRow {
  key: string;
  roll: string;
  name: string;
  fatherName: string;
  phone: string;
  address: string;
}

interface BulkStudentModalProps {
  classes: ClassOption[];
  defaultClassId: string;
  getNextRoll: (classId: string, section: string) => number;
  onSuccess: (created: StudentRow[]) => void;
  onClose: () => void;
}

export function BulkStudentModal({
  classes,
  defaultClassId,
  getNextRoll,
  onSuccess,
  onClose,
}: BulkStudentModalProps) {
  const initialClassId = defaultClassId || classes[0]?.id || "";
  const initialSections =
    classes.find((c) => c.id === initialClassId)?.sections ?? ["ক"];
  const initialSection = initialSections[0] ?? "ক";

  const [classId, setClassId] = useState(initialClassId);
  const [section, setSection] = useState(initialSection);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const startRoll = getNextRoll(initialClassId, initialSection);

  const [rows, setRows] = useState<BulkDraftRow[]>([
    {
      key: "r-1",
      roll: String(startRoll),
      name: "",
      fatherName: "",
      phone: "",
      address: "",
    },
    {
      key: "r-2",
      roll: String(startRoll + 1),
      name: "",
      fatherName: "",
      phone: "",
      address: "",
    },
    {
      key: "r-3",
      roll: String(startRoll + 2),
      name: "",
      fatherName: "",
      phone: "",
      address: "",
    },
  ]);

  const activeSections =
    classes.find((c) => c.id === classId)?.sections ?? ["ক"];

  function handleClassOrSectionChange(nextClassId: string, nextSection: string) {
    setClassId(nextClassId);
    setSection(nextSection);
    const baseRoll = getNextRoll(nextClassId, nextSection);
    setRows((prev) =>
      prev.map((row, idx) => ({
        ...row,
        roll: String(baseRoll + idx),
      }))
    );
  }

  function addRow() {
    const maxRoll = rows.reduce(
      (max, r) => Math.max(max, Number(r.roll) || 0),
      getNextRoll(classId, section) - 1
    );
    setRows((prev) => [
      ...prev,
      {
        key: `r-${Date.now()}-${prev.length}`,
        roll: String(maxRoll + 1),
        name: "",
        fatherName: "",
        phone: "",
        address: "",
      },
    ]);
  }

  function updateRow(key: string, field: keyof BulkDraftRow, value: string) {
    setRows((prev) =>
      prev.map((row) => (row.key === key ? { ...row, [field]: value } : row))
    );
  }

  function removeRow(key: string) {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((row) => row.key !== key));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    // যেসব সারিতে নাম লেখা হয়েছে শুধু সেগুলো নেওয়া হবে
    const filledRows = rows.filter(
      (r) => r.name.trim() || r.fatherName.trim() || r.phone.trim()
    );

    if (filledRows.length === 0) {
      setErrorMsg("কমপক্ষে একজন শিক্ষার্থীর তথ্য পূরণ করুন।");
      return;
    }

    const className =
      classes.find((c) => c.id === classId)?.name ?? "অনির্ধারিত";

    startTransition(async () => {
      const res = await createBulkStudentsAction({
        classId,
        section,
        rows: filledRows.map((r) => ({
          roll: Number(r.roll),
          name: r.name,
          fatherName: r.fatherName,
          phone: r.phone,
          address: r.address,
        })),
      });

      if (!res.success || !res.inserted) {
        setErrorMsg(res.message);
        return;
      }

      onSuccess(
        res.inserted.map((item) => ({
          ...item,
          className,
        }))
      );
      onClose();
    });
  }

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col rounded-2xl border border-border bg-card shadow-xl">
        {/* হেডার */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <UsersRound className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">
                শ্রেণীভিত্তিক একসাথে একাধিক শিক্ষার্থী যুক্ত করুন
              </h2>
              <p className="text-xs text-muted-foreground">
                শ্রেণি ও শাখা নির্বাচন করে একসাথে পুরো ক্লাসের তালিকা দ্রুত এন্ট্রি করুন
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
          {/* শ্রেণি ও শাখা সিলেক্টর */}
          <div className="flex flex-wrap items-end gap-4 border-b border-border bg-secondary/40 px-6 py-4">
            <div className="min-w-48 flex-1 sm:flex-none">
              <label className="mb-1 block text-xs font-semibold text-foreground">
                শ্রেণি / বিভাগ *
              </label>
              <select
                value={classId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  const nextSec =
                    classes.find((c) => c.id === nextId)?.sections[0] ?? "ক";
                  handleClassOrSectionChange(nextId, nextSec);
                }}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-medium text-foreground focus:border-primary focus:outline-none"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="w-32">
              <label className="mb-1 block text-xs font-semibold text-foreground">
                শাখা *
              </label>
              <select
                value={section}
                onChange={(e) =>
                  handleClassOrSectionChange(classId, e.target.value)
                }
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-medium text-foreground focus:border-primary focus:outline-none"
              >
                {activeSections.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={addRow}
              className="ml-auto inline-flex h-10 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:bg-secondary cursor-pointer"
            >
              <Plus className="h-4 w-4 text-primary" />
              <span>নতুন সারি যোগ করুন</span>
            </button>
          </div>

          {/* এরর বার্তা */}
          {errorMsg && (
            <div className="mx-6 mt-4 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs font-medium text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* এন্ট্রি গ্রিড */}
          <div className="flex-1 overflow-auto p-6">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs font-semibold text-muted-foreground">
                  <th className="w-20 pb-2.5 pr-2">রোল *</th>
                  <th className="pb-2.5 pr-2">শিক্ষার্থীর নাম *</th>
                  <th className="pb-2.5 pr-2">পিতার নাম *</th>
                  <th className="w-40 pb-2.5 pr-2">মোবাইল নম্বর *</th>
                  <th className="pb-2.5 pr-2">ঠিকানা *</th>
                  <th className="w-10 pb-2.5"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {rows.map((row) => (
                  <tr key={row.key}>
                    <td className="py-2 pr-2">
                      <input
                        type="number"
                        min={1}
                        value={row.roll}
                        onChange={(e) =>
                          updateRow(row.key, "roll", e.target.value)
                        }
                        className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <input
                        type="text"
                        value={row.name}
                        onChange={(e) =>
                          updateRow(row.key, "name", e.target.value)
                        }
                        placeholder="শিক্ষার্থীর নাম"
                        className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <input
                        type="text"
                        value={row.fatherName}
                        onChange={(e) =>
                          updateRow(row.key, "fatherName", e.target.value)
                        }
                        placeholder="পিতার নাম"
                        className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <input
                        type="tel"
                        value={row.phone}
                        onChange={(e) =>
                          updateRow(row.key, "phone", e.target.value)
                        }
                        placeholder="০১৭XXXXXXXX"
                        className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <input
                        type="text"
                        value={row.address}
                        onChange={(e) =>
                          updateRow(row.key, "address", e.target.value)
                        }
                        placeholder="গ্রাম, উপজেলা, জেলা"
                        className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
                      />
                    </td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        onClick={() => removeRow(row.key)}
                        disabled={rows.length <= 1}
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-30 cursor-pointer"
                        title="সারি মুছুন"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ফুটার */}
          <div className="flex items-center justify-between border-t border-border px-6 py-4">
            <p className="text-xs text-muted-foreground">
              মোট সারি: <span className="font-bold text-foreground">{toBnDigits(rows.length)}</span> টি (খালি সারিগুলো বাদ যাবে)
            </p>
            <div className="flex items-center gap-2.5">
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
                <span>সবাইকে সংরক্ষণ করুন</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
