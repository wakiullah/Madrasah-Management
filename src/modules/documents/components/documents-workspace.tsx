"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  FileText,
  Award,
  FileBadge2,
  Send,
  IdCard,
  Printer,
  Save,
  Palette,
  PenLine,
  Upload,
  Trash2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  History,
  Check,
  Download,
  GripVertical,
} from "lucide-react";
import { toBnDigits, cn } from "@/lib/utils";
import { downloadElementAsA4Pdf } from "@/lib/pdf";
import type {
  DocumentsWorkspaceData,
  DocumentType,
  PadLanguagePreset,
  SavedDocumentItem,
} from "../document.service";
import {
  DEFAULT_LANGUAGE_ORDER,
  MadrasaPadHeader,
  MadrasaPadFooter,
  type PadAccentTheme,
  type PadBanglaFont,
  type PadCustomization,
  type PadDesignStyle,
  type PadLanguageKey,
  type PadLogoPosition,
} from "./madrasa-pad-header";
import {
  buildCertificateTemplate,
  buildForwardingTemplate,
  buildTestimonialTemplate,
} from "../templates";
import {
  deleteDocumentAction,
  saveDocumentAction,
  saveInstitutionPadDefaultsAction,
} from "../document.actions";
import { AdmitCardBuilder } from "./admit-card-builder";

const DOC_TABS: Array<{
  key: DocumentType;
  label: string;
  icon: typeof FileText;
}> = [
  { key: "PAD", label: "মাদ্রাসার প্যাড", icon: FileText },
  { key: "TESTIMONIAL", label: "প্রশংসাপত্র", icon: Award },
  { key: "CERTIFICATE", label: "প্রত্যয়নপত্র", icon: FileBadge2 },
  { key: "FORWARDING", label: "অগ্রায়ণপত্র", icon: Send },
  { key: "ADMIT_CARD", label: "প্রবেশপত্র", icon: IdCard },
];

const DOC_TYPE_LABELS: Record<DocumentType, string> = {
  PAD: "মাদ্রাসার প্যাড",
  TESTIMONIAL: "প্রশংসাপত্র",
  CERTIFICATE: "প্রত্যয়নপত্র",
  FORWARDING: "অগ্রায়ণপত্র",
  ADMIT_CARD: "প্রবেশপত্র",
};

const ACCENT_SWATCHES: Array<{
  key: PadAccentTheme;
  label: string;
  dot: string;
}> = [
  { key: "emerald", label: "মাদ্রাসা সবুজ", dot: "bg-emerald-700" },
  { key: "teal", label: "রয়েল টিল", dot: "bg-teal-700" },
  { key: "navy", label: "নেভি ব্লু", dot: "bg-blue-900" },
  { key: "classic", label: "সাদা-কালো", dot: "bg-slate-900" },
];

export function DocumentsWorkspace({
  data,
  initialDateBn,
  initialYearBn,
}: {
  data: DocumentsWorkspaceData;
  initialDateBn: string;
  initialYearBn: string;
}) {
  const [activeTab, setActiveTab] = useState<DocumentType>("PAD");
  const [editorMode, setEditorMode] = useState<"content" | "design">("content");
  const [savedDocs, setSavedDocs] = useState<SavedDocumentItem[]>(
    data.savedDocuments
  );
  const [serialCounter, setSerialCounter] = useState(data.nextSerial);

  const [draggedLangKey, setDraggedLangKey] = useState<PadLanguageKey | null>(
    null
  );
  const [padConfig, setPadConfig] = useState<PadCustomization>({
    designStyle: "banner",
    preset: "MIXED",
    showBn: true,
    showEn: true,
    showAr: true,
    languageOrder: DEFAULT_LANGUAGE_ORDER,
    nameBn: data.institution.nameBn,
    nameEn: data.institution.nameEn,
    nameAr: data.institution.nameAr,
    address: data.institution.address,
    addressEn: "",
    phone: data.institution.phone,
    email: data.institution.email,
    eiinOrCode: data.institution.eiinOrCode,
    establishedYear: data.institution.establishedYear,
    padTopText: data.institution.padTopText,
    logoUrl: data.institution.logoUrl || "",
    logoPosition: "left",
    banglaFont: "formal",
    accent: "emerald",
    showWatermark: true,
  });

  const [selectedStudentId, setSelectedStudentId] = useState(
    data.students[0]?.id ?? ""
  );
  const [memoNo, setMemoNo] = useState(
    `স্মারক/${initialYearBn}/${toBnDigits(data.nextSerial)}`
  );
  const [issueDate, setIssueDate] = useState(initialDateBn);
  const [title, setTitle] = useState("জরুরি নোটিশ");
  const [recipient, setRecipient] = useState("");
  const [body, setBody] = useState(
    "সকল শিক্ষার্থী ও অভিভাবকদের অবগতির জন্য জানানো যাচ্ছে যে, আগামী রবিবার থেকে নিয়মিত শ্রেণি কার্যক্রম যথাসময়ে শুরু হবে।\n\nসকলকে নির্ধারিত সময়ে প্রতিষ্ঠানে উপস্থিত থাকার জন্য অনুরোধ করা হলো।"
  );

  const a4SheetRef = useRef<HTMLDivElement | null>(null);
  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const [previewScale, setPreviewScale] = useState(1);

  useEffect(() => {
    const el = previewContainerRef.current;
    if (!el) return;

    const updateScale = () => {
      const w = el.clientWidth;
      if (w > 0) {
        setPreviewScale(Math.min(1, w / 794));
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const selectedStudent = data.students.find((s) => s.id === selectedStudentId);

  function applyTemplate(
    tab: DocumentType,
    preset: PadLanguagePreset,
    studentId?: string
  ) {
    const stu = data.students.find(
      (s) => s.id === (studentId ?? selectedStudentId)
    );
    const ctx = {
      student: stu,
      institutionNameBn: padConfig.nameBn,
      institutionNameEn: padConfig.nameEn,
      institutionNameAr: padConfig.nameAr,
      session: data.institution.activeSession,
    };

    if (tab === "TESTIMONIAL") {
      const tpl = buildTestimonialTemplate(preset, ctx);
      setTitle(tpl.title);
      setRecipient("");
      setBody(tpl.body);
    } else if (tab === "CERTIFICATE") {
      const tpl = buildCertificateTemplate(preset, ctx);
      setTitle(tpl.title);
      setRecipient("");
      setBody(tpl.body);
    } else if (tab === "FORWARDING") {
      const tpl = buildForwardingTemplate(preset, ctx);
      setTitle(tpl.title);
      setRecipient(tpl.recipient);
      setBody(tpl.body);
    } else if (tab === "PAD") {
      setRecipient("");
      if (preset === "EN") {
        setTitle("OFFICIAL NOTICE");
        setBody(
          "This is to inform all students, teachers, and guardians that regular classes will resume as scheduled."
        );
      } else if (preset === "AR") {
        setTitle("إعلان هام");
        setBody(
          "نحيط جميع الطلاب وأولياء الأمور علماً بأن الدراسة ستنتظم وفق الجدول المحدد."
        );
      } else {
        setTitle("জরুরি নোটিশ");
        setBody(
          "সকল শিক্ষার্থী ও অভিভাবকদের অবগতির জন্য জানানো যাচ্ছে যে, আগামী রবিবার থেকে নিয়মিত শ্রেণি কার্যক্রম যথাসময়ে শুরু হবে।\n\nসকলকে নির্ধারিত সময়ে প্রতিষ্ঠানে উপস্থিত থাকার জন্য অনুরোধ করা হলো।"
        );
      }
    }
  }

  function handleTabChange(nextTab: DocumentType) {
    setActiveTab(nextTab);
    setFeedback(null);
    if (nextTab !== "ADMIT_CARD") {
      applyTemplate(nextTab, padConfig.preset);
    }
  }

  function handlePresetChange(nextPreset: PadLanguagePreset) {
    setPadConfig((prev) => ({
      ...prev,
      preset: nextPreset,
      showBn: nextPreset === "BN" || nextPreset === "MIXED" ? true : prev.showBn,
      showEn: nextPreset === "EN" ? true : prev.showEn,
      showAr: nextPreset === "AR" ? true : prev.showAr,
    }));
    if (activeTab !== "ADMIT_CARD") {
      applyTemplate(activeTab, nextPreset);
    }
  }

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSize = 240;
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL("image/png");
          setPadConfig((prev) => ({ ...prev, logoUrl: dataUrl }));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function handleSavePadDefaults() {
    setFeedback(null);
    startTransition(async () => {
      const res = await saveInstitutionPadDefaultsAction({
        nameBn: padConfig.nameBn,
        nameEn: padConfig.nameEn,
        nameAr: padConfig.nameAr,
        address: padConfig.address,
        phone: padConfig.phone,
        padTopText: padConfig.padTopText,
        logoUrl: padConfig.logoUrl,
      });
      setFeedback({
        type: res.success ? "success" : "error",
        text: res.message,
      });
    });
  }

  async function handleSaveDocument() {
    setFeedback(null);
    setIsExportingPdf(true);

    try {
      const res = await saveDocumentAction({
        type: activeTab,
        memoNo,
        issueDate,
        title,
        studentName:
          activeTab === "TESTIMONIAL" || activeTab === "CERTIFICATE"
            ? (selectedStudent?.name ?? "")
            : "",
        recipient,
        body,
        languagePreset: padConfig.preset,
      });

      if (a4SheetRef.current) {
        await downloadElementAsA4Pdf(
          a4SheetRef.current,
          `${title || DOC_TYPE_LABELS[activeTab]}-${memoNo}`
        );
      }

      if (res.success && res.record) {
        setSavedDocs((prev) => [res.record!, ...prev]);
        const nextNum = serialCounter + 1;
        setSerialCounter(nextNum);
        setMemoNo(`স্মারক/${initialYearBn}/${toBnDigits(nextNum)}`);
      }

      setFeedback({
        type: res.success ? "success" : "error",
        text: res.success
          ? "ডকুমেন্ট সংরক্ষিত হয়েছে এবং A4 PDF ডাউনলোড শুরু হয়েছে।"
          : res.message,
      });
    } catch (err) {
      console.error("PDF download error:", err);
      setFeedback({
        type: "error",
        text: "PDF তৈরি করতে সমস্যা হয়েছে। অনুগ্রহ করে প্রিন্ট বাটন ব্যবহার করুন।",
      });
    } finally {
      setIsExportingPdf(false);
    }
  }

  function handleLoadSavedDoc(doc: SavedDocumentItem) {
    setActiveTab(doc.type);
    setEditorMode("content");
    setMemoNo(doc.memoNo);
    setIssueDate(doc.issueDate);
    setTitle(doc.title);
    setRecipient(doc.recipient);
    setBody(doc.body);
    setPadConfig((prev) => ({ ...prev, preset: doc.languagePreset }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleDeleteSavedDoc(id: string) {
    const ok = window.confirm("সংরক্ষিত ডকুমেন্টটি মুছে ফেলতে চান?");
    if (!ok) return;

    startTransition(async () => {
      const res = await deleteDocumentAction(id);
      if (res.success) {
        setSavedDocs((prev) => prev.filter((d) => d.id !== id));
      }
    });
  }

  const isArabicBody = padConfig.preset === "AR";
  const isEnglishBody = padConfig.preset === "EN";
  const bodyFontClass = isArabicBody
    ? "font-ar-formal text-lg leading-loose"
    : isEnglishBody
      ? "font-en-formal text-sm leading-relaxed"
      : padConfig.banglaFont === "formal"
        ? "font-bn-formal text-[15px] leading-relaxed"
        : "font-sans text-sm leading-relaxed";

  return (
    <div className="space-y-4">
      {/* কম্প্যাক্ট হেডার + সরাসরি ৫টি ডকুমেন্ট ট্যাব */}
      <div className="no-print flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            প্যাড ও সনদপত্র
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            ডকুমেন্ট বেছে নিন, বাম পাশে সম্পাদনা করুন এবং ডান পাশে লাইভ A4 প্রিভিউ দেখে প্রিন্ট করুন
          </p>
        </div>

        {/* দ্রুত ভাষা সুইচার + প্রিন্ট */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-border bg-card p-1">
            {(
              [
                { key: "BN", label: "বাংলা" },
                { key: "EN", label: "EN" },
                { key: "AR", label: "عربي" },
                { key: "MIXED", label: "মিশ্র" },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => handlePresetChange(item.key)}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer",
                  padConfig.preset === item.key
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          {activeTab !== "ADMIT_CARD" && (
            <>
              <button
                type="button"
                onClick={handleSaveDocument}
                disabled={isPending || isExportingPdf}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:bg-secondary disabled:opacity-60 cursor-pointer"
              >
                {isExportingPdf ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                ) : (
                  <Download className="h-3.5 w-3.5 text-primary" />
                )}
                <span>{isExportingPdf ? "PDF তৈরি হচ্ছে..." : "সংরক্ষণ ও PDF"}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-xs hover:opacity-90 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>প্রিন্ট</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* ৫টি ডকুমেন্ট ট্যাব (পরিষ্কার এক সারিতে) */}
      <div className="no-print flex gap-1.5 overflow-x-auto rounded-2xl border border-border bg-card p-1.5">
        {DOC_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleTabChange(tab.key)}
              className={cn(
                "inline-flex shrink-0 flex-1 items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer sm:text-sm",
                isActive
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ফিডব্যাক বার্তা */}
      {feedback && (
        <div
          className={`no-print flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "border-destructive/30 bg-destructive/10 text-destructive"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* প্রবেশপত্র ট্যাব */}
      {activeTab === "ADMIT_CARD" ? (
        <AdmitCardBuilder
          institution={data.institution}
          classes={data.classes}
          students={data.students}
          examRoutines={data.examRoutines}
        />
      ) : (
        /* স্টুডিও স্প্লিট-স্ক্রিন: বামে এডিটর/ডিজাইন, ডানে সরাসরি A4 প্রিভিউ */
        <div className="grid items-start gap-5 xl:grid-cols-12">
          {/* বাম প্যানেল (৫ কলাম): ২টি সাব-ট্যাব — লেখা ও তথ্য | প্যাড ও লোগো */}
          <div className="no-print overflow-hidden rounded-2xl border border-border bg-card shadow-xs xl:col-span-5">
            <div className="grid grid-cols-2 border-b border-border bg-secondary/40 p-1.5">
              <button
                type="button"
                onClick={() => setEditorMode("content")}
                className={cn(
                  "inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-all cursor-pointer",
                  editorMode === "content"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <PenLine className="h-3.5 w-3.5 text-primary" />
                <span>লেখা ও তথ্য</span>
              </button>
              <button
                type="button"
                onClick={() => setEditorMode("design")}
                className={cn(
                  "inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-all cursor-pointer",
                  editorMode === "design"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Palette className="h-3.5 w-3.5 text-primary" />
                <span>প্যাড ও লোগো</span>
              </button>
            </div>

            {editorMode === "content" ? (
              <div className="space-y-4 p-5">
                {(activeTab === "TESTIMONIAL" || activeTab === "CERTIFICATE") && (
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-foreground">
                      শিক্ষার্থী নির্বাচন করুন (অটো-ফিল)
                    </label>
                    <select
                      value={selectedStudentId}
                      onChange={(e) => {
                        setSelectedStudentId(e.target.value);
                        applyTemplate(activeTab, padConfig.preset, e.target.value);
                      }}
                      className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm font-medium text-foreground focus:border-primary focus:outline-none"
                    >
                      {data.students.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.className} (রোল {toBnDigits(s.roll)}) — {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-foreground">
                      স্মারক / রেফারেন্স নং
                    </label>
                    <input
                      type="text"
                      value={memoNo}
                      onChange={(e) => setMemoNo(e.target.value)}
                      className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-foreground">
                      তারিখ
                    </label>
                    <input
                      type="text"
                      value={issueDate}
                      onChange={(e) => setIssueDate(e.target.value)}
                      className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">
                    ডকুমেন্টের শিরোনাম
                  </label>
                  <input
                    type="text"
                    dir={isArabicBody ? "rtl" : "ltr"}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm font-semibold text-foreground focus:border-primary focus:outline-none"
                  />
                </div>

                {activeTab === "FORWARDING" && (
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-foreground">
                      প্রাপক (বরাবর)
                    </label>
                    <textarea
                      rows={3}
                      dir={isArabicBody ? "rtl" : "ltr"}
                      value={recipient}
                      onChange={(e) => setRecipient(e.target.value)}
                      className="w-full rounded-xl border border-input bg-background p-3 text-sm text-foreground focus:border-primary focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">
                    মূল লেখা
                  </label>
                  <textarea
                    rows={9}
                    dir={isArabicBody ? "rtl" : "ltr"}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    className="w-full rounded-xl border border-input bg-background p-3 text-sm leading-relaxed text-foreground focus:border-primary focus:outline-none"
                  />
                </div>
              </div>
            ) : (
              /* প্যাড ও লোগো ডিজাইন ট্যাব (কম্প্যাক্ট ও গোছানো) */
              <div className="space-y-4 p-5">
                {/* প্যাড ডিজাইন স্টাইল (ব্যানার বনাম ক্লাসিক সাদা) */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">
                    প্যাড ডিজাইন স্টাইল
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        {
                          key: "banner",
                          label: "ব্যানার প্যাড (মাদ্রাসা)",
                        },
                        {
                          key: "classic",
                          label: "ক্লাসিক সাদা প্যাড",
                        },
                      ] as const
                    ).map((st) => (
                      <button
                        key={st.key}
                        type="button"
                        onClick={() =>
                          setPadConfig({
                            ...padConfig,
                            designStyle: st.key as PadDesignStyle,
                          })
                        }
                        className={cn(
                          "rounded-xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer",
                          padConfig.designStyle === st.key
                            ? "border-primary bg-primary text-primary-foreground shadow-xs"
                            : "border-border bg-background text-foreground hover:bg-secondary"
                        )}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                {padConfig.preset === "MIXED" && (
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-foreground">
                      প্যাডের ভাষা ও অবস্থান (ড্র্যাগ করে ক্রম পরিবর্তন করুন)
                    </label>
                    <div className="space-y-1.5">
                      {(padConfig.languageOrder ?? DEFAULT_LANGUAGE_ORDER).map(
                        (langKey, idx) => {
                          const meta =
                            langKey === "ar"
                              ? { field: "showAr" as const, label: "আরবি নাম" }
                              : langKey === "en"
                                ? { field: "showEn" as const, label: "ইংরেজি নাম" }
                                : { field: "showBn" as const, label: "বাংলা নাম" };

                          return (
                            <div
                              key={langKey}
                              draggable
                              onDragStart={() => setDraggedLangKey(langKey)}
                              onDragOver={(e) => e.preventDefault()}
                              onDrop={() => {
                                if (!draggedLangKey || draggedLangKey === langKey) {
                                  setDraggedLangKey(null);
                                  return;
                                }
                                setPadConfig((prev) => {
                                  const curr = [
                                    ...(prev.languageOrder ?? DEFAULT_LANGUAGE_ORDER),
                                  ];
                                  const from = curr.indexOf(draggedLangKey);
                                  const to = curr.indexOf(langKey);
                                  if (from >= 0 && to >= 0) {
                                    curr.splice(from, 1);
                                    curr.splice(to, 0, draggedLangKey);
                                  }
                                  return { ...prev, languageOrder: curr };
                                });
                                setDraggedLangKey(null);
                              }}
                              className={cn(
                                "flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition-all cursor-grab active:cursor-grabbing",
                                padConfig[meta.field]
                                  ? "border-primary/40 bg-primary/5 text-foreground"
                                  : "border-border bg-background text-muted-foreground opacity-75"
                              )}
                            >
                              <div className="flex items-center gap-2">
                                <GripVertical className="h-4 w-4 text-muted-foreground" />
                                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-secondary text-[10px] font-bold">
                                  {toBnDigits(idx + 1)}
                                </span>
                                <span>{meta.label}</span>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  setPadConfig((prev) => ({
                                    ...prev,
                                    [meta.field]: !prev[meta.field],
                                  }))
                                }
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer",
                                  padConfig[meta.field]
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-border bg-card text-muted-foreground"
                                )}
                              >
                                {padConfig[meta.field] && (
                                  <Check className="h-3 w-3" />
                                )}
                                <span>
                                  {padConfig[meta.field] ? "চালু" : "বন্ধ"}
                                </span>
                              </button>
                            </div>
                          );
                        }
                      )}
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      বাংলা নাম
                    </label>
                    <input
                      type="text"
                      value={padConfig.nameBn}
                      onChange={(e) =>
                        setPadConfig({ ...padConfig, nameBn: e.target.value })
                      }
                      className="h-9 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      ইংরেজি নাম
                    </label>
                    <input
                      type="text"
                      value={padConfig.nameEn}
                      onChange={(e) =>
                        setPadConfig({ ...padConfig, nameEn: e.target.value })
                      }
                      placeholder="Darul Ulum Ideal Madrasa"
                      className="h-9 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      আরবি নাম (Noto Naskh Arabic)
                    </label>
                    <input
                      type="text"
                      dir="rtl"
                      value={padConfig.nameAr}
                      onChange={(e) =>
                        setPadConfig({ ...padConfig, nameAr: e.target.value })
                      }
                      placeholder="المدرسة المثالية دار العلوم"
                      className="font-ar-formal h-9 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      উপরের শিরোনাম (বিসমিল্লাহ)
                    </label>
                    <input
                      type="text"
                      value={padConfig.padTopText}
                      onChange={(e) =>
                        setPadConfig({
                          ...padConfig,
                          padTopText: e.target.value,
                        })
                      }
                      className="h-9 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-foreground">
                        ফুটার ইমেইল
                      </label>
                      <input
                        type="email"
                        value={padConfig.email}
                        onChange={(e) =>
                          setPadConfig({ ...padConfig, email: e.target.value })
                        }
                        placeholder="info@madrasa.edu.bd"
                        className="h-9 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-foreground">
                        ফুটার মোবাইল
                      </label>
                      <input
                        type="text"
                        value={padConfig.phone}
                        onChange={(e) =>
                          setPadConfig({ ...padConfig, phone: e.target.value })
                        }
                        placeholder="০১৭০০-০০০০০০"
                        className="h-9 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* ফন্ট ও রঙ */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      বাংলা ফন্ট
                    </label>
                    <select
                      value={padConfig.banglaFont}
                      onChange={(e) =>
                        setPadConfig({
                          ...padConfig,
                          banglaFont: e.target.value as PadBanglaFont,
                        })
                      }
                      className="h-9 w-full rounded-xl border border-input bg-background px-2.5 text-xs font-medium text-foreground"
                    >
                      <option value="formal">প্রাতিষ্ঠানিক (Serif)</option>
                      <option value="modern">আধুনিক (Sans)</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      প্যাডের রঙ
                    </label>
                    <div className="flex h-9 items-center gap-2 rounded-xl border border-input bg-background px-2.5">
                      {ACCENT_SWATCHES.map((swatch) => (
                        <button
                          key={swatch.key}
                          type="button"
                          title={swatch.label}
                          onClick={() =>
                            setPadConfig({ ...padConfig, accent: swatch.key })
                          }
                          className={cn(
                            "h-5 w-5 rounded-full transition-transform cursor-pointer",
                            swatch.dot,
                            padConfig.accent === swatch.key
                              ? "scale-110 ring-2 ring-primary ring-offset-2 ring-offset-background"
                              : "opacity-70 hover:opacity-100"
                          )}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* লোগো আপলোড ও পজিশন */}
                <div className="space-y-2.5 rounded-xl border border-border bg-secondary/30 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-secondary cursor-pointer">
                      <Upload className="h-3.5 w-3.5 text-primary" />
                      <span>
                        {padConfig.logoUrl ? "লোগো পরিবর্তন" : "লোগো আপলোড"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                    </label>

                    {padConfig.logoUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setPadConfig({ ...padConfig, logoUrl: "" })
                        }
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-destructive/30 px-2.5 text-xs font-medium text-destructive hover:bg-destructive/10 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>সরান</span>
                      </button>
                    )}

                    <label className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-foreground cursor-pointer">
                      <input
                        type="checkbox"
                        checked={padConfig.showWatermark}
                        onChange={(e) =>
                          setPadConfig({
                            ...padConfig,
                            showWatermark: e.target.checked,
                          })
                        }
                        className="h-3.5 w-3.5 rounded accent-primary"
                      />
                      <span>ওয়াটারমার্ক</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { key: "left", label: "বাম পাশে" },
                        { key: "center", label: "মাঝখানে" },
                        { key: "both", label: "উভয় পাশে" },
                      ] as const
                    ).map((pos) => (
                      <button
                        key={pos.key}
                        type="button"
                        onClick={() =>
                          setPadConfig({
                            ...padConfig,
                            logoPosition: pos.key as PadLogoPosition,
                          })
                        }
                        className={cn(
                          "rounded-lg border py-1.5 text-[11px] font-semibold transition-all cursor-pointer",
                          padConfig.logoPosition === pos.key
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSavePadDefaults}
                  disabled={isPending}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-xs hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  {isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>এই প্যাড ও লোগো ডিফল্ট হিসেবে সংরক্ষণ করুন</span>
                </button>
              </div>
            )}
          </div>

          {/* ডান প্যানেল (৭ কলাম): পরিষ্কার ফুল-ব্লিড A4 লাইভ ক্যানভাস */}
          <div className="xl:sticky xl:top-20 xl:col-span-7 print:static print:col-span-12">
            <div className="rounded-2xl border border-border bg-secondary/45 p-3 sm:p-5 print:rounded-none print:border-none print:bg-transparent print:p-0">
              <div className="no-print mb-3 flex items-center justify-between px-1 text-xs text-muted-foreground">
                <span className="font-semibold">লাইভ ফুল A4 প্রিভিউ (মার্জিন ছাড়া)</span>
                <span>সংরক্ষণ করলে সরাসরি PDF ডাউনলোড হবে</span>
              </div>

              {/* আসল ফুল-ব্লিড A4 পেজ (ফিক্সড 794px প্রস্থ + রেসপন্সিভ স্কেল, যাতে জুম বা স্ক্রিন বদলালেও লাইন না ভাঙে) */}
              <div
                ref={previewContainerRef}
                className="w-full overflow-hidden print:overflow-visible"
                style={{
                  height:
                    previewScale < 1
                      ? `${Math.round(1123 * previewScale)}px`
                      : undefined,
                }}
              >
                <div
                  style={{
                    transform:
                      previewScale < 1 ? `scale(${previewScale})` : undefined,
                    transformOrigin: "top left",
                    width: "794px",
                  }}
                  className="mx-auto print:w-auto print:!transform-none"
                >
                  <div
                    ref={a4SheetRef}
                    className="relative flex min-h-[1123px] w-[794px] flex-col justify-between overflow-hidden bg-white text-slate-900 shadow-md print:min-h-[297mm] print:w-[210mm] print:shadow-none"
                  >
                {/* ওয়াটারমার্ক লোগো */}
                {padConfig.showWatermark && padConfig.logoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={padConfig.logoUrl}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 object-contain opacity-[0.06]"
                  />
                )}

                {/* উপরের হেডার (এপার থেকে ওপার ফুল-ব্লিড) */}
                <div className="relative z-10 w-full">
                  <MadrasaPadHeader
                    config={padConfig}
                    memoNo={memoNo}
                    issueDate={issueDate}
                    onReorderLanguages={(newOrder) =>
                      setPadConfig((prev) => ({
                        ...prev,
                        languageOrder: newOrder,
                      }))
                    }
                  />

                  {/* টেক্সট এরিয়া (শুধু টেক্সটের জন্য চারপাশে মার্জিন) */}
                  <div className="px-8 pb-6 sm:px-10 print:px-[16mm]">
                    {/* শিরোনাম */}
                    {title.trim() && (
                      <div className="mt-7 text-center">
                        <h3
                          dir={isArabicBody ? "rtl" : "ltr"}
                          className={`inline-block border-b-2 border-slate-800 pb-1 text-xl font-bold text-slate-950 ${
                            isArabicBody
                              ? "font-ar-formal text-2xl"
                              : isEnglishBody
                                ? "font-en-formal uppercase tracking-wider"
                                : padConfig.banglaFont === "formal"
                                  ? "font-bn-formal"
                                  : "font-sans"
                          }`}
                        >
                          {title}
                        </h3>
                      </div>
                    )}

                    {/* প্রাপক */}
                    {activeTab === "FORWARDING" && recipient.trim() && (
                      <div
                        dir={isArabicBody ? "rtl" : "ltr"}
                        className={`mt-6 whitespace-pre-line font-semibold text-slate-800 ${bodyFontClass}`}
                      >
                        {recipient}
                      </div>
                    )}

                    {/* মূল বিষয়বস্তু */}
                    <div
                      dir={isArabicBody ? "rtl" : "ltr"}
                      className={`mt-6 whitespace-pre-line text-justify text-slate-800 ${bodyFontClass}`}
                    >
                      {body}
                    </div>
                  </div>
                </div>

                {/* নিচের স্বাক্ষর ও ফুল-ব্লিড ফুটার বার */}
                <div className="relative z-10 mt-auto w-full">
                  <div
                    dir={isArabicBody ? "rtl" : "ltr"}
                    className="flex justify-end px-8 pt-8 pb-6 sm:px-10 print:px-[16mm]"
                  >
                    <div className="min-w-44 border-t border-slate-600 pt-1.5 text-center text-xs text-slate-800">
                      <p className="font-bold">
                        {data.institution.headName ||
                          data.institution.headTitle}
                      </p>
                      <p className="text-[11px] text-slate-600">
                        {isArabicBody
                          ? "مدير المؤسسة / المهتمم"
                          : isEnglishBody
                            ? "Principal / Head of Institution"
                            : data.institution.headTitle}
                      </p>
                      <p className="text-[11px] text-slate-600">
                        {isArabicBody
                          ? padConfig.nameAr || padConfig.nameBn
                          : isEnglishBody
                            ? padConfig.nameEn || padConfig.nameBn
                            : padConfig.nameBn}
                      </p>
                    </div>
                  </div>

                  {/* ব্যানার প্যাডের নিচের ইমেইল ও মোবাইল ফুটার বার (এপার থেকে ওপার) */}
                  <MadrasaPadFooter config={padConfig} />
                </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* সংরক্ষিত ডকুমেন্ট ইতিহাস */}
      {savedDocs.length > 0 && (
        <div className="no-print rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-bold text-foreground">
              সংরক্ষিত ডকুমেন্টসমূহ ({toBnDigits(savedDocs.length)}টি)
            </h2>
          </div>
          <div className="mt-3 divide-y divide-border overflow-hidden rounded-xl border border-border">
            {savedDocs.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-wrap items-center justify-between gap-3 bg-background/50 px-4 py-3 text-xs sm:text-sm"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">
                      {DOC_TYPE_LABELS[doc.type]}
                    </span>
                    <span className="font-bold text-foreground">
                      {doc.title}
                    </span>
                    {doc.studentName && (
                      <span className="text-muted-foreground">
                        — {doc.studentName}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {doc.memoNo} • তারিখ: {doc.issueDate}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleLoadSavedDoc(doc)}
                    className="rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary cursor-pointer"
                  >
                    খুলুন / প্রিন্ট
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSavedDoc(doc.id)}
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                    title="মুছে ফেলুন"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
