"use client";

import { useState } from "react";
import { CalendarDays, ClipboardList, UserCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RoutinesWorkspaceData } from "../routine.service";
import type { ClassRoutineItem } from "../routine.constants";
import { ClassRoutinePanel } from "./class-routine-panel";
import { ExamRoutinePanel } from "./exam-routine-panel";
import { TeacherWorkloadPanel } from "./teacher-workload-panel";

export function RoutinesWorkspace({ data }: { data: RoutinesWorkspaceData }) {
  const [tab, setTab] = useState<"class" | "workload" | "exam">("class");
  const [classRoutines, setClassRoutines] = useState<ClassRoutineItem[]>(
    data.classRoutines
  );

  return (
    <div className="space-y-5">
      {/* হেডার */}
      <div className="no-print flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            ক্লাস ও পরীক্ষার রুটিন
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            শ্রেণীভিত্তিক সাপ্তাহিক ক্লাস রুটিন, শিক্ষকদের ক্লাস বণ্টন ও পরীক্ষার সময়সূচি
          </p>
        </div>

        {/* ৩টি ট্যাব */}
        <div className="inline-flex flex-wrap rounded-2xl border border-border bg-card p-1.5">
          <button
            type="button"
            onClick={() => setTab("class")}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer sm:text-sm",
              tab === "class"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <CalendarDays className="h-4 w-4" />
            <span>ক্লাস রুটিন</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("workload")}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer sm:text-sm",
              tab === "workload"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <UserCheck className="h-4 w-4" />
            <span>শিক্ষকদের ক্লাস</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("exam")}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer sm:text-sm",
              tab === "exam"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <ClipboardList className="h-4 w-4" />
            <span>পরীক্ষার রুটিন</span>
          </button>
        </div>
      </div>

      {tab === "class" && (
        <ClassRoutinePanel
          institution={data.institution}
          classes={data.classes}
          teachers={data.teachers}
          routines={classRoutines}
          onRoutinesChange={setClassRoutines}
        />
      )}

      {tab === "workload" && (
        <TeacherWorkloadPanel
          institution={data.institution}
          classes={data.classes}
          teachers={data.teachers}
          classRoutines={classRoutines}
        />
      )}

      {tab === "exam" && (
        <ExamRoutinePanel
          institution={data.institution}
          classes={data.classes}
          initialExamRoutines={data.examRoutines}
        />
      )}
    </div>
  );
}
