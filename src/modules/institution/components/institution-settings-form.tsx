"use client";

import { useState, useTransition } from "react";
import { Save, CheckCircle2, AlertCircle, Loader2, Upload, Trash2 } from "lucide-react";
import type { InstitutionSummary } from "../institution.service";
import { updateInstitutionAction } from "../institution.actions";

function compressImageFile(file: File, maxWidth: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/png", 0.85));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function InstitutionSettingsForm({
  initialData,
}: {
  initialData: InstitutionSummary;
}) {
  const [form, setForm] = useState(initialData);
  const [status, setStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    startTransition(async () => {
      const res = await updateInstitutionAction({
        nameBn: form.nameBn,
        nameEn: form.nameEn,
        nameAr: form.nameAr,
        eiinOrCode: form.eiinOrCode,
        establishedYear: form.establishedYear,
        address: form.address,
        phone: form.phone,
        email: form.email,
        logoUrl: form.logoUrl,
        headSignatureUrl: form.headSignatureUrl,
        padTopText: form.padTopText,
        headTitle: form.headTitle,
        headName: form.headName,
      });
      setStatus({
        type: res.success ? "success" : "error",
        text: res.message,
      });
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* সেটিংস ফর্ম */}
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-6 lg:col-span-7"
      >
        <div>
          <h2 className="text-lg font-bold text-foreground">
            প্রতিষ্ঠানের তথ্য ও প্যাড কনফিগারেশন
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            এখানে দেওয়া তথ্য স্বয়ংক্রিয়ভাবে মাদ্রাসার প্যাড, প্রশংসাপত্র, প্রত্যয়নপত্র, প্রবেশপত্র ও ফলাফল শিটে বসবে।
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              প্রতিষ্ঠানের নাম (বাংলায়) *
            </label>
            <input
              required
              type="text"
              value={form.nameBn}
              onChange={(e) => setForm({ ...form, nameBn: e.target.value })}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              প্রতিষ্ঠানের নাম (ইংরেজিতে)
            </label>
            <input
              type="text"
              value={form.nameEn}
              onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              প্রতিষ্ঠানের নাম (আরবিতে)
            </label>
            <input
              type="text"
              dir="rtl"
              value={form.nameAr}
              onChange={(e) => setForm({ ...form, nameAr: e.target.value })}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              প্যাডের উপরের শিরোনাম
            </label>
            <input
              type="text"
              value={form.padTopText}
              onChange={(e) => setForm({ ...form, padTopText: e.target.value })}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                EIIN / কোড নং
              </label>
              <input
                type="text"
                value={form.eiinOrCode}
                onChange={(e) =>
                  setForm({ ...form, eiinOrCode: e.target.value })
                }
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                স্থাপিত সাল
              </label>
              <input
                type="text"
                value={form.establishedYear}
                onChange={(e) =>
                  setForm({ ...form, establishedYear: e.target.value })
                }
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              মোবাইল নম্বর *
            </label>
            <input
              required
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              ইমেইল
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              পূর্ণ ঠিকানা *
            </label>
            <input
              required
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              প্রধানের পদবি
            </label>
            <input
              type="text"
              value={form.headTitle}
              onChange={(e) => setForm({ ...form, headTitle: e.target.value })}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              প্রধানের নাম
            </label>
            <input
              type="text"
              value={form.headName}
              onChange={(e) => setForm({ ...form, headName: e.target.value })}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* লোগো আপলোড */}
          <div className="rounded-xl border border-border bg-secondary/20 p-3">
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              প্রতিষ্ঠানের লোগো
            </label>
            <div className="flex items-center gap-3">
              {form.logoUrl ? (
                <img
                  src={form.logoUrl}
                  alt="Logo"
                  className="h-12 w-12 rounded-lg border border-border bg-white object-contain p-1"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-dashed border-border bg-background text-[10px] text-muted-foreground">
                  নেই
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-secondary">
                  <Upload className="h-3.5 w-3.5 text-primary" />
                  <span>লোগো আপলোড</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const dataUrl = await compressImageFile(file, 220);
                      setForm((prev) => ({ ...prev, logoUrl: dataUrl }));
                    }}
                  />
                </label>
                {form.logoUrl && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, logoUrl: "" }))}
                    className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs text-destructive hover:bg-destructive/10 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>মুছুন</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* প্রধানের ডিজিটাল স্বাক্ষর */}
          <div className="rounded-xl border border-border bg-secondary/20 p-3">
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              প্রধান শিক্ষকের স্বাক্ষর (ডিজিটাল)
            </label>
            <div className="flex items-center gap-3">
              {form.headSignatureUrl ? (
                <img
                  src={form.headSignatureUrl}
                  alt="Signature"
                  className="h-12 w-24 rounded-lg border border-border bg-white object-contain p-1"
                />
              ) : (
                <div className="flex h-12 w-20 items-center justify-center rounded-lg border border-dashed border-border bg-background text-[10px] text-muted-foreground">
                  নেই
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-secondary">
                  <Upload className="h-3.5 w-3.5 text-primary" />
                  <span>স্বাক্ষর আপলোড</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const dataUrl = await compressImageFile(file, 260);
                      setForm((prev) => ({ ...prev, headSignatureUrl: dataUrl }));
                    }}
                  />
                </label>
                {form.headSignatureUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, headSignatureUrl: "" }))
                    }
                    className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs text-destructive hover:bg-destructive/10 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>মুছুন</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          {status ? (
            <span
              className={`inline-flex items-center gap-1.5 text-sm font-medium ${
                status.type === "success"
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-destructive"
              }`}
            >
              {status.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{status.text}</span>
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">
              পরিবর্তনগুলো ডানপাশের প্যাড প্রিভিউতে তাৎক্ষণিক দেখুন
            </span>
          )}
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-xs hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>{isPending ? "সংরক্ষণ হচ্ছে..." : "সংরক্ষণ করুন"}</span>
          </button>
        </div>
      </form>

      {/* লাইভ মাদ্রাসা প্যাড হেডার প্রিভিউ */}
      <div className="space-y-3 lg:col-span-5">
        <h3 className="text-sm font-bold text-foreground">
          বাই ডিফল্ট প্যাড হেডার প্রিভিউ
        </h3>
        <div className="rounded-2xl border border-border bg-white p-4 text-slate-900 shadow-sm sm:p-6">
          <div className="border-b-2 border-teal-700 pb-4 text-center">
            {form.logoUrl && (
              <img
                src={form.logoUrl}
                alt={form.nameBn}
                className="mx-auto mb-1.5 h-12 w-12 object-contain"
              />
            )}
            {form.padTopText && (
              <p className="text-xs font-medium text-teal-800">
                {form.padTopText}
              </p>
            )}
            {form.nameAr && (
              <p dir="rtl" className="mt-1 text-base font-bold text-slate-800">
                {form.nameAr}
              </p>
            )}
            <h4 className="mt-1 text-xl font-extrabold text-teal-900">
              {form.nameBn || "প্রতিষ্ঠানের নাম"}
            </h4>
            {form.nameEn && (
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                {form.nameEn}
              </p>
            )}
            <p className="mt-1.5 text-xs text-slate-600">{form.address}</p>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 text-[11px] text-slate-600">
              {form.establishedYear && (
                <span>স্থাপিত: {form.establishedYear}</span>
              )}
              {form.eiinOrCode && <span>কোড/EIIN: {form.eiinOrCode}</span>}
              {form.phone && <span>মোবাইল: {form.phone}</span>}
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
            <span>স্মারক নং: ....................</span>
            <span>তারিখ: ....../....../২০২৬</span>
          </div>

          <div className="mt-8 space-y-2.5">
            <div className="h-2.5 w-3/4 rounded bg-slate-100" />
            <div className="h-2.5 w-full rounded bg-slate-100" />
            <div className="h-2.5 w-5/6 rounded bg-slate-100" />
          </div>

          <div className="mt-10 flex justify-end">
            <div className="text-center text-xs">
              {form.headSignatureUrl && (
                <img
                  src={form.headSignatureUrl}
                  alt="Signature"
                  className="mx-auto mb-1 h-9 max-w-[120px] object-contain"
                />
              )}
              <div className="border-t border-slate-400 pt-1">
                <p className="font-semibold text-slate-800">
                  {form.headName || "স্বাক্ষর"}
                </p>
                <p className="text-[11px] text-slate-600">{form.headTitle}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
