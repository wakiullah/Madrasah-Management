"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { clearSessionCookie, setSessionCookie } from "@/lib/auth";
import { User } from "./user.model";
import { Institution } from "@/modules/institution/institution.model";
import { AcademicSession } from "@/modules/academics/session.model";
import { ClassRoom } from "@/modules/academics/class.model";

export interface AuthActionState {
  error?: string;
}

const loginSchema = z.object({
  email: z.string().trim().email("সঠিক ইমেইল ঠিকানা লিখুন"),
  password: z.string().min(6, "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে"),
});

const setupSchema = z.object({
  institutionName: z
    .string()
    .trim()
    .min(3, "প্রতিষ্ঠানের নাম কমপক্ষে ৩ অক্ষরের হতে হবে"),
  address: z.string().trim().min(3, "প্রতিষ্ঠানের ঠিকানা লিখুন"),
  phone: z.string().trim().min(10, "সঠিক মোবাইল নম্বর লিখুন"),
  adminName: z.string().trim().min(2, "প্রশাসকের নাম লিখুন"),
  email: z.string().trim().email("সঠিক ইমেইল ঠিকানা লিখুন"),
  password: z.string().min(6, "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে"),
});

const DEFAULT_CLASSES = [
  { name: "প্লে / নূরানী", numericOrder: 1 },
  { name: "প্রথম শ্রেণি", numericOrder: 2 },
  { name: "দ্বিতীয় শ্রেণি", numericOrder: 3 },
  { name: "তৃতীয় শ্রেণি", numericOrder: 4 },
  { name: "চতুর্থ শ্রেণি", numericOrder: 5 },
  { name: "পঞ্চম শ্রেণি", numericOrder: 6 },
  { name: "ষষ্ঠ শ্রেণি", numericOrder: 7 },
  { name: "সপ্তম শ্রেণি", numericOrder: 8 },
  { name: "অষ্টম শ্রেণি", numericOrder: 9 },
  { name: "নবম শ্রেণি", numericOrder: 10 },
  { name: "দশম শ্রেণি", numericOrder: 11 },
  { name: "হিফজ বিভাগ", numericOrder: 12 },
];

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isDatabaseConfigured()) {
    return {
      error:
        "MongoDB এখনো সংযুক্ত হয়নি। .env.local ফাইলে MONGODB_URI সেট করে পুনরায় চেষ্টা করুন।",
    };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "তথ্য সঠিক নয়" };
  }

  try {
    await connectDB();
    const user = await User.findOne({
      email: parsed.data.email.toLowerCase(),
      isActive: true,
    }).lean();

    if (!user) {
      return { error: "ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।" };
    }

    const validPassword = await bcrypt.compare(
      parsed.data.password,
      user.passwordHash
    );
    if (!validPassword) {
      return { error: "ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।" };
    }

    const institution = await Institution.findById(user.institutionId).lean();
    if (!institution || !institution.isActive) {
      return { error: "আপনার প্রতিষ্ঠানের অ্যাকাউন্টটি বর্তমানে নিষ্ক্রিয়।" };
    }

    await setSessionCookie({
      userId: user._id.toString(),
      institutionId: institution._id.toString(),
      institutionName: institution.nameBn,
      name: user.name,
      email: user.email,
      role: user.role,
    });
  } catch (err) {
    console.error("Login error:", err);
    return { error: "সার্ভারে সংযোগে সমস্যা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।" };
  }

  redirect("/");
}

export async function setupInstitutionAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isDatabaseConfigured()) {
    return {
      error:
        "MongoDB এখনো সংযুক্ত হয়নি। .env.local ফাইলে MONGODB_URI সেট করে পুনরায় চেষ্টা করুন।",
    };
  }

  const parsed = setupSchema.safeParse({
    institutionName: formData.get("institutionName"),
    address: formData.get("address"),
    phone: formData.get("phone"),
    adminName: formData.get("adminName"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "তথ্য সঠিক নয়" };
  }

  try {
    await connectDB();

    const existingUser = await User.findOne({
      email: parsed.data.email.toLowerCase(),
    }).lean();
    if (existingUser) {
      return { error: "এই ইমেইল দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট রয়েছে।" };
    }

    const slug = `inst-${Date.now().toString(36)}`;
    const institution = await Institution.create({
      slug,
      nameBn: parsed.data.institutionName,
      address: parsed.data.address,
      phone: parsed.data.phone,
      type: "MADRASA",
    });

    await AcademicSession.create({
      institutionId: institution._id,
      name: "২০২৬",
      isCurrent: true,
    });

    await ClassRoom.insertMany(
      DEFAULT_CLASSES.map((c) => ({
        institutionId: institution._id,
        name: c.name,
        numericOrder: c.numericOrder,
        sections: ["ক"],
      }))
    );

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const user = await User.create({
      institutionId: institution._id,
      name: parsed.data.adminName,
      email: parsed.data.email.toLowerCase(),
      phone: parsed.data.phone,
      passwordHash,
      role: "SUPER_ADMIN",
    });

    await setSessionCookie({
      userId: user._id.toString(),
      institutionId: institution._id.toString(),
      institutionName: institution.nameBn,
      name: user.name,
      email: user.email,
      role: user.role,
    });
  } catch (err) {
    console.error("Institution setup error:", err);
    return { error: "প্রতিষ্ঠান নিবন্ধন করা যায়নি। পুনরায় চেষ্টা করুন।" };
  }

  redirect("/");
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
  redirect("/login");
}
