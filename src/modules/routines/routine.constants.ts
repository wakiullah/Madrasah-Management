export const WEEK_DAYS = [
  "শনিবার",
  "রবিবার",
  "সোমবার",
  "মঙ্গলবার",
  "বুধবার",
  "বৃহস্পতিবার",
] as const;

export interface PeriodItem {
  periodNo: number;
  label: string;
  startTime: string;
  endTime: string;
  isBreak: boolean;
}

export interface ClassRoutineEntry {
  day: string;
  periodNo: number;
  subject: string;
  teacherId: string;
  teacherName: string;
  room: string;
}

export interface ClassRoutineItem {
  id: string;
  classId: string;
  section: string;
  periods: PeriodItem[];
  entries: ClassRoutineEntry[];
}

export interface ExamRoutineEntry {
  date: string;
  dayName: string;
  time: string;
  subject: string;
  room: string;
}

export interface ExamRoutineItem {
  id: string;
  classId: string;
  className: string;
  examName: string;
  instructions: string;
  entries: ExamRoutineEntry[];
}

export const DEFAULT_PERIODS: PeriodItem[] = [
  { periodNo: 1, label: "১ম পিরিয়ড", startTime: "০৯:০০", endTime: "০৯:৪৫", isBreak: false },
  { periodNo: 2, label: "২য় পিরিয়ড", startTime: "০৯:৪৫", endTime: "১০:৩০", isBreak: false },
  { periodNo: 3, label: "৩য় পিরিয়ড", startTime: "১০:৩০", endTime: "১১:১৫", isBreak: false },
  { periodNo: 4, label: "টিফিন বিরতি", startTime: "১১:১৫", endTime: "১১:৪৫", isBreak: true },
  { periodNo: 5, label: "৪র্থ পিরিয়ড", startTime: "১১:৪৫", endTime: "১২:৩০", isBreak: false },
  { periodNo: 6, label: "৫ম পিরিয়ড", startTime: "১২:৩০", endTime: "০১:১৫", isBreak: false },
];
