import { connectDB, isDatabaseConfigured } from "@/lib/db";
import {
  getActiveInstitution,
  type InstitutionSummary,
} from "@/modules/institution/institution.service";
import {
  getStudentsAndClasses,
  type ClassOption,
  type StudentRow,
} from "@/modules/students/student.service";
import { DocumentRecord } from "./document.model";
import { ExamRoutine } from "@/modules/routines/exam-routine.model";
import type { ExamRoutineItem } from "@/modules/routines/routine.constants";

export type DocumentType =
  | "PAD"
  | "TESTIMONIAL"
  | "CERTIFICATE"
  | "FORWARDING"
  | "ADMIT_CARD";

export type PadLanguagePreset = "BN" | "EN" | "AR" | "MIXED";

export interface SavedDocumentItem {
  id: string;
  type: DocumentType;
  memoNo: string;
  issueDate: string;
  title: string;
  studentName: string;
  recipient: string;
  body: string;
  languagePreset: PadLanguagePreset;
  createdAt: string;
}

export interface DocumentsWorkspaceData {
  institution: InstitutionSummary;
  classes: ClassOption[];
  students: StudentRow[];
  savedDocuments: SavedDocumentItem[];
  examRoutines: ExamRoutineItem[];
  nextSerial: number;
}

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

export async function getDocumentsWorkspaceData(): Promise<DocumentsWorkspaceData> {
  const [institution, { students, classes, isDbConnected }] = await Promise.all(
    [getActiveInstitution(), getStudentsAndClasses()]
  );

  if (!isDatabaseConfigured() || !isDbConnected) {
    return {
      institution,
      classes,
      students,
      savedDocuments: [],
      examRoutines: PREVIEW_EXAM_ROUTINES,
      nextSerial: 101,
    };
  }

  try {
    await connectDB();
    const classMap = new Map(classes.map((c) => [c.id, c.name]));

    const [docs, examRoutineDocs] = await Promise.all([
      DocumentRecord.find({
        institutionId: institution.id,
      })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      ExamRoutine.find({
        institutionId: institution.id,
        sessionId: institution.sessionId,
      })
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const savedDocuments: SavedDocumentItem[] = docs.map((d) => ({
      id: d._id.toString(),
      type: d.type,
      memoNo: d.memoNo,
      issueDate: d.issueDate,
      title: d.title,
      studentName: d.studentName ?? "",
      recipient: d.recipient ?? "",
      body: d.body,
      languagePreset: d.languagePreset,
      createdAt: d.createdAt.toISOString(),
    }));

    const examRoutines: ExamRoutineItem[] = examRoutineDocs.map((r) => {
      const cid = r.classId.toString();
      return {
        id: r._id.toString(),
        classId: cid,
        className: classMap.get(cid) ?? "অনির্ধারিত",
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
      students,
      savedDocuments,
      examRoutines,
      nextSerial: 101 + docs.length,
    };
  } catch (err) {
    console.error("Failed to fetch documents workspace:", err);
    return {
      institution,
      classes,
      students,
      savedDocuments: [],
      examRoutines: PREVIEW_EXAM_ROUTINES,
      nextSerial: 101,
    };
  }
}
