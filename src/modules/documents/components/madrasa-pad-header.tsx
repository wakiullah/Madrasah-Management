"use client";

import { useState } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import type { PadLanguagePreset } from "../document.service";

export type PadLogoPosition = "left" | "center" | "both";
export type PadBanglaFont = "formal" | "modern";
export type PadAccentTheme = "emerald" | "teal" | "navy" | "classic";
export type PadDesignStyle = "banner" | "classic";
export type PadLanguageKey = "ar" | "en" | "bn";

export const DEFAULT_LANGUAGE_ORDER: PadLanguageKey[] = ["ar", "en", "bn"];

export interface PadCustomization {
  designStyle: PadDesignStyle;
  preset: PadLanguagePreset;
  showBn: boolean;
  showEn: boolean;
  showAr: boolean;
  languageOrder?: PadLanguageKey[];
  nameBn: string;
  nameEn: string;
  nameAr: string;
  address: string;
  addressEn: string;
  phone: string;
  email: string;
  eiinOrCode: string;
  establishedYear: string;
  padTopText: string;
  logoUrl: string;
  logoPosition: PadLogoPosition;
  banglaFont: PadBanglaFont;
  accent: PadAccentTheme;
  showWatermark: boolean;
}

const ACCENT_MAP: Record<
  PadAccentTheme,
  {
    border: string;
    title: string;
    subtle: string;
    bannerBg: string;
    bannerLine: string;
    bannerGold: string;
  }
> = {
  emerald: {
    border: "border-emerald-800",
    title: "text-emerald-900",
    subtle: "text-emerald-800",
    bannerBg: "bg-gradient-to-br from-[#026c47] via-[#007a50] to-[#00593a]",
    bannerLine: "bg-[#00744b]",
    bannerGold: "text-amber-300",
  },
  teal: {
    border: "border-teal-800",
    title: "text-teal-900",
    subtle: "text-teal-800",
    bannerBg: "bg-gradient-to-br from-teal-900 via-teal-800 to-teal-950",
    bannerLine: "bg-teal-800",
    bannerGold: "text-amber-300",
  },
  navy: {
    border: "border-blue-900",
    title: "text-blue-950",
    subtle: "text-blue-900",
    bannerBg: "bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950",
    bannerLine: "bg-blue-950",
    bannerGold: "text-amber-300",
  },
  classic: {
    border: "border-slate-900",
    title: "text-slate-950",
    subtle: "text-slate-800",
    bannerBg: "bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950",
    bannerLine: "bg-slate-900",
    bannerGold: "text-slate-200",
  },
};

interface MadrasaPadHeaderProps {
  config: PadCustomization;
  memoNo?: string;
  issueDate?: string;
  compact?: boolean;
  onReorderLanguages?: (newOrder: PadLanguageKey[]) => void;
}

function splitDateBoxes(dateStr?: string): [string, string, string] {
  if (!dateStr) return ["", "", ""];
  const parts = dateStr.split(/[\/\-\.]/);
  return [parts[0] ?? "", parts[1] ?? "", parts[2] ?? ""];
}

export function MadrasaPadHeader({
  config,
  memoNo,
  issueDate,
  compact = false,
  onReorderLanguages,
}: MadrasaPadHeaderProps) {
  const [draggedLang, setDraggedLang] = useState<PadLanguageKey | null>(null);
  const accent = ACCENT_MAP[config.accent];
  const isArabicOnly = config.preset === "AR";
  const isEnglishOnly = config.preset === "EN";

  const showBn =
    config.preset === "BN" || (config.preset === "MIXED" && config.showBn);
  const showEn =
    config.preset === "EN" || (config.preset === "MIXED" && config.showEn);
  const showAr =
    config.preset === "AR" || (config.preset === "MIXED" && config.showAr);

  const bnFontClass =
    config.banglaFont === "formal" ? "font-bn-formal" : "font-sans";

  const order: PadLanguageKey[] =
    config.languageOrder && config.languageOrder.length === 3
      ? config.languageOrder
      : DEFAULT_LANGUAGE_ORDER;

  function handleDropLang(target: PadLanguageKey) {
    if (!onReorderLanguages || !draggedLang || draggedLang === target) {
      setDraggedLang(null);
      return;
    }
    const next = [...order];
    const fromIdx = next.indexOf(draggedLang);
    const toIdx = next.indexOf(target);
    if (fromIdx >= 0 && toIdx >= 0) {
      next.splice(fromIdx, 1);
      next.splice(toIdx, 0, draggedLang);
      onReorderLanguages(next);
    }
    setDraggedLang(null);
  }

  // স্টাইল ১: আধুনিক মাদ্রাসা ব্যানার প্যাড ডিজাইন
  if (config.designStyle === "banner") {
    const [d1, d2, d3] = splitDateBoxes(issueDate);

    const renderBannerLang = (lang: PadLanguageKey) => {
      const dragProps = onReorderLanguages
        ? {
            draggable: true,
            onDragStart: () => setDraggedLang(lang),
            onDragOver: (e: React.DragEvent) => e.preventDefault(),
            onDrop: () => handleDropLang(lang),
            title: "অবস্থান পরিবর্তন করতে ড্র্যাগ করুন",
          }
        : {};

      const dragCursor = onReorderLanguages
        ? "cursor-grab active:cursor-grabbing hover:opacity-90 print:cursor-default"
        : "";

      if (lang === "ar" && showAr && config.nameAr) {
        return (
          <p
            key="ar"
            dir="rtl"
            {...dragProps}
            className={`font-ar-formal text-center font-bold leading-snug ${accent.bannerGold} ${dragCursor} ${
              isArabicOnly
                ? compact
                  ? "text-xl text-white"
                  : "text-2xl sm:text-3xl text-white"
                : compact
                  ? "text-sm"
                  : "text-base sm:text-lg"
            }`}
          >
            {config.nameAr}
          </p>
        );
      }
      if (lang === "en" && showEn && config.nameEn) {
        return (
          <p
            key="en"
            {...dragProps}
            className={`font-en-formal text-center font-bold uppercase tracking-wider leading-snug ${dragCursor} ${
              isEnglishOnly
                ? compact
                  ? "text-lg text-white"
                  : "text-xl sm:text-2xl text-white"
                : `${accent.bannerGold} ${compact ? "text-[10px]" : "text-xs sm:text-sm"}`
            }`}
          >
            {config.nameEn}
          </p>
        );
      }
      if (lang === "bn" && showBn && config.nameBn) {
        return (
          <h2
            key="bn"
            {...dragProps}
            className={`${bnFontClass} text-center font-bold tracking-wide text-white drop-shadow-xs ${dragCursor} ${
              compact ? "text-xl" : "text-2xl sm:text-[30px] leading-tight"
            }`}
          >
            {config.nameBn}
          </h2>
        );
      }
      return null;
    };

    return (
      <div dir={isArabicOnly ? "rtl" : "ltr"} className="text-slate-900">
        {/* মূল রঙিন আধুনিক ব্যানার */}
        <div
          className={`${accent.bannerBg} relative overflow-hidden text-white ${
            compact ? "px-4 py-3" : "px-5 py-4 sm:px-6 sm:py-5"
          }`}
        >
          {/* সূক্ষ্ম ডেকোরেটিভ টপ লাইন */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-white/20" />

          {config.padTopText && !isArabicOnly && !isEnglishOnly && (
            <p className="mb-1.5 text-center text-[11px] font-medium tracking-wide text-white/85">
              {config.padTopText}
            </p>
          )}

          <div className="flex items-center justify-between gap-3">
            {config.logoUrl &&
              (config.logoPosition === "left" ||
                config.logoPosition === "both") && (
                <div
                  className={`shrink-0 overflow-hidden rounded-full border-2 border-white/90 bg-white p-1 shadow-md ring-4 ring-white/15 ${
                    compact ? "h-11 w-11" : "h-14 w-14 sm:h-16 sm:w-16"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={config.logoUrl}
                    alt="লোগো"
                    className="h-full w-full object-contain"
                  />
                </div>
              )}

            <div className="min-w-0 flex-1 space-y-1">
              {config.logoUrl && config.logoPosition === "center" && (
                <div className="mb-1.5 flex justify-center">
                  <div
                    className={`overflow-hidden rounded-full border-2 border-white/90 bg-white p-1 shadow-md ring-4 ring-white/15 ${
                      compact ? "h-11 w-11" : "h-14 w-14 sm:h-16 sm:w-16"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={config.logoUrl}
                      alt="লোগো"
                      className="h-full w-full object-contain"
                    />
                  </div>
                </div>
              )}

              {order.map((lang) => renderBannerLang(lang))}
            </div>

            {config.logoUrl && config.logoPosition === "both" && (
              <div
                className={`shrink-0 overflow-hidden rounded-full border-2 border-white/90 bg-white p-1 shadow-md ring-4 ring-white/15 ${
                  compact ? "h-11 w-11" : "h-14 w-14 sm:h-16 sm:w-16"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={config.logoUrl}
                  alt="লোগো"
                  className="h-full w-full object-contain"
                />
              </div>
            )}
            {config.logoUrl && config.logoPosition === "left" && (
              <div
                className={
                  compact ? "hidden w-11 shrink-0 sm:block" : "hidden w-14 shrink-0 sm:block sm:w-16"
                }
              />
            )}
          </div>

          {/* সারি ৩: EIIN ও ঠিকানা */}
          <div
            className={`mt-2.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 border-t border-white/15 pt-2 text-center text-white/95 ${
              isArabicOnly
                ? "font-ar-formal text-xs"
                : isEnglishOnly
                  ? "font-en-formal text-[11px]"
                  : `${bnFontClass} text-[11px] sm:text-xs`
            }`}
          >
            {config.eiinOrCode && (
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-semibold">
                {isArabicOnly
                  ? `الرمز: ${config.eiinOrCode}`
                  : `EIIN : ${config.eiinOrCode}`}
              </span>
            )}
            {config.address && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3 shrink-0 text-amber-300" />
                <span>
                  {isEnglishOnly
                    ? config.addressEn || config.address
                    : config.address}
                </span>
              </span>
            )}
          </div>
        </div>

        {/* ব্যানারের নিচে চিকন ম্যাচিং বর্ডার লাইন (এপার থেকে ওপার) */}
        <div className={`mt-1 h-[2px] w-full ${accent.bannerLine}`} />

        {/* সূত্র ও বক্সযুক্ত তারিখ (টেক্সটের জন্য ভেতরের মার্জিন) */}
        {(memoNo || issueDate) && (
          <div
            className={`mt-4 flex flex-wrap items-center justify-between gap-2 px-8 text-xs font-semibold text-slate-800 sm:px-10 print:px-[16mm] ${
              isArabicOnly
                ? "font-ar-formal"
                : isEnglishOnly
                  ? "font-en-formal"
                  : bnFontClass
            }`}
          >
            <span>
              {isArabicOnly
                ? `الرقم : ${memoNo || "................"}`
                : isEnglishOnly
                  ? `Ref : ${memoNo || "................"}`
                  : `সূত্র : ${memoNo || "................"}`}
            </span>

            <div className="inline-flex items-center gap-1.5">
              <span>
                {isArabicOnly
                  ? "التاريخ :"
                  : isEnglishOnly
                    ? "Date :"
                    : "তারিখ :"}
              </span>
              <span className="inline-flex h-6 min-w-8 items-center justify-center rounded border border-slate-400 px-1.5 text-[11px]">
                {d1}
              </span>
              <span className="inline-flex h-6 min-w-8 items-center justify-center rounded border border-slate-400 px-1.5 text-[11px]">
                {d2}
              </span>
              <span className="inline-flex h-6 min-w-12 items-center justify-center rounded border border-slate-400 px-2 text-[11px]">
                {d3}
              </span>
            </div>
          </div>
        )}
      </div>
    );
  }

  // স্টাইল ২: ক্লাসিক সাদা প্যাড ডিজাইন
  const topMotto = isArabicOnly
    ? "بسم الله الرحمن الرحيم"
    : isEnglishOnly
      ? "In the Name of Allah, the Most Gracious, the Most Merciful"
      : config.padTopText;

  const logoElement = config.logoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={config.logoUrl}
      alt="প্রতিষ্ঠানের লোগো"
      className={
        compact
          ? "h-12 w-12 shrink-0 object-contain"
          : "h-16 w-16 shrink-0 object-contain sm:h-20 sm:w-20"
      }
    />
  ) : null;

  return (
    <div dir={isArabicOnly ? "rtl" : "ltr"} className="text-slate-900">
      <div
        className={`w-full border-b-[3px] border-double ${accent.border} ${
          compact
            ? "px-4 pt-3 pb-2.5"
            : "px-8 pt-7 pb-4 sm:px-10 print:px-[16mm] print:pt-[12mm]"
        }`}
      >
        {topMotto && (
          <p
            className={`text-center font-semibold ${accent.subtle} ${
              isArabicOnly
                ? "font-ar-formal text-base"
                : isEnglishOnly
                  ? "font-en-formal text-[11px] italic"
                  : `${bnFontClass} text-xs`
            }`}
          >
            {topMotto}
          </p>
        )}

        {logoElement && config.logoPosition === "center" && (
          <div className="my-1.5 flex justify-center">{logoElement}</div>
        )}

        <div className="mt-1 flex items-center justify-between gap-3">
          {logoElement &&
            (config.logoPosition === "left" ||
              config.logoPosition === "both") && <div>{logoElement}</div>}

          <div className="min-w-0 flex-1 space-y-0.5 text-center">
            {order.map((lang) => {
              const dragProps = onReorderLanguages
                ? {
                    draggable: true,
                    onDragStart: () => setDraggedLang(lang),
                    onDragOver: (e: React.DragEvent) => e.preventDefault(),
                    onDrop: () => handleDropLang(lang),
                    title: "অবস্থান পরিবর্তন করতে ড্র্যাগ করুন",
                  }
                : {};
              const dragCursor = onReorderLanguages
                ? "cursor-grab active:cursor-grabbing hover:opacity-80 print:cursor-default"
                : "";

              if (lang === "ar" && showAr && config.nameAr) {
                return (
                  <p
                    key="ar"
                    dir="rtl"
                    {...dragProps}
                    className={`font-ar-formal font-bold leading-snug ${dragCursor} ${
                      isArabicOnly
                        ? `${accent.title} ${compact ? "text-xl" : "text-2xl sm:text-3xl"}`
                        : `text-slate-800 ${compact ? "text-base" : "text-lg sm:text-xl"}`
                    }`}
                  >
                    {config.nameAr}
                  </p>
                );
              }
              if (lang === "en" && showEn && config.nameEn) {
                return (
                  <p
                    key="en"
                    {...dragProps}
                    className={`font-en-formal font-bold tracking-wide ${dragCursor} ${
                      isEnglishOnly
                        ? `${accent.title} ${compact ? "text-base" : "text-xl sm:text-2xl"}`
                        : `text-slate-700 ${compact ? "text-[11px]" : "text-xs sm:text-sm uppercase"}`
                    }`}
                  >
                    {config.nameEn}
                  </p>
                );
              }
              if (lang === "bn" && showBn && config.nameBn) {
                return (
                  <h2
                    key="bn"
                    {...dragProps}
                    className={`${bnFontClass} font-bold leading-tight ${accent.title} ${dragCursor} ${
                      compact ? "text-lg" : "text-2xl sm:text-3xl"
                    }`}
                  >
                    {config.nameBn}
                  </h2>
                );
              }
              return null;
            })}

            <p
              className={`mt-1 text-slate-700 ${
                isArabicOnly
                  ? "font-ar-formal text-xs"
                  : isEnglishOnly
                    ? "font-en-formal text-xs"
                    : `${bnFontClass} text-xs`
              }`}
            >
              {isEnglishOnly
                ? config.addressEn || config.address
                : config.address}
            </p>

            <div
              className={`mt-0.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 text-[11px] text-slate-600 ${
                isArabicOnly
                  ? "font-ar-formal"
                  : isEnglishOnly
                    ? "font-en-formal"
                    : bnFontClass
              }`}
            >
              {config.establishedYear && (
                <span>
                  {isArabicOnly
                    ? `تأسست: ${config.establishedYear}`
                    : isEnglishOnly
                      ? `Estd: ${config.establishedYear}`
                      : `স্থাপিত: ${config.establishedYear}`}
                </span>
              )}
              {config.eiinOrCode && (
                <span>
                  {isArabicOnly
                    ? `الرمز: ${config.eiinOrCode}`
                    : isEnglishOnly
                      ? `EIIN / Code: ${config.eiinOrCode}`
                      : `কোড / EIIN: ${config.eiinOrCode}`}
                </span>
              )}
              {config.phone && (
                <span>
                  {isArabicOnly
                    ? `الهاتف: ${config.phone}`
                    : isEnglishOnly
                      ? `Phone: ${config.phone}`
                      : `মোবাইল: ${config.phone}`}
                </span>
              )}
            </div>
          </div>

          {logoElement && config.logoPosition === "both" && (
            <div>{logoElement}</div>
          )}
          {logoElement && config.logoPosition === "left" && (
            <div className={compact ? "w-12 shrink-0" : "w-16 shrink-0 sm:w-20"} />
          )}
        </div>
      </div>

      {(memoNo || issueDate) && (
        <div
          className={`mt-3 flex items-center justify-between px-8 text-xs font-medium text-slate-700 sm:px-10 print:px-[16mm] ${
            isArabicOnly
              ? "font-ar-formal"
              : isEnglishOnly
                ? "font-en-formal"
                : bnFontClass
          }`}
        >
          <span>
            {isArabicOnly
              ? `الرقم المرجعي: ${memoNo || "................"}`
              : isEnglishOnly
                ? `Ref No: ${memoNo || "................"}`
                : `স্মারক নং: ${memoNo || "................"}`}
          </span>
          <span>
            {isArabicOnly
              ? `التاريخ: ${issueDate || "................"}`
              : isEnglishOnly
                ? `Date: ${issueDate || "................"}`
                : `তারিখ: ${issueDate || "................"}`}
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * ব্যানার প্যাডের নিচের সলিড ইমেইল ও মোবাইল ফুটার বার
 */
export function MadrasaPadFooter({ config }: { config: PadCustomization }) {
  if (!config.email && !config.phone) return null;

  const accent = ACCENT_MAP[config.accent];

  if (config.designStyle === "classic") {
    return (
      <div className="mt-auto w-full px-8 pb-4 pt-6 sm:px-10 print:px-[16mm]">
        <div
          className={`flex flex-wrap items-center justify-center gap-x-5 gap-y-1 border-t-2 ${accent.border} pt-2.5 text-xs font-medium text-slate-700`}
        >
          {config.email && (
            <span className="inline-flex items-center gap-1.5">
              <Mail className={`h-3.5 w-3.5 ${accent.subtle}`} />
              <span>{config.email}</span>
            </span>
          )}
          {config.email && config.phone && (
            <span className="hidden h-3.5 w-px bg-slate-300 sm:inline-block" />
          )}
          {config.phone && (
            <span className="inline-flex items-center gap-1.5">
              <Phone className={`h-3.5 w-3.5 ${accent.subtle}`} />
              <span>{config.phone}</span>
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mt-auto w-full pt-6">
      <div className={`mb-1 h-[2px] w-full ${accent.bannerLine}`} />
      <div
        className={`${accent.bannerBg} flex flex-wrap items-center justify-center gap-x-5 gap-y-1 px-4 py-2.5 text-xs font-medium text-white`}
      >
        {config.email && (
          <span className="inline-flex items-center gap-1.5">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-slate-800">
              <Mail className="h-3 w-3" />
            </span>
            <span>{config.email}</span>
          </span>
        )}
        {config.email && config.phone && (
          <span className="hidden h-4 w-px bg-white/40 sm:inline-block" />
        )}
        {config.phone && (
          <span className="inline-flex items-center gap-1.5">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-slate-800">
              <Phone className="h-3 w-3" />
            </span>
            <span>{config.phone}</span>
          </span>
        )}
      </div>
    </div>
  );
}
