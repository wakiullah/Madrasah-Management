import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

/**
 * ইংরেজি সংখ্যাকে বাংলা সংখ্যায় রূপান্তর করে (যেমন: 2026 -> ২০২৬)
 */
export function toBnDigits(value: string | number): string {
  return String(value).replace(/\d/g, (digit) => BN_DIGITS[Number(digit)] ?? digit);
}

/**
 * বাংলাদেশি টাকা ফরম্যাট করে (যেমন: 12500 -> ৳১২,৫০০)
 */
export function formatTaka(amount: number): string {
  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(amount);
  return `৳${toBnDigits(formatted)}`;
}

/**
 * বাংলাদেশের মোবাইল নম্বর 8801XXXXXXXXX ফরম্যাটে নরমালাইজ করে (Bulk SMS-এর জন্য)
 */
export function normalizeBdPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("8801") && digits.length === 13) {
    return digits;
  }
  if (digits.startsWith("01") && digits.length === 11) {
    return `88${digits}`;
  }
  if (digits.startsWith("1") && digits.length === 10) {
    return `880${digits}`;
  }
  return digits;
}
