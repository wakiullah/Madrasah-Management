import { connectDB, isDatabaseConfigured } from "@/lib/db";
import {
  getActiveInstitution,
  type InstitutionSummary,
} from "@/modules/institution/institution.service";
import { ClassRoom } from "@/modules/academics/class.model";
import { Exam } from "./exam.model";
import { QuickExam } from "./quick/quick-exam.model";

export interface PublicExamOption {
  key: string; // "quick:<id>" or "main:<id>"
  source: "quick" | "main";
  examId: string;
  className: string;
  name: string;
  examDate: string;
}

export interface PublicResultPortalData {
  institution: InstitutionSummary;
  classes: string[];
  exams: PublicExamOption[];
}

export async function getPublicResultPortalData(): Promise<PublicResultPortalData> {
  const institution = await getActiveInstitution();

  if (!isDatabaseConfigured()) {
    return {
      institution,
      classes: ["পঞ্চম শ্রেণি", "নবম শ্রেণি (দাখিল)"],
      exams: [
        {
          key: "quick:preview",
          source: "quick",
          examId: "preview",
          className: "পঞ্চম শ্রেণি",
          name: "বার্ষিক পরীক্ষা",
          examDate: institution.activeSession,
        },
      ],
    };
  }

  try {
    await connectDB();

    const [classDocs, mainExams, quickExams] = await Promise.all([
      ClassRoom.find({ institutionId: institution.id }).lean(),
      Exam.find({
        institutionId: institution.id,
        sessionId: institution.sessionId,
      })
        .sort({ createdAt: -1 })
        .lean(),
      QuickExam.find({
        institutionId: institution.id,
        sessionId: institution.sessionId,
      })
        .sort({ isArchived: 1, updatedAt: -1 })
        .lean(),
    ]);

    const classMap = new Map(classDocs.map((c) => [c._id.toString(), c.name]));

    const exams: PublicExamOption[] = [
      ...quickExams.map((e) => ({
        key: `quick:${e._id.toString()}`,
        source: "quick" as const,
        examId: e._id.toString(),
        className: e.className,
        name: e.name,
        examDate: e.examDate ?? "",
      })),
      ...mainExams.map((e) => ({
        key: `main:${e._id.toString()}`,
        source: "main" as const,
        examId: e._id.toString(),
        className: classMap.get(e.classId.toString()) ?? "অনির্ধারিত",
        name: e.name,
        examDate: e.examDate ?? "",
      })),
    ];

    const classes = Array.from(new Set(exams.map((e) => e.className)));

    return {
      institution,
      classes,
      exams,
    };
  } catch (err) {
    console.error("Failed to fetch public result portal data:", err);
    return {
      institution,
      classes: [],
      exams: [],
    };
  }
}
