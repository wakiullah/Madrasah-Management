import Link from "next/link";
import {
  Users,
  UserCheck,
  TrendingUp,
  TrendingDown,
  FileText,
  Award,
  MessageSquareText,
  CalendarClock,
  Wallet,
  ArrowUpRight,
  Database,
  CheckCircle2,
  Globe,
} from "lucide-react";
import { connectDB } from "@/lib/db";
import { getActiveInstitution } from "@/modules/institution/institution.service";
import { Student } from "@/modules/students/student.model";
import { Staff } from "@/modules/staff/staff.model";
import { formatTaka, toBnDigits } from "@/lib/utils";

export const dynamic = "force-dynamic";

const QUICK_ACTIONS = [
  {
    title: "শিক্ষার্থী যুক্ত করুন",
    description: "শ্রেণীভিত্তিক ছাত্র-ছাত্রী ও অভিভাবকের তথ্য সংরক্ষণ",
    href: "/students",
    icon: Users,
    color: "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300",
  },
  {
    title: "প্যাড ও সনদপত্র",
    description: "মাদ্রাসার প্যাড, প্রশংসাপত্র, প্রত্যয়নপত্র ও প্রবেশপত্র",
    href: "/documents",
    icon: FileText,
    color: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300",
  },
  {
    title: "ফলাফল তৈরি",
    description: "গ্রেড ভিত্তিক (সম্মিলিত ও আলাদা) এবং গ্রেড ছাড়া ফলাফল",
    href: "/results",
    icon: Award,
    color: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
  },
  {
    title: "অনলাইন রেজাল্ট পোর্টাল",
    description: "শিক্ষার্থী ও অভিভাবকদের জন্য উন্মুক্ত মার্কশিট চেক পোর্টাল (/std/result)",
    href: "/std/result",
    icon: Globe,
    color: "bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300",
  },
  {
    title: "রুটিন ব্যবস্থাপনা",
    description: "ক্লাস রুটিন ও পরীক্ষার সময়সূচি তৈরি ও প্রিন্ট",
    href: "/routines",
    icon: CalendarClock,
    color: "bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300",
  },
  {
    title: "আয়-ব্যয় হিসাব",
    description: "দৈনিক, মাসিক ও বার্ষিক আয়-ব্যয়ের স্বচ্ছ হিসাব",
    href: "/accounting",
    icon: Wallet,
    color: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
  {
    title: "বাল্ক এসএমএস",
    description: "সকল শিক্ষার্থী ও শিক্ষক-কর্মচারীকে একসাথে বার্তা পাঠান",
    href: "/sms",
    icon: MessageSquareText,
    color: "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300",
  },
];

export default async function DashboardPage() {
  const institution = await getActiveInstitution();

  let totalStudents = 428;
  let teacherCount = 18;
  let employeeCount = 6;

  if (institution.isDbConnected) {
    try {
      await connectDB();
      const [students, teachers, employees] = await Promise.all([
        Student.countDocuments({
          institutionId: institution.id,
          sessionId: institution.sessionId,
          status: "ACTIVE",
        }),
        Staff.countDocuments({
          institutionId: institution.id,
          type: "TEACHER",
          isActive: true,
        }),
        Staff.countDocuments({
          institutionId: institution.id,
          type: "STAFF",
          isActive: true,
        }),
      ]);
      totalStudents = students;
      teacherCount = teachers;
      employeeCount = employees;
    } catch {
      // প্রিভিউ মান অপরিবর্তিত থাকবে
    }
  }

  const stats = [
    {
      label: "মোট শিক্ষার্থী",
      value: toBnDigits(totalStudents),
      subtext: "সকল শ্রেণি ও বিভাগ মিলিয়ে",
      icon: Users,
      accent: "text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/50",
    },
    {
      label: "শিক্ষক ও কর্মচারী",
      value: toBnDigits(teacherCount + employeeCount),
      subtext: `সক্রিয় শিক্ষক ${toBnDigits(teacherCount)}, কর্মচারী ${toBnDigits(employeeCount)}`,
      icon: UserCheck,
      accent: "text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50",
    },
    {
      label: "চলতি মাসের আয়",
      value: formatTaka(institution.isDbConnected ? 0 : 185400),
      subtext: "বেতন, ভর্তি ও অনুদান",
      icon: TrendingUp,
      accent: "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50",
    },
    {
      label: "চলতি মাসের ব্যয়",
      value: formatTaka(institution.isDbConnected ? 0 : 112800),
      subtext: "বেতন-ভাতা ও প্রাতিষ্ঠানিক খরচ",
      icon: TrendingDown,
      accent: "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* স্বাগতম হেডার */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl lg:text-3xl">
            আসসালামু আলাইকুম, স্বাগতম
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {institution.nameBn} — শিক্ষাবর্ষ {institution.activeSession}-এর সার্বিক ব্যবস্থাপনা
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            href="/students"
            className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
          >
            + নতুন শিক্ষার্থী
          </Link>
          <Link
            href="/settings"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
          >
            প্রতিষ্ঠান সেটিংস
          </Link>
        </div>
      </div>

      {/* ডেটাবেস স্ট্যাটাস নোটিশ (শুধু প্রিভিউ মোডে দেখাবে) */}
      {!institution.isDbConnected && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-amber-950 sm:flex-row sm:items-center sm:justify-between dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
          <div className="flex items-start gap-3">
            <Database className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <p className="text-sm font-semibold">
                প্রিভিউ মোডে চলছে — MongoDB এখনো যুক্ত করা হয়নি
              </p>
              <p className="mt-0.5 text-xs opacity-90">
                স্থায়ীভাবে ডেটা সংরক্ষণ ও লগইন চালু করতে প্রজেক্টের রুটে{" "}
                <code className="rounded bg-amber-200/60 px-1.5 py-0.5 font-mono text-[11px] dark:bg-amber-900/60">
                  .env.local
                </code>{" "}
                ফাইলে <code className="font-mono text-[11px]">MONGODB_URI</code> এবং{" "}
                <code className="font-mono text-[11px]">AUTH_SECRET</code> যুক্ত করুন।
              </p>
            </div>
          </div>
          <Link
            href="/login"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
          >
            লগইন / নিবন্ধন
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* মূল পরিসংখ্যান কার্ড */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="rounded-2xl border border-border bg-card p-5 shadow-xs transition-shadow hover:shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-muted-foreground">
                  {item.label}
                </p>
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-foreground">
                {item.value}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {item.subtext}
              </p>
            </div>
          );
        })}
      </section>

      {/* দ্রুত কাজসমূহ */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-foreground">দ্রুত কার্যক্রম</h2>
          <p className="text-xs text-muted-foreground">
            প্রয়োজনীয় মডিউলে সরাসরি প্রবেশ করুন
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.href}
                href={action.href}
                className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
              >
                <div>
                  <div
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${action.color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-foreground group-hover:text-primary">
                    {action.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {action.description}
                  </p>
                </div>
                <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-primary">
                  <span>খুলুন</span>
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* সিস্টেম আর্কিটেকচার সারসংক্ষেপ */}
      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-base font-bold text-foreground">
          সফটওয়্যার প্রস্তুতির অবস্থা
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            "মাল্টি-টেন্যান্ট রেডি MongoDB ও অথেন্টিকেশন",
            "লাইট ও ডার্ক থিম সুইচার",
            "শ্রেণীভিত্তিক শিক্ষার্থী লাইভ CRUD",
            "শিক্ষক ও কর্মচারী লাইভ CRUD",
            "প্রতিষ্ঠান ও মাদ্রাসা প্যাড লাইভ সেটিংস",
            "A4 প্রিন্ট উপযোগী বাংলা ফন্ট সেটআপ",
          ].map((point) => (
            <div
              key={point}
              className="flex items-center gap-2 text-sm text-foreground"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
              <span>{point}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
