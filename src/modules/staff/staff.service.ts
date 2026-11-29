import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { getActiveInstitution } from "@/modules/institution/institution.service";
import { Staff } from "./staff.model";

export interface StaffRow {
  id: string;
  name: string;
  designation: string;
  type: "TEACHER" | "STAFF";
  phone: string;
  address: string;
  monthlySalary: number;
}

const PREVIEW_STAFF: StaffRow[] = [
  {
    id: "st-1",
    name: "মাওলানা আব্দুর রহমান",
    designation: "মুহতামিম / প্রধান শিক্ষক",
    type: "TEACHER",
    phone: "০১৭১২-৩৪৫৬৭৮",
    address: "স্টেশন রোড, সদর",
    monthlySalary: 25000,
  },
  {
    id: "st-2",
    name: "হাফেজ মোঃ ইউসুফ আলী",
    designation: "প্রধান শিক্ষক (হিফজ বিভাগ)",
    type: "TEACHER",
    phone: "০১৮১৭-৯৮৭৬৫৪",
    address: "মসজিদ রোড, দক্ষিণ বাজার",
    monthlySalary: 18000,
  },
  {
    id: "st-3",
    name: "মোঃ কামরুল হাসান",
    designation: "সহকারী শিক্ষক (গণিত ও ইংরেজি)",
    type: "TEACHER",
    phone: "০১৯১৫-৪৪৫৫৬৬",
    address: "কলেজ পাড়া, সদর",
    monthlySalary: 16000,
  },
  {
    id: "st-4",
    name: "মোঃ জসিম উদ্দিন",
    designation: "অফিস সহকারী ও হিসাবরক্ষক",
    type: "STAFF",
    phone: "০১৬৭০-২২৩৩১১",
    address: "উত্তরপাড়া, সদর",
    monthlySalary: 12000,
  },
];

export async function getStaffList(): Promise<{
  staff: StaffRow[];
  isDbConnected: boolean;
}> {
  if (!isDatabaseConfigured()) {
    return { staff: PREVIEW_STAFF, isDbConnected: false };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    const docs = await Staff.find({
      institutionId: institution.id,
      isActive: true,
    })
      .sort({ type: 1, name: 1 })
      .lean();

    const staff: StaffRow[] = docs.map((d) => ({
      id: d._id.toString(),
      name: d.name,
      designation: d.designation,
      type: d.type,
      phone: d.phone,
      address: d.address ?? "",
      monthlySalary: d.monthlySalary ?? 0,
    }));

    return { staff, isDbConnected: true };
  } catch (err) {
    console.error("Failed to fetch staff:", err);
    return { staff: PREVIEW_STAFF, isDbConnected: false };
  }
}
