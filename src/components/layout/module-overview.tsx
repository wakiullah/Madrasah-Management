import Link from "next/link";
import { ArrowLeft, Sparkles, type LucideIcon } from "lucide-react";

interface ModuleOverviewProps {
  title: string;
  subtitle: string;
  phase: string;
  icon: LucideIcon;
  plannedFeatures: string[];
}

export function ModuleOverview({
  title,
  subtitle,
  phase,
  icon: Icon,
  plannedFeatures,
}: ModuleOverviewProps) {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Icon className="h-6 w-6" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
              <Sparkles className="h-3 w-3" />
              <span>{phase}</span>
            </div>
            <h1 className="mt-2 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {title}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          </div>
        </div>
        <Link
          href="/"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-secondary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>ড্যাশবোর্ড</span>
        </Link>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-6">
        <h2 className="text-sm font-bold text-foreground">
          এই মডিউলে যা যা যুক্ত হচ্ছে:
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {plannedFeatures.map((item) => (
            <li
              key={item}
              className="flex items-start gap-2.5 rounded-xl border border-border bg-background/60 p-3.5 text-sm text-foreground"
            >
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
