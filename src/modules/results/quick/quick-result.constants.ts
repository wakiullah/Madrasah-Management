import type { ExamSubject } from "../grading";

export const QUICK_CLASS_LIST = [
  "প্লে / নূরানী",
  "প্রথম শ্রেণি",
  "দ্বিতীয় শ্রেণি",
  "তৃতীয় শ্রেণি",
  "চতুর্থ শ্রেণি",
  "পঞ্চম শ্রেণি",
  "ষষ্ঠ শ্রেণি",
  "সপ্তম শ্রেণি",
  "অষ্টম শ্রেণি",
  "নবম শ্রেণি (দাখিল)",
  "দশম শ্রেণি (দাখিল)",
  "আলিম / এইচএসসি ১ম বর্ষ",
  "আলিম / এইচএসসি ২য় বর্ষ",
] as const;

export const DAKHIL_DEFAULT_SUBJECTS: ExamSubject[] = [
  { name: "বাংলা ১ম পত্র", fullMarks: 100, passMarks: 33, groupName: "বাংলা", isOptional: false },
  { name: "বাংলা ২য় পত্র", fullMarks: 100, passMarks: 33, groupName: "বাংলা", isOptional: false },
  { name: "ইংরেজি ১ম পত্র", fullMarks: 100, passMarks: 33, groupName: "ইংরেজি", isOptional: false },
  { name: "ইংরেজি ২য় পত্র", fullMarks: 100, passMarks: 33, groupName: "ইংরেজি", isOptional: false },
  { name: "কুরআন মাজীদ ও তাজভীদ", fullMarks: 100, passMarks: 33, groupName: "", isOptional: false },
  { name: "হাদিস শরীফ", fullMarks: 100, passMarks: 33, groupName: "", isOptional: false },
  { name: "আরবি ১ম পত্র", fullMarks: 100, passMarks: 33, groupName: "", isOptional: false },
  { name: "আরবি ২য় পত্র", fullMarks: 100, passMarks: 33, groupName: "", isOptional: false },
  { name: "আকাইদ ও ফিকহ", fullMarks: 100, passMarks: 33, groupName: "", isOptional: false },
  { name: "গণিত", fullMarks: 100, passMarks: 33, groupName: "", isOptional: false },
  { name: "তথ্য ও যোগাযোগ প্রযুক্তি", fullMarks: 50, passMarks: 17, groupName: "", isOptional: false },
  { name: "উচ্চতর গণিত / কৃষি (৪র্থ)", fullMarks: 100, passMarks: 33, groupName: "", isOptional: true },
];

export const ALIM_DEFAULT_SUBJECTS: ExamSubject[] = [
  { name: "বাংলা ১ম পত্র", fullMarks: 100, passMarks: 33, groupName: "বাংলা", isOptional: false },
  { name: "বাংলা ২য় পত্র", fullMarks: 100, passMarks: 33, groupName: "বাংলা", isOptional: false },
  { name: "ইংরেজি ১ম পত্র", fullMarks: 100, passMarks: 33, groupName: "ইংরেজি", isOptional: false },
  { name: "ইংরেজি ২য় পত্র", fullMarks: 100, passMarks: 33, groupName: "ইংরেজি", isOptional: false },
  { name: "কুরআন মাজীদ", fullMarks: 100, passMarks: 33, groupName: "", isOptional: false },
  { name: "হাদিস ও উসুলুল হাদিস", fullMarks: 100, passMarks: 33, groupName: "", isOptional: false },
  { name: "আরবি ১ম পত্র", fullMarks: 100, passMarks: 33, groupName: "আরবি", isOptional: false },
  { name: "আরবি ২য় পত্র", fullMarks: 100, passMarks: 33, groupName: "আরবি", isOptional: false },
  { name: "আল-ফিকহ ১ম পত্র", fullMarks: 100, passMarks: 33, groupName: "ফিকহ", isOptional: false },
  { name: "আল-ফিকহ ২য় পত্র", fullMarks: 100, passMarks: 33, groupName: "ফিকহ", isOptional: false },
  { name: "তথ্য ও যোগাযোগ প্রযুক্তি", fullMarks: 100, passMarks: 33, groupName: "", isOptional: false },
  { name: "অতিরিক্ত / ৪র্থ বিষয়", fullMarks: 100, passMarks: 33, groupName: "", isOptional: true },
];

export function getDefaultSubjectsForClass(className: string): ExamSubject[] {
  if (
    className.includes("নবম") ||
    className.includes("দশম") ||
    className.includes("দাখিল")
  ) {
    return DAKHIL_DEFAULT_SUBJECTS.map((s) => ({ ...s }));
  }

  if (className.includes("আলিম") || className.includes("এইচএসসি")) {
    return ALIM_DEFAULT_SUBJECTS.map((s) => ({ ...s }));
  }

  return [
    { name: "বাংলা", fullMarks: 100, passMarks: 33, groupName: "", isOptional: false },
    { name: "ইংরেজি", fullMarks: 100, passMarks: 33, groupName: "", isOptional: false },
    { name: "গণিত", fullMarks: 100, passMarks: 33, groupName: "", isOptional: false },
    { name: "ইসলাম ও নৈতিক শিক্ষা", fullMarks: 100, passMarks: 33, groupName: "", isOptional: false },
  ];
}
