import type { Metadata } from "next";
import {
  Hind_Siliguri,
  Noto_Serif_Bengali,
  Noto_Naskh_Arabic,
  Playfair_Display,
} from "next/font/google";
import { ThemeProvider } from "@/components/providers/theme-provider";
import "./globals.css";

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

const notoSerifBengali = Noto_Serif_Bengali({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bn-formal",
  display: "swap",
});

const notoNaskhArabic = Noto_Naskh_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "700"],
  variable: "--font-ar-formal",
  display: "swap",
});

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-en-formal",
  display: "swap",
});

export const metadata: Metadata = {
  title: "শিক্ষাঙ্গন — স্কুল ও মাদ্রাসা ব্যবস্থাপনা সফটওয়্যার",
  description:
    "আধুনিক স্কুল ও মাদ্রাসা ব্যবস্থাপনা সফটওয়্যার: শিক্ষার্থী ডিরেক্টরি, ফলাফল, প্যাড ও সনদ, রুটিন, আয়-ব্যয় ও বাল্ক এসএমএস।",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bn" suppressHydrationWarning>
      <body
        className={`${hindSiliguri.variable} ${notoSerifBengali.variable} ${notoNaskhArabic.variable} ${playfairDisplay.variable} font-sans antialiased`}
      >
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
