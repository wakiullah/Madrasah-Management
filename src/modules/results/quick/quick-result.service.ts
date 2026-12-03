import { connectDB, isDatabaseConfigured } from "@/lib/db";
import {
  getActiveInstitution,
  type InstitutionSummary,
} from "@/modules/institution/institution.service";
import { ClassRoom } from "@/modules/academics/class.model";
import { QuickExam } from "./quick-exam.model";
import { QuickResultEntry } from "./quick-result.model";
import {
  QUICK_CLASS_LIST,
  getDefaultSubjectsForClass,
} from "./quick-result.constants";
import type { ExamSubject, ResultType, SubjectMarkInput } from "../grading";

export interface QuickExamItem {
  id: string;
  className: string;
  name: string;
  resultType: ResultType;
  subjects: ExamSubject[];
  examDate: string;
  isArchived?: boolean;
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

export interface ArchivedQuickExamBundle {
  exam: QuickExamItem;
  entries: QuickStudentEntry[];
}

export interface QuickClassWorkspaceItem {
  className: string;
  isSavedInDb: boolean;
  exam: QuickExamItem;
  entries: QuickStudentEntry[];
  archivedExams: ArchivedQuickExamBundle[];
}

export interface QuickResultsWorkspaceData {
  institution: InstitutionSummary;
  classes: QuickClassWorkspaceItem[];
  isDbConnected: boolean;
}

function buildDefaultClassItem(
  className: string,
  activeSession: string
): QuickClassWorkspaceItem {
  return {
    className,
    isSavedInDb: false,
    exam: {
      id: "",
      className,
      name: "বার্ষিক পরীক্ষা",
      resultType: "GRADE",
      subjects: getDefaultSubjectsForClass(className),
      examDate: activeSession || "২০২৬",
      isArchived: false,
    },
    entries: [],
    archivedExams: [],
  };
}

export async function getQuickResultsWorkspaceData(): Promise<QuickResultsWorkspaceData> {
  const institution = await getActiveInstitution();

  if (!isDatabaseConfigured()) {
    return {
      institution,
      classes: QUICK_CLASS_LIST.map((cls) =>
        buildDefaultClassItem(cls, institution.activeSession)
      ),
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
        .sort({ updatedAt: -1 })
        .lean(),
      QuickResultEntry.find({
        institutionId: institution.id,
        sessionId: institution.sessionId,
      })
        .sort({ roll: 1 })
        .lean(),
    ]);

    const entriesByExamId = new Map<string, QuickStudentEntry[]>();
    for (const r of entryDocs) {
      const qid = r.quickExamId.toString();
      const list = entriesByExamId.get(qid) ?? [];
      list.push({
        id: r._id.toString(),
        quickExamId: qid,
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
      entriesByExamId.set(qid, list);
    }

    // প্রতি ক্লাসের জন্য সক্রিয় ও আর্কাইভ করা QuickExam আলাদা করা
    const activeExamByClass = new Map<string, (typeof examDocs)[number]>();
    const archivedByClass = new Map<string, (typeof examDocs)[number][]>();
    for (const e of examDocs) {
      if (e.isArchived) {
        const list = archivedByClass.get(e.className) ?? [];
        list.push(e);
        archivedByClass.set(e.className, list);
      } else if (!activeExamByClass.has(e.className)) {
        activeExamByClass.set(e.className, e);
      }
    }

    const orderedClassNames: string[] = [...QUICK_CLASS_LIST];
    for (const c of classDocs) {
      if (!orderedClassNames.includes(c.name)) {
        orderedClassNames.push(c.name);
      }
    }
    for (const e of examDocs) {
      if (!orderedClassNames.includes(e.className)) {
        orderedClassNames.push(e.className);
      }
    }

    const mapExamDoc = (doc: (typeof examDocs)[number]): QuickExamItem => ({
      id: doc._id.toString(),
      className: doc.className,
      name: doc.name,
      resultType: doc.resultType,
      subjects: doc.subjects.map((s) => ({
        name: s.name,
        fullMarks: s.fullMarks,
        passMarks: s.passMarks,
        groupName: s.groupName ?? "",
        isOptional: Boolean(s.isOptional),
      })),
      examDate: doc.examDate ?? "",
      isArchived: Boolean(doc.isArchived),
    });

    const classes: QuickClassWorkspaceItem[] = orderedClassNames.map((cls) => {
      const doc = activeExamByClass.get(cls);
      const archivedDocs = archivedByClass.get(cls) ?? [];
      const archivedExams: ArchivedQuickExamBundle[] = archivedDocs.map((aDoc) => {
        const aExam = mapExamDoc(aDoc);
        return {
          exam: aExam,
          entries: entriesByExamId.get(aExam.id) ?? [],
        };
      });

      if (!doc) {
        const fallback = buildDefaultClassItem(cls, institution.activeSession);
        return { ...fallback, archivedExams };
      }

      const activeExam = mapExamDoc(doc);
      return {
        className: cls,
        isSavedInDb: true,
        exam: activeExam,
        entries: entriesByExamId.get(activeExam.id) ?? [],
        archivedExams,
      };
    });

    return {
      institution,
      classes,
      isDbConnected: true,
    };
  } catch (err) {
    console.error("Failed to fetch quick results workspace data:", err);
    return {
      institution,
      classes: QUICK_CLASS_LIST.map((cls) =>
        buildDefaultClassItem(cls, institution.activeSession)
      ),
      isDbConnected: false,
    };
  }
}
