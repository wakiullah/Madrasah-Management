import { Wallet } from "lucide-react";
import { ModuleOverview } from "@/components/layout/module-overview";

export default function AccountingPage() {
  return (
    <ModuleOverview
      title="আয়-ব্যয় হিসাব"
      subtitle="প্রতিষ্ঠানের সকল আয়, ব্যয়, ক্যাশবুক ও মাসিক আর্থিক প্রতিবেদন"
      phase="ধাপ ৪: হিসাব ব্যবস্থাপনা"
      icon={Wallet}
      plannedFeatures={[
        "ক্যাটাগরি ভিত্তিক আয় এন্ট্রি (বেতন, ভর্তি, অনুদান ইত্যাদি)",
        "ক্যাটাগরি ভিত্তিক ব্যয় এন্ট্রি (বেতন-ভাতা, বিল, মেরামত)",
        "স্বয়ংক্রিয় ভাউচার নম্বর ও ক্যাশ ব্যালেন্স হিসাব",
        "দৈনিক, মাসিক ও বার্ষিক আয়-ব্যয় প্রতিবেদন প্রিন্ট",
      ]}
    />
  );
}
