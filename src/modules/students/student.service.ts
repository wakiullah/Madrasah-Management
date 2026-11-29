import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { getActiveInstitution } from "@/modules/institution/institution.service";
import { ClassRoom } from "@/modules/academics/class.model";
import { Student } from "./student.model";

export interface ClassOption {
  id: string;
  name: string;
  numericOrder: number;
  sections: string[];
}

export interface StudentRow {
  id: string;
  roll: number;
  classId: string;
  className: string;
  section: string;
  name: string;
  fatherName: string;
  phone: string;
  address: string;
}

const DEFAULT_CLASS_NAMES = [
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

const PREVIEW_CLASSES: ClassOption[] = DEFAULT_CLASS_NAMES.map((name, idx) => ({
  id: `cls-${idx + 1}`,
  name,
  numericOrder: idx + 1,
  sections: ["ক", "খ"],
}));

const PREVIEW_STUDENTS: StudentRow[] = [
  {
    id: "1",
    roll: 1,
    classId: "cls-7",
    className: "ষষ্ঠ শ্রেণি",
    section: "ক",
    name: "মোহাম্মদ আব্দুল্লাহ আল মামুন",
    fatherName: "মোঃ আবুল কাশেম",
    phone: "০১৭১১-২২৩৩৪৪",
    address: "গ্রাম: উত্তরপাড়া, ডাক: সদর, জেলা: কুমিল্লা",
  },
  {
    id: "2",
    roll: 2,
    classId: "cls-7",
    className: "ষষ্ঠ শ্রেণি",
    section: "ক",
    name: "তানভীর আহমেদ",
    fatherName: "মোঃ রফিকুল ইসলাম",
    phone: "০১৮১৯-৫৫৬৬৭৭",
    address: "স্টেশন রোড, ওয়ার্ড নং-০৪, সদর",
  },
  {
    id: "3",
    roll: 1,
    classId: "cls-12",
    className: "হিফজ বিভাগ",
    section: "ক",
    name: "হাফেজ সাদমান সাকিব",
    fatherName: "মাওলানা নূরুল আমিন",
    phone: "০১৯১২-৮৮৯৯০০",
    address: "মসজিদ রোড, দক্ষিণ বাজার",
  },
  {
    id: "4",
    roll: 3,
    classId: "cls-6",
    className: "পঞ্চম শ্রেণি",
    section: "খ",
    name: "ফাতিমা তুজ জোহরা",
    fatherName: "মোঃ সাইফুল ইসলাম",
    phone: "০১৬৭৫-১১২২৩৩",
    address: "কলেজ পাড়া, বাসা নং-১২",
  },
];

export async function getStudentsAndClasses(): Promise<{
  students: StudentRow[];
  classes: ClassOption[];
  isDbConnected: boolean;
}> {
  if (!isDatabaseConfigured()) {
    return {
      students: PREVIEW_STUDENTS,
      classes: PREVIEW_CLASSES,
      isDbConnected: false,
    };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    let classDocs = await ClassRoom.find({
      institutionId: institution.id,
      isActive: true,
    })
      .sort({ numericOrder: 1 })
      .lean();

    if (classDocs.length === 0) {
      await ClassRoom.insertMany(
        DEFAULT_CLASS_NAMES.map((name, idx) => ({
          institutionId: institution.id,
          name,
          numericOrder: idx + 1,
          sections: ["ক"],
        }))
      );
      classDocs = await ClassRoom.find({
        institutionId: institution.id,
        isActive: true,
      })
        .sort({ numericOrder: 1 })
        .lean();
    }

    const classMap = new Map<string, string>();
    const classes: ClassOption[] = classDocs.map((c) => {
      const id = c._id.toString();
      classMap.set(id, c.name);
      return {
        id,
        name: c.name,
        numericOrder: c.numericOrder,
        sections: c.sections?.length ? c.sections : ["ক"],
      };
    });

    const studentDocs = await Student.find({
      institutionId: institution.id,
      sessionId: institution.sessionId,
      status: "ACTIVE",
    })
      .sort({ classId: 1, roll: 1 })
      .lean();

    const students: StudentRow[] = studentDocs.map((s) => {
      const classId = s.classId.toString();
      return {
        id: s._id.toString(),
        roll: s.roll,
        classId,
        className: classMap.get(classId) ?? "অনির্ধারিত",
        section: s.section || "ক",
        name: s.name,
        fatherName: s.fatherName,
        phone: s.phone,
        address: s.address,
      };
    });

    return { students, classes, isDbConnected: true };
  } catch (err) {
    console.error("Failed to fetch students:", err);
    return {
      students: PREVIEW_STUDENTS,
      classes: PREVIEW_CLASSES,
      isDbConnected: false,
    };
  }
}
