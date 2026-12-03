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
import { Exam } from "./exam.model";
import { ExamResult } from "./result.model";
import type { ExamSubject, ResultType, SubjectMarkInput } from "./grading";

export interface ExamItem {
  id: string;
  classId: string;
  className: string;
  name: string;
  resultType: ResultType;
  subjects: ExamSubject[];
  examDate: string;
}

export type ResultsByExamMap = Record<
  string,
  Record<string, SubjectMarkInput[]>
>;

export interface ResultsWorkspaceData {
  institution: InstitutionSummary;
  classes: ClassOption[];
  students: StudentRow[];
  exams: ExamItem[];
  resultsByExam: ResultsByExamMap;
  isDbConnected: boolean;
}

const PREVIEW_EXAMS: ExamItem[] = [
  {
    id: "exam-grade-1",
    classId: "cls-7",
    className: "ষষ্ঠ শ্রেণি",
    name: "বার্ষিক পরীক্ষা ২০২৬",
    resultType: "GRADE",
    examDate: "নভেম্বর ২০২৬",
    subjects: [
      { name: "বাংলা", fullMarks: 100, passMarks: 33 },
      { name: "ইংরেজি", fullMarks: 100, passMarks: 33 },
      { name: "গণিত", fullMarks: 100, passMarks: 33 },
      { name: "আরবি ও কুরআন", fullMarks: 100, passMarks: 33 },
      { name: "ইসলাম ও নৈতিক শিক্ষা", fullMarks: 100, passMarks: 33 },
    ],
  },
  {
    id: "exam-nongrade-1",
    classId: "cls-7",
    className: "ষষ্ঠ শ্রেণি",
    name: "মাসিক মূল্যায়ন পরীক্ষা (নম্বর ভিত্তিক)",
    resultType: "NON_GRADE",
    examDate: "অক্টোবর ২০২৬",
    subjects: [
      { name: "কুরআন মাজীদ", fullMarks: 50, passMarks: 20 },
      { name: "আরবি সাহিত্য", fullMarks: 50, passMarks: 20 },
      { name: "বাংলা", fullMarks: 50, passMarks: 20 },
      { name: "গণিত", fullMarks: 50, passMarks: 20 },
    ],
  },
];

const PREVIEW_RESULTS: ResultsByExamMap = {
  "exam-grade-1": {
    "1": [
      { subjectName: "বাংলা", obtained: 86, isAbsent: false },
      { subjectName: "ইংরেজি", obtained: 82, isAbsent: false },
      { subjectName: "গণিত", obtained: 91, isAbsent: false },
      { subjectName: "আরবি ও কুরআন", obtained: 94, isAbsent: false },
      { subjectName: "ইসলাম ও নৈতিক শিক্ষা", obtained: 88, isAbsent: false },
    ],
    "2": [
      { subjectName: "বাংলা", obtained: 74, isAbsent: false },
      { subjectName: "ইংরেজি", obtained: 68, isAbsent: false },
      { subjectName: "গণিত", obtained: 79, isAbsent: false },
      { subjectName: "আরবি ও কুরআন", obtained: 84, isAbsent: false },
      { subjectName: "ইসলাম ও নৈতিক শিক্ষা", obtained: 76, isAbsent: false },
    ],
  },
  "exam-nongrade-1": {
    "1": [
      { subjectName: "কুরআন মাজীদ", obtained: 47, isAbsent: false },
      { subjectName: "আরবি সাহিত্য", obtained: 44, isAbsent: false },
      { subjectName: "বাংলা", obtained: 42, isAbsent: false },
      { subjectName: "গণিত", obtained: 46, isAbsent: false },
    ],
    "2": [
      { subjectName: "কুরআন মাজীদ", obtained: 41, isAbsent: false },
      { subjectName: "আরবি সাহিত্য", obtained: 38, isAbsent: false },
      { subjectName: "বাংলা", obtained: 36, isAbsent: false },
      { subjectName: "গণিত", obtained: 39, isAbsent: false },
    ],
  },
};

export async function getResultsWorkspaceData(): Promise<ResultsWorkspaceData> {
  const [institution, { students, classes, isDbConnected }] = await Promise.all(
    [getActiveInstitution(), getStudentsAndClasses()]
  );

  if (!isDatabaseConfigured() || !isDbConnected) {
    return {
      institution,
      classes,
      students,
      exams: PREVIEW_EXAMS,
      resultsByExam: PREVIEW_RESULTS,
      isDbConnected: false,
    };
  }

  try {
    await connectDB();
    const classMap = new Map(classes.map((c) => [c.id, c.name]));

    const [examDocs, resultDocs] = await Promise.all([
      Exam.find({
        institutionId: institution.id,
        sessionId: institution.sessionId,
      })
        .sort({ createdAt: -1 })
        .lean(),
      ExamResult.find({
        institutionId: institution.id,
        sessionId: institution.sessionId,
      }).lean(),
    ]);

    const exams: ExamItem[] = examDocs.map((e) => {
      const classId = e.classId.toString();
      return {
        id: e._id.toString(),
        classId,
        className: classMap.get(classId) ?? "অনির্ধারিত",
        name: e.name,
        resultType: e.resultType,
        subjects: e.subjects.map((s) => ({
          name: s.name,
          fullMarks: s.fullMarks,
          passMarks: s.passMarks,
          groupName: s.groupName ?? "",
          isOptional: Boolean(s.isOptional),
        })),
        examDate: e.examDate ?? "",
      };
    });

    const resultsByExam: ResultsByExamMap = {};
    for (const r of resultDocs) {
      const examId = r.examId.toString();
      const studentId = r.studentId.toString();
      if (!resultsByExam[examId]) {
        resultsByExam[examId] = {};
      }
      resultsByExam[examId][studentId] = r.marks.map((m) => ({
        subjectName: m.subjectName,
        obtained: m.obtained,
        isAbsent: Boolean(m.isAbsent),
      }));
    }

    return {
      institution,
      classes,
      students,
      exams,
      resultsByExam,
      isDbConnected: true,
    };
  } catch (err) {
    console.error("Failed to fetch results workspace:", err);
    return {
      institution,
      classes,
      students,
      exams: PREVIEW_EXAMS,
      resultsByExam: PREVIEW_RESULTS,
      isDbConnected: false,
    };
  }
}
