import { connectDB, isDatabaseConfigured } from "@/lib/db";
import {
  getActiveInstitution,
  type InstitutionSummary,
} from "@/modules/institution/institution.service";
import {
  getStudentsAndClasses,
  type ClassOption,
} from "@/modules/students/student.service";
import { getStaffList, type StaffRow } from "@/modules/staff/staff.service";
import { ClassRoutine } from "./class-routine.model";
import { ExamRoutine } from "./exam-routine.model";
import {
  DEFAULT_PERIODS,
  type ClassRoutineItem,
  type ExamRoutineItem,
} from "./routine.constants";

export type {
  PeriodItem,
  ClassRoutineEntry,
  ClassRoutineItem,
  ExamRoutineEntry,
  ExamRoutineItem,
} from "./routine.constants";

export interface RoutinesWorkspaceData {
  institution: InstitutionSummary;
  classes: ClassOption[];
  teachers: StaffRow[];
  classRoutines: ClassRoutineItem[];
  examRoutines: ExamRoutineItem[];
}

const PREVIEW_CLASS_ROUTINES: ClassRoutineItem[] = [
  {
    id: "cr-preview-1",
    classId: "cls-7",
    section: "ক",
    periods: DEFAULT_PERIODS,
    entries: [
      { day: "শনিবার", periodNo: 1, subject: "কুরআন ও তাজবীদ", teacherId: "st-2", teacherName: "হাফেজ মোঃ ইউসুফ আলী", room: "১০১" },
      { day: "শনিবার", periodNo: 2, subject: "বাংলা", teacherId: "st-1", teacherName: "মাওলানা আব্দুর রহমান", room: "১০১" },
      { day: "শনিবার", periodNo: 3, subject: "গণিত", teacherId: "st-3", teacherName: "মোঃ কামরুল হাসান", room: "১০১" },
      { day: "রবিবার", periodNo: 1, subject: "আরবি ১ম পত্র", teacherId: "st-1", teacherName: "মাওলানা আব্দুর রহমান", room: "১০১" },
      { day: "রবিবার", periodNo: 2, subject: "ইংরেজি", teacherId: "st-3", teacherName: "মোঃ কামরুল হাসান", room: "১০১" },
    ],
  },
];

const PREVIEW_EXAM_ROUTINES: ExamRoutineItem[] = [
  {
    id: "er-preview-1",
    classId: "cls-7",
    className: "ষষ্ঠ শ্রেণি",
    examName: "বার্ষিক পরীক্ষা ২০২৬",
    instructions:
      "১. পরীক্ষা শুরুর ১৫ মিনিট পূর্বে আসন গ্রহণ করতে হবে।\n২. প্রবেশপত্র ছাড়া কোনো পরীক্ষার্থী হলে প্রবেশ করতে পারবে না।",
    entries: [
      { date: "১৫/১১/২০২৬", dayName: "রবিবার", time: "সকাল ১০:০০ - ০১:০০", subject: "বাংলা", room: "হল-০১" },
      { date: "১৭/১১/২০২৬", dayName: "মঙ্গলবার", time: "সকাল ১০:০০ - ০১:০০", subject: "ইংরেজি", room: "হল-০১" },
      { date: "১৯/১১/২০২৬", dayName: "বৃহস্পতিবার", time: "সকাল ১০:০০ - ০১:০০", subject: "গণিত", room: "হল-০১" },
      { date: "২২/১১/২০২৬", dayName: "রবিবার", time: "সকাল ১০:০০ - ০১:০০", subject: "আরবি ও কুরআন", room: "হল-০১" },
    ],
  },
];

export async function getRoutinesWorkspaceData(): Promise<RoutinesWorkspaceData> {
  const [institution, { classes, isDbConnected }, { staff }] =
    await Promise.all([
      getActiveInstitution(),
      getStudentsAndClasses(),
      getStaffList(),
    ]);

  const teachers = staff.filter((s) => s.type === "TEACHER");

  if (!isDatabaseConfigured() || !isDbConnected) {
    return {
      institution,
      classes,
      teachers,
      classRoutines: PREVIEW_CLASS_ROUTINES,
      examRoutines: PREVIEW_EXAM_ROUTINES,
    };
  }

  try {
    await connectDB();
    const classMap = new Map(classes.map((c) => [c.id, c.name]));

    const [classRoutineDocs, examRoutineDocs] = await Promise.all([
      ClassRoutine.find({
        institutionId: institution.id,
        sessionId: institution.sessionId,
      }).lean(),
      ExamRoutine.find({
        institutionId: institution.id,
        sessionId: institution.sessionId,
      })
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const classRoutines: ClassRoutineItem[] = classRoutineDocs.map((r) => ({
      id: r._id.toString(),
      classId: r.classId.toString(),
      section: r.section || "ক",
      periods: r.periods.length
        ? r.periods.map((p) => ({
            periodNo: p.periodNo,
            label: p.label,
            startTime: p.startTime,
            endTime: p.endTime,
            isBreak: Boolean(p.isBreak),
          }))
        : DEFAULT_PERIODS,
      entries: r.entries.map((e) => ({
        day: e.day,
        periodNo: e.periodNo,
        subject: e.subject ?? "",
        teacherId: e.teacherId ?? "",
        teacherName: e.teacherName ?? "",
        room: e.room ?? "",
      })),
    }));

    const examRoutines: ExamRoutineItem[] = examRoutineDocs.map((r) => {
      const classId = r.classId.toString();
      return {
        id: r._id.toString(),
        classId,
        className: classMap.get(classId) ?? "অনির্ধারিত",
        examName: r.examName,
        instructions: r.instructions ?? "",
        entries: r.entries.map((e) => ({
          date: e.date,
          dayName: e.dayName,
          time: e.time,
          subject: e.subject,
          room: e.room ?? "",
        })),
      };
    });

    return {
      institution,
      classes,
      teachers,
      classRoutines,
      examRoutines,
    };
  } catch (err) {
    console.error("Failed to fetch routines:", err);
    return {
      institution,
      classes,
      teachers,
      classRoutines: PREVIEW_CLASS_ROUTINES,
      examRoutines: PREVIEW_EXAM_ROUTINES,
    };
  }
}
