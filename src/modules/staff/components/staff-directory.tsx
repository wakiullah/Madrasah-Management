"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Search,
  Plus,
  Phone,
  MapPin,
  UserCheck,
  X,
  Printer,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { formatTaka, toBnDigits } from "@/lib/utils";
import type { StaffRow } from "../staff.service";
import {
  createStaffAction,
  updateStaffAction,
  deleteStaffAction,
} from "../staff.actions";

export function StaffDirectory({
  initialStaff,
}: {
  initialStaff: StaffRow[];
}) {
  const [staff, setStaff] = useState<StaffRow[]>(initialStaff);
  const [typeFilter, setTypeFilter] = useState<"ALL" | "TEACHER" | "STAFF">(
    "ALL"
  );
  const [query, setQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [form, setForm] = useState({
    name: "",
    designation: "",
    type: "TEACHER" as "TEACHER" | "STAFF",
    phone: "",
    address: "",
    monthlySalary: "",
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return staff.filter((item) => {
      const matchType = typeFilter === "ALL" || item.type === typeFilter;
      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.designation.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q);
      return matchType && matchQuery;
    });
  }, [staff, typeFilter, query]);

  function openCreateModal() {
    setEditingId(null);
    setErrorMsg(null);
    setForm({
      name: "",
      designation: "",
      type: typeFilter === "STAFF" ? "STAFF" : "TEACHER",
      phone: "",
      address: "",
      monthlySalary: "",
    });
    setIsModalOpen(true);
  }

  function openEditModal(item: StaffRow) {
    setEditingId(item.id);
    setErrorMsg(null);
    setForm({
      name: item.name,
      designation: item.designation,
      type: item.type,
      phone: item.phone,
      address: item.address,
      monthlySalary: String(item.monthlySalary || ""),
    });
    setIsModalOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const payload = {
      name: form.name,
      designation: form.designation,
      type: form.type,
      phone: form.phone,
      address: form.address,
      monthlySalary: Number(form.monthlySalary) || 0,
    };

    startTransition(async () => {
      const res = editingId
        ? await updateStaffAction(editingId, payload)
        : await createStaffAction(payload);

      if (!res.success) {
        setErrorMsg(res.message);
        return;
      }

      if (editingId) {
        setStaff((prev) =>
          prev.map((item) =>
            item.id === editingId ? { ...item, ...payload } : item
          )
        );
      } else {
        setStaff((prev) => [
          { id: res.id || String(Date.now()), ...payload },
          ...prev,
        ]);
      }

      setIsModalOpen(false);
    });
  }

  function handleDelete(item: StaffRow) {
    const ok = window.confirm(
      `আপনি কি "${item.name}"-কে তালিকা থেকে মুছে ফেলতে চান?`
    );
    if (!ok) return;

    startTransition(async () => {
      const res = await deleteStaffAction(item.id);
      if (res.success) {
        setStaff((prev) => prev.filter((s) => s.id !== item.id));
      }
    });
  }

  return (
    <div className="space-y-5">
      {/* হেডার */}
      <div className="no-print flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            শিক্ষক ও কর্মচারী
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            প্রতিষ্ঠানের সকল শিক্ষক ও কর্মচারীর তালিকা, পদবি, মোবাইল নম্বর ও বেতন
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>প্রিন্ট</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-xs transition-opacity hover:opacity-90 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>নতুন যুক্ত করুন</span>
          </button>
        </div>
      </div>

      {/* সার্চ ও টাইপ ফিল্টার */}
      <div className="no-print flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="নাম, পদবি বা মোবাইল নম্বর দিয়ে খুঁজুন..."
            className="h-10 w-full rounded-lg border border-input bg-background pr-3 pl-10 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <div className="inline-flex rounded-lg bg-secondary p-1">
          {(
            [
              { key: "ALL", label: "সকল" },
              { key: "TEACHER", label: "শিক্ষক" },
              { key: "STAFF", label: "কর্মচারী" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setTypeFilter(tab.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                typeFilter === tab.key
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="text-xs font-medium text-muted-foreground">
          মোট:{" "}
          <span className="font-bold text-foreground">
            {toBnDigits(filtered.length)}
          </span>{" "}
          জন
        </div>
      </div>

      {/* টেবিল */}
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-secondary/60 text-xs font-semibold text-muted-foreground">
                <th className="px-4 py-3.5">নাম</th>
                <th className="px-4 py-3.5">পদবি</th>
                <th className="px-4 py-3.5">ধরন</th>
                <th className="px-4 py-3.5">মোবাইল নম্বর</th>
                <th className="px-4 py-3.5">মাসিক বেতন</th>
                <th className="px-4 py-3.5">ঠিকানা</th>
                <th className="no-print px-4 py-3.5 text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-sm text-muted-foreground"
                  >
                    কোনো শিক্ষক বা কর্মচারী পাওয়া যায়নি।
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-secondary/40"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
                          <UserCheck className="h-4 w-4" />
                        </div>
                        <span className="font-semibold text-foreground">
                          {item.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-foreground">
                      {item.designation}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold ${
                          item.type === "TEACHER"
                            ? "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300"
                            : "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                        }`}
                      >
                        {item.type === "TEACHER" ? "শিক্ষক" : "কর্মচারী"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1.5 text-foreground">
                        <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                        {item.phone}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-foreground">
                      {formatTaka(item.monthlySalary)}
                    </td>
                    <td className="max-w-xs px-4 py-3.5 text-muted-foreground">
                      <span className="inline-flex items-start gap-1.5">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <span>{item.address || "—"}</span>
                      </span>
                    </td>
                    <td className="no-print px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          title="সম্পাদনা করুন"
                          className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          disabled={isPending}
                          title="মুছে ফেলুন"
                          className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* মডাল */}
      {isModalOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-4 shadow-xl sm:p-6">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <h2 className="text-lg font-bold text-foreground">
                {editingId
                  ? "তথ্য সম্পাদনা করুন"
                  : "নতুন শিক্ষক বা কর্মচারী যুক্ত করুন"}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs font-medium text-destructive">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">
                    পূর্ণ নাম *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="যেমন: মাওলানা আব্দুর রহমান"
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">
                    ধরন *
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        type: e.target.value as "TEACHER" | "STAFF",
                      })
                    }
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="TEACHER">শিক্ষক</option>
                    <option value="STAFF">কর্মচারী</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">
                    পদবি *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.designation}
                    onChange={(e) =>
                      setForm({ ...form, designation: e.target.value })
                    }
                    placeholder="যেমন: সহকারী শিক্ষক"
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">
                    মোবাইল নম্বর *
                  </label>
                  <input
                    required
                    type="tel"
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                    placeholder="০১৭XXXXXXXX"
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">
                    মাসিক বেতন (টাকা)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.monthlySalary}
                    onChange={(e) =>
                      setForm({ ...form, monthlySalary: e.target.value })
                    }
                    placeholder="১৫০০০"
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">
                    ঠিকানা
                  </label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) =>
                      setForm({ ...form, address: e.target.value })
                    }
                    placeholder="গ্রাম/রোড, উপজেলা, জেলা"
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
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
                  <span>{editingId ? "আপডেট করুন" : "সংরক্ষণ করুন"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
