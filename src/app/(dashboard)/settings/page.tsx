import { getCurrentSession } from "@/lib/auth";
import { getActiveInstitution } from "@/modules/institution/institution.service";
import { getAcademicSessionsSummary } from "@/modules/academics/session.service";
import { InstitutionSettingsForm } from "@/modules/institution/components/institution-settings-form";
import { SessionManagerCard } from "@/modules/academics/components/session-manager-card";
import { AccountSecuritySettings } from "@/modules/auth/components/account-security-settings";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const [institution, session, academicSessions] = await Promise.all([
    getActiveInstitution(),
    getCurrentSession(),
    getAcademicSessionsSummary(),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          প্রতিষ্ঠান ও অ্যাকাউন্ট সেটিংস
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          মাদ্রাসা বা স্কুলের মৌলিক তথ্য, প্যাডের শিরোনাম, শিক্ষাবর্ষ ও লোগো-স্বাক্ষর এবং অ্যাকাউন্টের ইমেইল ও পাসওয়ার্ড পরিচালনা করুন
        </p>
      </div>

      <SessionManagerCard initialSessions={academicSessions} />

      <InstitutionSettingsForm initialData={institution} />

      <AccountSecuritySettings currentEmail={session?.email ?? null} />
    </div>
  );
}
