import { getQuickResultsWorkspaceData } from "@/modules/results/quick/quick-result.service";
import { QuickResultsWorkspace } from "@/modules/results/quick/components/quick-results-workspace";

export const dynamic = "force-dynamic";

export default async function QuickResultsPage() {
  const data = await getQuickResultsWorkspaceData();

  return (
    <div className="mx-auto max-w-7xl">
      <QuickResultsWorkspace data={data} />
    </div>
  );
}
