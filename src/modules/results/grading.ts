import { toBnDigits } from "@/lib/utils";

export type ResultType = "GRADE" | "NON_GRADE";

export interface ExamSubject {
  name: string;
  fullMarks: number;
  passMarks: number;
  groupName?: string;
  isOptional?: boolean;
}

export interface SubjectMarkInput {
  subjectName: string;
  obtained: number;
  isAbsent: boolean;
}

export interface ComputedSubjectResult {
  subjectName: string;
  fullMarks: number;
  passMarks: number;
  obtained: number;
  isAbsent: boolean;
  percentage: number;
  isPassed: boolean;
  letterGrade: string;
  gradePoint: number;
  groupName?: string;
  isOptional?: boolean;
  groupLetterGrade?: string;
  groupGradePoint?: number;
  groupIsPassed?: boolean;
}

export interface ComputedStudentResult {
  studentId: string;
  roll: number;
  name: string;
  fatherName: string;
  section: string;
  subjects: ComputedSubjectResult[];
  totalObtained: number;
  totalFullMarks: number;
  percentage: number;
  gpa: number;
  optionalBonusGpa: number;
  letterGrade: string;
  isPassed: boolean;
  meritPosition: number | null;
}

export const BD_GRADING_SCALE = [
  { min: 80, max: 100, grade: "A+", point: 5.0, remark: "অসাধারণ" },
  { min: 70, max: 79, grade: "A", point: 4.0, remark: "অতি উত্তম" },
  { min: 60, max: 69, grade: "A-", point: 3.5, remark: "উত্তম" },
  { min: 50, max: 59, grade: "B", point: 3.0, remark: "ভালো" },
  { min: 40, max: 49, grade: "C", point: 2.0, remark: "সন্তোষজনক" },
  { min: 33, max: 39, grade: "D", point: 1.0, remark: "গ্রহণযোগ্য" },
  { min: 0, max: 32, grade: "F", point: 0.0, remark: "অকৃতকার্য" },
] as const;

export function getGradeFromPercentage(
  percentage: number,
  isPassed: boolean
): { letterGrade: string; gradePoint: number } {
  if (!isPassed) {
    return { letterGrade: "F", gradePoint: 0.0 };
  }
  if (percentage >= 80) return { letterGrade: "A+", gradePoint: 5.0 };
  if (percentage >= 70) return { letterGrade: "A", gradePoint: 4.0 };
  if (percentage >= 60) return { letterGrade: "A-", gradePoint: 3.5 };
  if (percentage >= 50) return { letterGrade: "B", gradePoint: 3.0 };
  if (percentage >= 40) return { letterGrade: "C", gradePoint: 2.0 };
  if (percentage >= 33) return { letterGrade: "D", gradePoint: 1.0 };
  return { letterGrade: "F", gradePoint: 0.0 };
}

export function getLetterGradeFromGpa(gpa: number, isPassed: boolean): string {
  if (!isPassed || gpa <= 0) return "F";
  if (gpa >= 5.0) return "A+";
  if (gpa >= 4.0) return "A";
  if (gpa >= 3.5) return "A-";
  if (gpa >= 3.0) return "B";
  if (gpa >= 2.0) return "C";
  if (gpa >= 1.0) return "D";
  return "F";
}

export function formatMeritPositionBn(position: number | null): string {
  if (!position) return "—";
  if (position === 1) return "১ম";
  if (position === 2) return "২য়";
  if (position === 3) return "৩য়";
  if (position === 4) return "৪র্থ";
  if (position === 5) return "৫ম";
  if (position === 6) return "৬ষ্ঠ";
  if (position === 7) return "৭ম";
  if (position === 8) return "৮ম";
  if (position === 9) return "৯ম";
  if (position === 10) return "১০ম";
  return `${toBnDigits(position)}তম`;
}

export function computeStudentResult(
  student: {
    id: string;
    roll: number;
    name: string;
    fatherName: string;
    section: string;
  },
  examSubjects: ExamSubject[],
  markInputs: SubjectMarkInput[]
): ComputedStudentResult {
  const markMap = new Map<string, SubjectMarkInput>();
  for (const m of markInputs) {
    markMap.set(m.subjectName, m);
  }

  let totalObtained = 0;
  let totalFullMarks = 0;

  const rawSubjects: ComputedSubjectResult[] = examSubjects.map((sub) => {
    const entry = markMap.get(sub.name);
    const isAbsent = entry?.isAbsent ?? false;
    const rawObtained = isAbsent
      ? 0
      : Math.max(0, Math.min(sub.fullMarks, Number(entry?.obtained ?? 0)));
    const percentage = sub.fullMarks > 0 ? (rawObtained / sub.fullMarks) * 100 : 0;
    const isPassed = !isAbsent && rawObtained >= sub.passMarks;

    const { letterGrade, gradePoint } = getGradeFromPercentage(
      percentage,
      isPassed
    );

    totalObtained += rawObtained;
    totalFullMarks += sub.fullMarks;

    return {
      subjectName: sub.name,
      fullMarks: sub.fullMarks,
      passMarks: sub.passMarks,
      obtained: rawObtained,
      isAbsent,
      percentage: Number(percentage.toFixed(2)),
      isPassed,
      letterGrade,
      gradePoint,
      groupName: sub.groupName?.trim() || "",
      isOptional: Boolean(sub.isOptional),
    };
  });

  // সংযুক্ত বিষয় (যেমন বাংলা ১ম + ২য়) ও স্বতন্ত্র বিষয় অনুযায়ী গ্রুপ তৈরি
  interface SubjectGroupSummary {
    key: string;
    isOptional: boolean;
    isPassed: boolean;
    letterGrade: string;
    gradePoint: number;
  }

  const groupBuckets = new Map<string, ComputedSubjectResult[]>();
  for (const sub of rawSubjects) {
    const key = sub.groupName
      ? `group:${sub.groupName}`
      : `single:${sub.subjectName}`;
    const list = groupBuckets.get(key) ?? [];
    list.push(sub);
    groupBuckets.set(key, list);
  }

  const groupResultMap = new Map<string, SubjectGroupSummary>();
  const groupSummaries: SubjectGroupSummary[] = [];

  for (const [key, items] of groupBuckets.entries()) {
    const grpFull = items.reduce((s, x) => s + x.fullMarks, 0);
    const grpPass = items.reduce((s, x) => s + x.passMarks, 0);
    const grpObtained = items.reduce((s, x) => s + x.obtained, 0);
    const anyAbsent = items.some((x) => x.isAbsent);
    const grpPassed = !anyAbsent && grpObtained >= grpPass;
    const grpPct = grpFull > 0 ? (grpObtained / grpFull) * 100 : 0;
    const { letterGrade, gradePoint } = getGradeFromPercentage(grpPct, grpPassed);
    const isOptional = items.some((x) => x.isOptional);

    const summary: SubjectGroupSummary = {
      key,
      isOptional,
      isPassed: grpPassed,
      letterGrade,
      gradePoint,
    };
    groupResultMap.set(key, summary);
    groupSummaries.push(summary);
  }

  const subjects: ComputedSubjectResult[] = rawSubjects.map((sub) => {
    const key = sub.groupName
      ? `group:${sub.groupName}`
      : `single:${sub.subjectName}`;
    const grp = groupResultMap.get(key)!;
    return {
      ...sub,
      groupLetterGrade: grp.letterGrade,
      groupGradePoint: grp.gradePoint,
      groupIsPassed: grp.isPassed,
    };
  });

  const compulsoryGroups = groupSummaries.filter((g) => !g.isOptional);
  const optionalGroups = groupSummaries.filter((g) => g.isOptional);

  const effectiveCompulsory =
    compulsoryGroups.length > 0 ? compulsoryGroups : groupSummaries;

  const allPassed = effectiveCompulsory.every((g) => g.isPassed);

  const compulsoryGpSum = effectiveCompulsory.reduce(
    (sum, g) => sum + g.gradePoint,
    0
  );

  const optionalBonusGpa = Number(
    optionalGroups
      .reduce(
        (sum, g) =>
          sum + (g.isPassed && g.gradePoint > 2.0 ? g.gradePoint - 2.0 : 0),
        0
      )
      .toFixed(2)
  );

  const overallPercentage =
    totalFullMarks > 0
      ? Number(((totalObtained / totalFullMarks) * 100).toFixed(2))
      : 0;

  const gpa =
    allPassed && effectiveCompulsory.length > 0
      ? Math.min(
          5.0,
          Number(
            ((compulsoryGpSum + optionalBonusGpa) / effectiveCompulsory.length).toFixed(
              2
            )
          )
        )
      : 0;

  const letterGrade = getLetterGradeFromGpa(gpa, allPassed);

  return {
    studentId: student.id,
    roll: student.roll,
    name: student.name,
    fatherName: student.fatherName,
    section: student.section,
    subjects,
    totalObtained: Number(totalObtained.toFixed(2)),
    totalFullMarks,
    percentage: overallPercentage,
    gpa,
    optionalBonusGpa,
    letterGrade,
    isPassed: allPassed,
    meritPosition: null,
  };
}

/**
 * উত্তীর্ণ শিক্ষার্থীদের মেধাক্রম নির্ধারণ করে
 */
export function rankClassResults(
  rows: ComputedStudentResult[],
  resultType: ResultType
): ComputedStudentResult[] {
  const passed = rows.filter((r) => r.isPassed);
  const sortedPassed = [...passed].sort((a, b) => {
    if (resultType === "GRADE" && b.gpa !== a.gpa) {
      return b.gpa - a.gpa;
    }
    if (b.totalObtained !== a.totalObtained) {
      return b.totalObtained - a.totalObtained;
    }
    return a.roll - b.roll;
  });

  const rankMap = new Map<string, number>();
  sortedPassed.forEach((row, index) => {
    rankMap.set(row.studentId, index + 1);
  });

  return rows.map((row) => ({
    ...row,
    meritPosition: rankMap.get(row.studentId) ?? null,
  }));
}
