import { getStaffList } from "@/modules/staff/staff.service";
import { StaffDirectory } from "@/modules/staff/components/staff-directory";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const { staff } = await getStaffList();

  return (
    <div className="mx-auto max-w-7xl">
      <StaffDirectory initialStaff={staff} />
    </div>
  );
}
