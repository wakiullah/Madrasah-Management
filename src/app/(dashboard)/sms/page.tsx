import { MessageSquareText } from "lucide-react";
import { ModuleOverview } from "@/components/layout/module-overview";

export default function SmsPage() {
  return (
    <ModuleOverview
      title="বাল্ক এসএমএস"
      subtitle="সকল শিক্ষার্থী এবং শিক্ষক-কর্মচারীর মোবাইলে একসাথে বার্তা পাঠান"
      phase="ধাপ ৪: যোগাযোগ মডিউল"
      icon={MessageSquareText}
      plannedFeatures={[
        "সকল শিক্ষার্থী, নির্দিষ্ট শ্রেণি বা শিক্ষক-কর্মচারী নির্বাচন",
        "বাংলা ইউনিকোড ক্যারেক্টার ও এসএমএস পার্ট লাইভ কাউন্টার",
        "বাংলাদেশি এসএমএস গেটওয়ে (SSL Wireless / BulkSMSBD / GreenWeb) সাপোর্ট",
        "পাঠানো বার্তার স্ট্যাটাস ও ইতিহাস লগ",
      ]}
    />
  );
}
