import { toBnDigits } from "@/lib/utils";
import type { StudentRow } from "@/modules/students/student.service";
import type { PadLanguagePreset } from "./document.service";

export interface TemplateContext {
  student?: StudentRow;
  institutionNameBn: string;
  institutionNameEn: string;
  institutionNameAr: string;
  session: string;
}

export function buildTestimonialTemplate(
  preset: PadLanguagePreset,
  ctx: TemplateContext
): { title: string; body: string } {
  const s = ctx.student;
  const name = s?.name || "[শিক্ষার্থীর নাম]";
  const father = s?.fatherName || "[পিতার নাম]";
  const cls = s?.className || "[শ্রেণি]";
  const section = s?.section || "ক";
  const roll = s ? toBnDigits(s.roll) : "[রোল]";
  const address = s?.address || "[ঠিকানা]";

  if (preset === "EN") {
    return {
      title: "TESTIMONIAL",
      body: `This is to certify that ${name}, son/daughter of ${father}, residing at ${address}, was a regular student of Class ${cls} (Section: ${section}, Roll No: ${s?.roll ?? "—"}) of ${ctx.institutionNameEn || ctx.institutionNameBn} during the academic session ${ctx.session}.\n\nTo the best of my knowledge, he/she bears a good moral character and did not take part in any activity subversive of the state or of discipline during his/her stay in this institution.\n\nI wish him/her every success in life.`,
    };
  }

  if (preset === "AR") {
    return {
      title: "شهادة حسن السيرة والسلوك",
      body: `نشهد بأن الطالب / الطالبة ${name}، ابن / ابنة ${father}، المقيم في ${address}، كان طالباً منتظماً في الصف ${cls} (الرقم: ${roll}) في ${ctx.institutionNameAr || ctx.institutionNameBn} خلال العام الدراسي ${ctx.session}.\n\nوقد عرف عنه حسن الأخلاق والاستقامة والالتزام بالأنظمة طوال فترة دراسته في المؤسسة.\n\nنتمنى له دوام التوفيق والنجاح في حياته العلمية والعملية.`,
    };
  }

  return {
    title: "প্রশংসাপত্র",
    body: `এই মর্মে প্রশংসা করা যাইতেছে যে, ${name}, পিতা: ${father}, ঠিকানা: ${address}, অত্র ${ctx.institutionNameBn}-এর শিক্ষাবর্ষ ${ctx.session}-এর ${cls} (শাখা: ${section}, রোল নং: ${roll})-এর একজন নিয়মিত শিক্ষার্থী ছিল।\n\nআমার জানামতে তাহার স্বভাব-চরিত্র অত্যন্ত উত্তম এবং অত্র প্রতিষ্ঠানে অধ্যয়নকালীন সময়ে রাষ্ট্র বা প্রতিষ্ঠানের শৃঙ্খলা পরিপন্থী কোনো কর্মকাণ্ডে জড়িত ছিল না।\n\nআমি তাহার জীবনের সর্বাঙ্গীণ উন্নতি ও উজ্জ্বল ভবিষ্যৎ কামনা করি।`,
  };
}

export function buildCertificateTemplate(
  preset: PadLanguagePreset,
  ctx: TemplateContext
): { title: string; body: string } {
  const s = ctx.student;
  const name = s?.name || "[শিক্ষার্থীর নাম]";
  const father = s?.fatherName || "[পিতার নাম]";
  const cls = s?.className || "[শ্রেণি]";
  const section = s?.section || "ক";
  const roll = s ? toBnDigits(s.roll) : "[রোল]";
  const address = s?.address || "[ঠিকানা]";

  if (preset === "EN") {
    return {
      title: "TO WHOM IT MAY CONCERN",
      body: `This is to certify that ${name}, son/daughter of ${father}, Address: ${address}, is a bonafide regular student of ${ctx.institutionNameEn || ctx.institutionNameBn} studying in Class ${cls} (Section: ${section}, Roll No: ${s?.roll ?? "—"}) for the academic session ${ctx.session}.\n\nThis certificate is issued upon request for official use.`,
    };
  }

  if (preset === "AR") {
    return {
      title: "شهادة إثبات قيد",
      body: `تشهد إدارة ${ctx.institutionNameAr || ctx.institutionNameBn} بأن الطالب / الطالبة ${name}، ابن / ابنة ${father}، العنوان: ${address}، مقيد لدينا بانتظام في الصف ${cls} (الرقم: ${roll}) للعام الدراسي ${ctx.session}.\n\nوقد أُعطيت له هذه الشهادة بناءً على طلبه لتقديمها إلى من يهمه الأمر.`,
    };
  }

  return {
    title: "প্রত্যয়নপত্র",
    body: `এই মর্মে প্রত্যয়ন করা যাইতেছে যে, ${name}, পিতা: ${father}, ঠিকানা: ${address}, অত্র ${ctx.institutionNameBn}-এর শিক্ষাবর্ষ ${ctx.session}-এ ${cls} (শাখা: ${section}, রোল নং: ${roll})-এ অধ্যয়নরত একজন নিয়মিত শিক্ষার্থী।\n\nআমি তাহার সর্বাঙ্গীণ মঙ্গল ও সাফল্য কামনা করি।`,
  };
}

export function buildForwardingTemplate(
  preset: PadLanguagePreset,
  ctx: TemplateContext
): { title: string; recipient: string; body: string } {
  if (preset === "EN") {
    return {
      title: "Forwarding Letter",
      recipient: "To,\nThe Concerned Authority,\n[Office / Institution Name]",
      body: `Subject: Forwarding of necessary documents / application.\n\nDear Sir/Madam,\n\nWith due respect, I am forwarding herewith the required documents from ${ctx.institutionNameEn || ctx.institutionNameBn} for your kind perusal and necessary action.\n\nThanking you for your kind cooperation.`,
    };
  }

  if (preset === "AR") {
    return {
      title: "خطاب إحالة رسمي",
      recipient: "إلى السيد الفاضل /\n[اسم الجهة أو المسؤول]",
      body: `الموضوع: إحالة الأوراق والمستندات المطلوبة.\n\nالسلام عليكم ورحمة الله وبركاته،\n\nتهديكم إدارة ${ctx.institutionNameAr || ctx.institutionNameBn} أطيب التحيات، ونحيل إلى سيادتكم المستندات المرفقة لاتخاذ ما يلزم.\n\nوتفضلوا بقبول فائق الاحترام والتقدير.`,
    };
  }

  return {
    title: "অগ্রায়ণপত্র",
    recipient: "বরাবর,\nউপজেলা মাধ্যমিক শিক্ষা অফিসার / সংশ্লিষ্ট কর্তৃপক্ষ,\n[উপজেলা ও জেলার নাম]",
    body: `বিষয়: প্রয়োজনীয় কাগজপত্র / আবেদনপত্র অগ্রায়ণ প্রসঙ্গে।\n\nমহোদয়,\n\nযথাবিহিত সম্মানপূর্বক বিনীত নিবেদন এই যে, ${ctx.institutionNameBn}-এর পক্ষ হইতে সংশ্লিষ্ট প্রয়োজনীয় কাগজপত্র/আবেদনপত্র আপনার সদয় অবগতি ও পরবর্তী প্রয়োজনীয় ব্যবস্থা গ্রহণের জন্য এতদ্‌সঙ্গে প্রেরণ ও অগ্রায়ণ করা হইল।\n\nঅতএব, মহোদয়ের নিকট বিনীত অনুরোধ, বিষয়টি সদয় বিবেচনা করিয়া প্রয়োজনীয় ব্যবস্থা গ্রহণে বাধিত করিবেন।`,
  };
}
