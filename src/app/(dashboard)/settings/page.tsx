import { getActiveInstitution } from "@/modules/institution/institution.service";
import { InstitutionSettingsForm } from "@/modules/institution/components/institution-settings-form";

export default async function SettingsPage() {
  const institution = await getActiveInstitution();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          প্রতিষ্ঠান সেটিংস
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          মাদ্রাসা বা স্কুলের মৌলিক তথ্য, প্যাডের শিরোনাম এবং প্রধানের তথ্য পরিচালনা করুন
        </p>
      </div>
      <InstitutionSettingsForm initialData={institution} />
    </div>
  );
}
