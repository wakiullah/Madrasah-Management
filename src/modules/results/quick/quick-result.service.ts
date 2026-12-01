import { connectDB, isDatabaseConfigured } from "@/lib/db";
import {
  getActiveInstitution,
  type InstitutionSummary,
} from "@/modules/institution/institution.service";
import { ClassRoom } from "@/modules/academics/class.model";
import { QuickExam } from "./quick-exam.model";
import { QuickResultEntry } from "./quick-result.model";
import type { ExamSubject, ResultType, SubjectMarkInput } from "../grading";

export interface QuickExamItem {
  id: string;
  className: string;
  name: string;
  resultType: ResultType;
  subjects: ExamSubject[];
  examDate: string;
}

export interface QuickStudentEntry {
  id: string;
  quickExamId: string;
  roll: number;
  studentName: string;
  fatherName: string;
  section: string;
  marks: SubjectMarkInput[];
}

export interface QuickResultsWorkspaceData {
  institution: InstitutionSummary;
  classSuggestions: string[];
  exams: QuickExamItem[];
  entriesByExam: Record<string, QuickStudentEntry[]>;
  isDbConnected: boolean;
}

const DEFAULT_CLASS_SUGGESTIONS = [
  "প্লে / নূরানী",
  "প্রথম শ্রেণি",
  "দ্বিতীয় শ্রেণি",
  "তৃতীয় শ্রেণি",
  "চতুর্থ শ্রেণি",
  "পঞ্চম শ্রেণি",
  "ষষ্ঠ শ্রেণি",
  "সপ্তম শ্রেণি",
  "অষ্টম শ্রেণি",
  "নবম শ্রেণি",
  "দশম শ্রেণি",
  "হিফজ বিভাগ",
];

const PREVIEW_QUICK_EXAMS: QuickExamItem[] = [
  {
    id: "qexam-1",
    className: "পঞ্চম শ্রেণি",
    name: "কুইক বার্ষিক পরীক্ষা ২০২৬",
    resultType: "GRADE",
    examDate: "নভেম্বর ২০২৬",
    subjects: [
      { name: "বাংলা", fullMarks: 100, passMarks: 33 },
      { name: "ইংরেজি", fullMarks: 100, passMarks: 33 },
      { name: "গণিত", fullMarks: 100, passMarks: 33 },
      { name: "ইসলাম শিক্ষা", fullMarks: 100, passMarks: 33 },
    ],
  },
];

const PREVIEW_QUICK_ENTRIES: Record<string, QuickStudentEntry[]> = {
  "qexam-1": [
    {
      id: "qentry-1",
      quickExamId: "qexam-1",
      roll: 1,
      studentName: "তানভীর আহমেদ",
      fatherName: "মোঃ রফিকুল ইসলাম",
      section: "ক",
      marks: [
        { subjectName: "বাংলা", obtained: 85, isAbsent: false },
        { subjectName: "ইংরেজি", obtained: 82, isAbsent: false },
        { subjectName: "গণিত", obtained: 92, isAbsent: false },
        { subjectName: "ইসলাম শিক্ষা", obtained: 88, isAbsent: false },
      ],
    },
    {
      id: "qentry-2",
      quickExamId: "qexam-1",
      roll: 2,
      studentName: "সাদিয়া আক্তার",
      fatherName: "মোঃ কামরুল হাসান",
      section: "ক",
      marks: [
        { subjectName: "বাংলা", obtained: 76, isAbsent: false },
        { subjectName: "ইংরেজি", obtained: 72, isAbsent: false },
        { subjectName: "গণিত", obtained: 81, isAbsent: false },
        { subjectName: "ইসলাম শিক্ষা", obtained: 79, isAbsent: false },
      ],
    },
  ],
};

export async function getQuickResultsWorkspaceData(): Promise<QuickResultsWorkspaceData> {
  const institution = await getActiveInstitution();

  if (!isDatabaseConfigured()) {
    return {
      institution,
      classSuggestions: DEFAULT_CLASS_SUGGESTIONS,
      exams: PREVIEW_QUICK_EXAMS,
      entriesByExam: PREVIEW_QUICK_ENTRIES,
      isDbConnected: false,
    };
  }

  try {
    await connectDB();

    const [classDocs, examDocs, entryDocs] = await Promise.all([
      ClassRoom.find({ institutionId: institution.id })
        .sort({ numericOrder: 1 })
        .lean(),
      QuickExam.find({
        institutionId: institution.id,
        sessionId: institution.sessionId,
      })
        .sort({ createdAt: -1 })
        .lean(),
      QuickResultEntry.find({
        institutionId: institution.id,
        sessionId: institution.sessionId,
      })
        .sort({ roll: 1 })
        .lean(),
    ]);

    const dbClassNames = classDocs.map((c) => c.name);
    const classSuggestions =
      dbClassNames.length > 0
        ? Array.from(new Set([...dbClassNames, ...DEFAULT_CLASS_SUGGESTIONS]))
        : DEFAULT_CLASS_SUGGESTIONS;

    const exams: QuickExamItem[] = examDocs.map((e) => ({
      id: e._id.toString(),
      className: e.className,
      name: e.name,
      resultType: e.resultType,
      subjects: e.subjects.map((s) => ({
        name: s.name,
        fullMarks: s.fullMarks,
        passMarks: s.passMarks,
      })),
      examDate: e.examDate ?? "",
    }));

    const entriesByExam: Record<string, QuickStudentEntry[]> = {};
    for (const r of entryDocs) {
      const quickExamId = r.quickExamId.toString();
      if (!entriesByExam[quickExamId]) {
        entriesByExam[quickExamId] = [];
      }
      entriesByExam[quickExamId].push({
        id: r._id.toString(),
        quickExamId,
        roll: r.roll,
        studentName: r.studentName,
        fatherName: r.fatherName ?? "",
        section: r.section ?? "",
        marks: r.marks.map((m) => ({
          subjectName: m.subjectName,
          obtained: m.obtained,
          isAbsent: m.isAbsent,
        })),
      });
    }

    return {
      institution,
      classSuggestions,
      exams,
      entriesByExam,
      isDbConnected: true,
    };
  } catch (err) {
    console.error("Failed to fetch quick results workspace data:", err);
    return {
      institution,
      classSuggestions: DEFAULT_CLASS_SUGGESTIONS,
      exams: PREVIEW_QUICK_EXAMS,
      entriesByExam: PREVIEW_QUICK_ENTRIES,
      isDbConnected: false,
    };
  }
}
