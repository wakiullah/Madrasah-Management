import { getPublicResultPortalData } from "@/modules/results/public-result.service";
import { PublicResultPortal } from "@/modules/results/components/public-result-portal";

export const dynamic = "force-dynamic";

export default async function StudentResultPortalPage() {
  const data = await getPublicResultPortalData();
  return <PublicResultPortal data={data} />;
}
