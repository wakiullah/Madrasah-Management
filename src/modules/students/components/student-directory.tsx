"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import {
  Search,
  Plus,
  Phone,
  MapPin,
  UserRound,
  X,
  Printer,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle,
  Layers,
  UsersRound,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  GraduationCap,
} from "lucide-react";
import { toBnDigits, cn } from "@/lib/utils";
import type { ClassOption, StudentRow } from "../student.service";
import {
  createStudentAction,
  updateStudentAction,
  deleteStudentAction,
} from "../student.actions";
import { ClassManagerModal } from "./class-manager-modal";
import { BulkStudentModal } from "./bulk-student-modal";
import { ClassPromotionModal } from "./class-promotion-modal";

interface StudentDirectoryProps {
  initialStudents: StudentRow[];
  initialClasses: ClassOption[];
  institutionName: string;
  institutionAddress: string;
  activeSession: string;
}

export function StudentDirectory({
  initialStudents,
  initialClasses,
  institutionName,
  institutionAddress,
  activeSession,
}: StudentDirectoryProps) {
  const [students, setStudents] = useState<StudentRow[]>(initialStudents);
  const [classes, setClasses] = useState<ClassOption[]>(initialClasses);
  const [selectedClassId, setSelectedClassId] = useState("ALL");
  const [selectedSection, setSelectedSection] = useState("ALL");
  const [showClassGrid, setShowClassGrid] = useState(true);
  const [query, setQuery] = useState("");

  const [isSingleModalOpen, setIsSingleModalOpen] = useState(false);
  const [isClassManagerOpen, setIsClassManagerOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [isPromotionModalOpen, setIsPromotionModalOpen] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const defaultClassId = classes[0]?.id ?? "";

  const [form, setForm] = useState({
    name: "",
    fatherName: "",
    classId: defaultClassId,
    section: "ক",
    roll: "",
    phone: "",
    address: "",
  });

  const studentCountByClass = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const s of students) {
      counts[s.classId] = (counts[s.classId] ?? 0) + 1;
    }
    return counts;
  }, [students]);

  const activeClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) ?? null,
    [classes, selectedClassId]
  );

  const formClassSections = useMemo(
    () => classes.find((c) => c.id === form.classId)?.sections ?? ["ক"],
    [classes, form.classId]
  );

  const getNextRoll = useCallback(
    (classId: string, section: string) => {
      const maxRoll = students
        .filter((s) => s.classId === classId && s.section === section)
        .reduce((max, s) => Math.max(max, s.roll), 0);
      return maxRoll + 1;
    },
    [students]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students
      .filter((s) => {
        const matchClass =
          selectedClassId === "ALL" || s.classId === selectedClassId;
        const matchSection =
          selectedSection === "ALL" || s.section === selectedSection;
        const matchQuery =
          !q ||
          s.name.toLowerCase().includes(q) ||
          s.fatherName.toLowerCase().includes(q) ||
          s.phone.toLowerCase().includes(q) ||
          s.address.toLowerCase().includes(q);
        return matchClass && matchSection && matchQuery;
      })
      .sort((a, b) => a.roll - b.roll);
  }, [students, selectedClassId, selectedSection, query]);

  function selectClass(classId: string) {
    setSelectedClassId(classId);
    setSelectedSection("ALL");
    if (classId !== "ALL") {
      setShowClassGrid(false);
    }
  }

  function openCreateModal() {
    const targetClassId =
      selectedClassId !== "ALL" ? selectedClassId : defaultClassId;
    const targetSections =
      classes.find((c) => c.id === targetClassId)?.sections ?? ["ক"];
    const targetSection =
      selectedSection !== "ALL"
        ? selectedSection
        : (targetSections[0] ?? "ক");

    setEditingId(null);
    setErrorMsg(null);
    setForm({
      name: "",
      fatherName: "",
      classId: targetClassId,
      section: targetSection,
      roll: String(getNextRoll(targetClassId, targetSection)),
      phone: "",
      address: "",
    });
    setIsSingleModalOpen(true);
  }

  function openEditModal(student: StudentRow) {
    setEditingId(student.id);
    setErrorMsg(null);
    setForm({
      name: student.name,
      fatherName: student.fatherName,
      classId: student.classId,
      section: student.section,
      roll: String(student.roll),
      phone: student.phone,
      address: student.address,
    });
    setIsSingleModalOpen(true);
  }

  function handleFormClassChange(nextClassId: string) {
    const nextSec = classes.find((c) => c.id === nextClassId)?.sections[0] ?? "ক";
    setForm((prev) => ({
      ...prev,
      classId: nextClassId,
      section: nextSec,
      roll: editingId ? prev.roll : String(getNextRoll(nextClassId, nextSec)),
    }));
  }

  function handleFormSectionChange(nextSection: string) {
    setForm((prev) => ({
      ...prev,
      section: nextSection,
      roll: editingId
        ? prev.roll
        : String(getNextRoll(prev.classId, nextSection)),
    }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const payload = {
      name: form.name,
      fatherName: form.fatherName,
      classId: form.classId,
      section: form.section || "ক",
      roll: Number(form.roll),
      phone: form.phone,
      address: form.address,
    };

    const className =
      classes.find((c) => c.id === form.classId)?.name ?? "অনির্ধারিত";

    startTransition(async () => {
      const res = editingId
        ? await updateStudentAction(editingId, payload)
        : await createStudentAction(payload);

      if (!res.success) {
        setErrorMsg(res.message);
        return;
      }

      if (editingId) {
        setStudents((prev) =>
          prev.map((s) =>
            s.id === editingId
              ? {
                  ...s,
                  ...payload,
                  className,
                }
              : s
          )
        );
      } else {
        const created: StudentRow = {
          id: res.id || String(Date.now()),
          ...payload,
          className,
        };
        setStudents((prev) => [...prev, created]);
      }

      setIsSingleModalOpen(false);
    });
  }

  function handleDelete(student: StudentRow) {
    const confirmed = window.confirm(
      `আপনি কি "${student.name}"-কে তালিকা থেকে মুছে ফেলতে চান?`
    );
    if (!confirmed) return;

    startTransition(async () => {
      const res = await deleteStudentAction(student.id);
      if (res.success) {
        setStudents((prev) => prev.filter((s) => s.id !== student.id));
      }
    });
  }

  return (
    <div className="space-y-5">
      {/* প্রিন্ট হেডার */}
      <div className="hidden border-b-2 border-slate-800 pb-3 text-center print:block">
        <h1 className="text-xl font-bold">{institutionName}</h1>
        <p className="text-xs">{institutionAddress}</p>
        <p className="mt-1.5 text-sm font-semibold">
          শিক্ষার্থী তালিকা — {activeClass ? activeClass.name : "সকল শ্রেণি"}
          {selectedSection !== "ALL" ? ` (শাখা: ${selectedSection})` : ""} |
          শিক্ষাবর্ষ: {activeSession} | মোট: {toBnDigits(filtered.length)} জন
        </p>
      </div>

      {/* হেডার ও অ্যাকশন */}
      <div className="no-print flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            শ্রেণীভিত্তিক শিক্ষার্থী তালিকা
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            শ্রেণি নির্বাচন করে একক বা একসাথে একাধিক শিক্ষার্থী যুক্ত, সম্পাদনা ও প্রিন্ট করুন
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPromotionModalOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary cursor-pointer"
          >
            <GraduationCap className="h-4 w-4 text-primary" />
            <span>ক্লাস প্রমোশন</span>
          </button>
          <button
            type="button"
            onClick={() => setIsClassManagerOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary cursor-pointer"
          >
            <Layers className="h-4 w-4 text-primary" />
            <span>শ্রেণি পরিচালনা</span>
          </button>
          <button
            type="button"
            onClick={() => setIsBulkModalOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-primary/30 bg-accent px-3.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-primary/15 cursor-pointer"
          >
            <UsersRound className="h-4 w-4" />
            <span>একাধিক যুক্ত</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-xs transition-opacity hover:opacity-90 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>নতুন শিক্ষার্থী</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            title="তালিকা প্রিন্ট করুন"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span className="hidden sm:inline">প্রিন্ট</span>
          </button>
        </div>
      </div>

      {/* আধুনিক শ্রেণি সিলেকশন প্যানেল */}
      <div className="no-print rounded-2xl border border-border bg-card shadow-xs">
        {/* প্যানেল হেডার: বর্তমান নির্বাচিত শ্রেণি + দ্রুত ড্রপডাউন + গ্রিড টগল */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            {activeClass && (
              <button
                type="button"
                onClick={() => {
                  setSelectedClassId("ALL");
                  setSelectedSection("ALL");
                  setShowClassGrid(true);
                }}
                title="সকল শ্রেণিতে ফিরুন"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-foreground">
                  {activeClass ? activeClass.name : "সকল শ্রেণি ও বিভাগ"}
                </h2>
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
                  {toBnDigits(
                    activeClass
                      ? (studentCountByClass[activeClass.id] ?? 0)
                      : students.length
                  )}{" "}
                  জন
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                {activeClass
                  ? `শাখাসমূহ: ${activeClass.sections.join(", ")}`
                  : `মোট ${toBnDigits(classes.length)}টি শ্রেণি ও বিভাগ`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* দ্রুত শ্রেণি পরিবর্তন ড্রপডাউন */}
            <select
              value={selectedClassId}
              onChange={(e) => selectClass(e.target.value)}
              aria-label="দ্রুত শ্রেণি পরিবর্তন"
              className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
            >
              <option value="ALL">
                সকল শ্রেণি ({toBnDigits(students.length)})
              </option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} ({toBnDigits(studentCountByClass[cls.id] ?? 0)})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowClassGrid((v) => !v)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-secondary cursor-pointer"
            >
              <span>{showClassGrid ? "কার্ড লুকান" : "সব শ্রেণি দেখুন"}</span>
              {showClassGrid ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* ভিজ্যুয়াল শ্রেণি কার্ড গ্রিড */}
        {showClassGrid && (
          <div className="grid grid-cols-2 gap-2.5 p-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
            <button
              type="button"
              onClick={() => selectClass("ALL")}
              className={cn(
                "group flex flex-col justify-between rounded-xl border p-3 text-left transition-all cursor-pointer",
                selectedClassId === "ALL"
                  ? "border-primary bg-primary/10 ring-1 ring-primary"
                  : "border-border bg-background/60 hover:border-primary/40 hover:bg-secondary/50"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-bold text-foreground">
                  সকল শ্রেণি
                </span>
                <span
                  className={cn(
                    "rounded-md px-1.5 py-0.5 text-[11px] font-bold",
                    selectedClassId === "ALL"
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-muted-foreground"
                  )}
                >
                  {toBnDigits(students.length)}
                </span>
              </div>
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                সব বিভাগ একসাথে
              </p>
            </button>

            {classes.map((cls) => {
              const count = studentCountByClass[cls.id] ?? 0;
              const isSelected = selectedClassId === cls.id;
              return (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => selectClass(cls.id)}
                  className={cn(
                    "group flex flex-col justify-between rounded-xl border p-3 text-left transition-all cursor-pointer",
                    isSelected
                      ? "border-primary bg-primary/10 ring-1 ring-primary"
                      : "border-border bg-background/60 hover:border-primary/40 hover:bg-secondary/50"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-bold text-foreground">
                      {cls.name}
                    </span>
                    <span
                      className={cn(
                        "rounded-md px-1.5 py-0.5 text-[11px] font-bold",
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : count > 0
                            ? "bg-accent text-accent-foreground"
                            : "bg-secondary text-muted-foreground"
                      )}
                    >
                      {toBnDigits(count)}
                    </span>
                  </div>
                  <p className="mt-1.5 truncate text-[11px] text-muted-foreground">
                    শাখা: {cls.sections.join(", ")}
                  </p>
                </button>
              );
            })}
          </div>
        )}

        {/* শাখা ফিল্টার + সার্চ বার */}
        <div className="flex flex-col gap-3 border-t border-border bg-secondary/25 px-4 py-3 sm:flex-row sm:items-center sm:px-5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="নাম, পিতার নাম, মোবাইল বা ঠিকানা দিয়ে খুঁজুন..."
              className="h-10 w-full rounded-xl border border-input bg-background pr-3 pl-10 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {activeClass && activeClass.sections.length > 1 && (
            <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-background p-1">
              <button
                type="button"
                onClick={() => setSelectedSection("ALL")}
                className={cn(
                  "rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                  selectedSection === "ALL"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                সকল শাখা
              </button>
              {activeClass.sections.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setSelectedSection(sec)}
                  className={cn(
                    "rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                    selectedSection === sec
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  শাখা {sec}
                </button>
              ))}
            </div>
          )}

          <div className="text-xs font-medium text-muted-foreground">
            প্রদর্শিত:{" "}
            <span className="font-bold text-foreground">
              {toBnDigits(filtered.length)}
            </span>{" "}
            জন
          </div>
        </div>
      </div>

      {/* মোবাইল কার্ড ভিউ (md-এর নিচে) */}
      <div className="no-print space-y-3 md:hidden">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            {activeClass
              ? `"${activeClass.name}"-এ এখনো কোনো শিক্ষার্থী যুক্ত করা হয়নি।`
              : "কোনো শিক্ষার্থী পাওয়া যায়নি।"}
          </div>
        ) : (
          filtered.map((student) => (
            <div
              key={student.id}
              className="rounded-2xl border border-border bg-card p-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-bold text-primary">
                    {toBnDigits(student.roll)}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground">
                      {student.name}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      পিতা: {student.fatherName}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-lg bg-accent px-2 py-1 text-[11px] font-semibold text-accent-foreground">
                  {student.className} ({student.section})
                </span>
              </div>

              <div className="mt-3 space-y-1.5 border-t border-border pt-3 text-xs text-muted-foreground">
                <a
                  href={`tel:${student.phone}`}
                  className="inline-flex items-center gap-1.5 font-medium text-foreground hover:text-primary"
                >
                  <Phone className="h-3.5 w-3.5 text-primary" />
                  <span>{student.phone}</span>
                </a>
                <p className="flex items-start gap-1.5">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{student.address}</span>
                </p>
              </div>

              <div className="mt-3 flex items-center justify-end gap-2 border-t border-border pt-2.5">
                <button
                  type="button"
                  onClick={() => openEditModal(student)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-secondary cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>সম্পাদনা</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(student)}
                  disabled={isPending}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-destructive/20 bg-destructive/5 px-3 text-xs font-medium text-destructive hover:bg-destructive/15 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>মুছুন</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* ডেস্কটপ ও প্রিন্ট টেবিল (md এবং তার উপরে + প্রিন্টে সবসময়) */}
      <div className="hidden overflow-hidden rounded-2xl border border-border bg-card shadow-xs md:block print:block print:rounded-none print:border-none print:shadow-none">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-secondary/60 text-xs font-semibold text-muted-foreground">
                <th className="px-4 py-3.5">রোল</th>
                <th className="px-4 py-3.5">শিক্ষার্থীর নাম</th>
                <th className="px-4 py-3.5">পিতার নাম</th>
                <th className="px-4 py-3.5">শ্রেণি ও শাখা</th>
                <th className="px-4 py-3.5">মোবাইল নম্বর</th>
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
                    {activeClass
                      ? `"${activeClass.name}"-এ এখনো কোনো শিক্ষার্থী যুক্ত করা হয়নি। উপরের "নতুন শিক্ষার্থী" বা "একাধিক যুক্ত" বাটনে ক্লিক করুন।`
                      : "কোনো শিক্ষার্থী পাওয়া যায়নি।"}
                  </td>
                </tr>
              ) : (
                filtered.map((student) => (
                  <tr
                    key={student.id}
                    className="transition-colors hover:bg-secondary/40"
                  >
                    <td className="px-4 py-3.5 font-semibold text-foreground">
                      {toBnDigits(student.roll)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="no-print flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                          <UserRound className="h-4 w-4" />
                        </div>
                        <span className="font-semibold text-foreground">
                          {student.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-foreground">
                      {student.fatherName}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center rounded-md bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground">
                        {student.className} ({student.section})
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1.5 text-foreground">
                        <Phone className="no-print h-3.5 w-3.5 text-muted-foreground" />
                        {student.phone}
                      </span>
                    </td>
                    <td className="max-w-xs px-4 py-3.5 text-muted-foreground">
                      <span className="inline-flex items-start gap-1.5">
                        <MapPin className="no-print mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <span>{student.address}</span>
                      </span>
                    </td>
                    <td className="no-print px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(student)}
                          title="সম্পাদনা করুন"
                          className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(student)}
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

      {/* একক শিক্ষার্থী যুক্ত / সম্পাদনা মডাল */}
      {isSingleModalOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-4 shadow-xl sm:p-6">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <h2 className="text-lg font-bold text-foreground">
                {editingId
                  ? "শিক্ষার্থীর তথ্য সম্পাদনা"
                  : "নতুন শিক্ষার্থী যুক্ত করুন"}
              </h2>
              <button
                type="button"
                onClick={() => setIsSingleModalOpen(false)}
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
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">
                    শ্রেণি / বিভাগ *
                  </label>
                  <select
                    required
                    value={form.classId}
                    onChange={(e) => handleFormClassChange(e.target.value)}
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-foreground">
                      শাখা
                    </label>
                    <select
                      value={form.section}
                      onChange={(e) => handleFormSectionChange(e.target.value)}
                      className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      {formClassSections.map((sec) => (
                        <option key={sec} value={sec}>
                          {sec}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-foreground">
                      রোল নং *
                    </label>
                    <input
                      required
                      type="number"
                      min={1}
                      value={form.roll}
                      onChange={(e) =>
                        setForm({ ...form, roll: e.target.value })
                      }
                      className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">
                    শিক্ষার্থীর পূর্ণ নাম *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="যেমন: মোহাম্মদ আব্দুল্লাহ"
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">
                    পিতার নাম *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.fatherName}
                    onChange={(e) =>
                      setForm({ ...form, fatherName: e.target.value })
                    }
                    placeholder="যেমন: মোঃ আবুল কাশেম"
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">
                    অভিভাবকের মোবাইল নম্বর *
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

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">
                    স্থায়ী / বর্তমান ঠিকানা *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={form.address}
                    onChange={(e) =>
                      setForm({ ...form, address: e.target.value })
                    }
                    placeholder="গ্রাম, ডাকঘর, উপজেলা, জেলা"
                    className="w-full rounded-lg border border-input bg-background p-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setIsSingleModalOpen(false)}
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

      {/* শ্রেণি পরিচালনা মডাল */}
      {isClassManagerOpen && (
        <ClassManagerModal
          classes={classes}
          studentCountByClass={studentCountByClass}
          onClassesChange={(next) => {
            setClasses(next);
            if (
              selectedClassId !== "ALL" &&
              !next.some((c) => c.id === selectedClassId)
            ) {
              setSelectedClassId("ALL");
            }
          }}
          onClose={() => setIsClassManagerOpen(false)}
        />
      )}

      {/* একসাথে একাধিক শিক্ষার্থী যুক্ত মডাল */}
      {isBulkModalOpen && (
        <BulkStudentModal
          classes={classes}
          defaultClassId={
            selectedClassId !== "ALL" ? selectedClassId : defaultClassId
          }
          getNextRoll={getNextRoll}
          onSuccess={(created) => {
            setStudents((prev) => [...prev, ...created]);
            if (created[0]?.classId) {
              selectClass(created[0].classId);
            }
          }}
          onClose={() => setIsBulkModalOpen(false)}
        />
      )}

      {/* ক্লাস প্রমোশন মডাল */}
      <ClassPromotionModal
        isOpen={isPromotionModalOpen}
        defaultClassId={selectedClassId !== "ALL" ? selectedClassId : undefined}
        onClose={() => setIsPromotionModalOpen(false)}
      />
    </div>
  );
}
