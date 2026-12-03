import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { getCurrentSession } from "@/lib/auth";
import { Institution } from "./institution.model";
import { AcademicSession } from "@/modules/academics/session.model";

export interface InstitutionSummary {
  id: string;
  sessionId: string;
  nameBn: string;
  nameEn: string;
  nameAr: string;
  type: "MADRASA" | "SCHOOL" | "BOTH";
  eiinOrCode: string;
  establishedYear: string;
  address: string;
  phone: string;
  email: string;
  logoUrl: string;
  headSignatureUrl: string;
  padTopText: string;
  headTitle: string;
  headName: string;
  activeSession: string;
  isDbConnected: boolean;
}

const DEFAULT_PREVIEW_INSTITUTION: InstitutionSummary = {
  id: "preview-default",
  sessionId: "preview-session",
  nameBn: "দারুল উলূম আদর্শ মাদ্রাসা ও এতিমখানা",
  nameEn: "Darul Ulum Ideal Madrasa",
  nameAr: "المدرسة المثالية دار العلوم",
  type: "MADRASA",
  eiinOrCode: "১২৩৪৫৬",
  establishedYear: "১৯৯৮",
  address: "স্টেশন রোড, সদর, ঢাকা-১২০০",
  phone: "০১৭০০-০০০০০০",
  email: "info@madrasa.edu.bd",
  logoUrl: "",
  headSignatureUrl: "",
  padTopText: "বিসমিল্লাহির রাহমানির রাহীম",
  headTitle: "মুহতামিম / প্রধান শিক্ষক",
  headName: "মাওলানা আব্দুর রহমান",
  activeSession: "২০২৬",
  isDbConnected: false,
};

export async function getActiveInstitution(): Promise<InstitutionSummary> {
  if (!isDatabaseConfigured()) {
    return DEFAULT_PREVIEW_INSTITUTION;
  }

  try {
    await connectDB();
    const userSession = await getCurrentSession();

    let inst = userSession?.institutionId
      ? await Institution.findById(userSession.institutionId).lean()
      : await Institution.findOne({ isActive: true }).lean();

    if (!inst) {
      const created = await Institution.create({
        slug: "default-institution",
        nameBn: DEFAULT_PREVIEW_INSTITUTION.nameBn,
        nameEn: DEFAULT_PREVIEW_INSTITUTION.nameEn,
        nameAr: DEFAULT_PREVIEW_INSTITUTION.nameAr,
        type: "MADRASA",
        eiinOrCode: DEFAULT_PREVIEW_INSTITUTION.eiinOrCode,
        establishedYear: DEFAULT_PREVIEW_INSTITUTION.establishedYear,
        address: DEFAULT_PREVIEW_INSTITUTION.address,
        phone: DEFAULT_PREVIEW_INSTITUTION.phone,
        email: DEFAULT_PREVIEW_INSTITUTION.email,
        padTopText: DEFAULT_PREVIEW_INSTITUTION.padTopText,
        headTitle: DEFAULT_PREVIEW_INSTITUTION.headTitle,
        headName: DEFAULT_PREVIEW_INSTITUTION.headName,
      });
      inst = created.toObject();
    }

    let academicSession = await AcademicSession.findOne({
      institutionId: inst._id,
      isCurrent: true,
    }).lean();

    if (!academicSession) {
      const createdSession = await AcademicSession.create({
        institutionId: inst._id,
        name: "২০২৬",
        isCurrent: true,
      });
      academicSession = createdSession.toObject();
    }

    return {
      id: inst._id.toString(),
      sessionId: academicSession._id.toString(),
      nameBn: inst.nameBn,
      nameEn: inst.nameEn ?? "",
      nameAr: inst.nameAr ?? "",
      type: inst.type,
      eiinOrCode: inst.eiinOrCode ?? "",
      establishedYear: inst.establishedYear ?? "",
      address: inst.address,
      phone: inst.phone,
      email: inst.email ?? "",
      logoUrl: inst.logoUrl ?? "",
      headSignatureUrl: inst.headSignatureUrl ?? "",
      padTopText: inst.padTopText ?? "বিসমিল্লাহির রাহমানির রাহীম",
      headTitle: inst.headTitle ?? "প্রধান শিক্ষক / মুহতামিম",
      headName: inst.headName ?? "",
      activeSession: academicSession.name,
      isDbConnected: true,
    };
  } catch {
    return DEFAULT_PREVIEW_INSTITUTION;
  }
}
