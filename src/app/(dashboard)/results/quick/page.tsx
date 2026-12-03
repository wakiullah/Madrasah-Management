import { getQuickResultsWorkspaceData } from "@/modules/results/quick/quick-result.service";
import { QuickResultsWorkspace } from "@/modules/results/quick/components/quick-results-workspace";

export const dynamic = "force-dynamic";

export default async function QuickResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ class?: string }>;
}) {
  const [data, params] = await Promise.all([
    getQuickResultsWorkspaceData(),
    searchParams,
  ]);

  return (
    <div className="mx-auto max-w-7xl">
      <QuickResultsWorkspace
        data={data}
        initialClassName={params.class ?? null}
      />
    </div>
  );
}
