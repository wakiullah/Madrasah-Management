import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";

function sanitizeFilename(filename: string): string {
  return (
    filename
      .replace(/[\\/:*?"<>|]+/g, "-")
      .replace(/\s+/g, "_")
      .slice(0, 80) || "document"
  );
}

function excludeNoPrint(node: HTMLElement): boolean {
  return !(node.classList && node.classList.contains("no-print"));
}

/**
 * একটি DOM এলিমেন্টকে নিখুঁত বাংলা/আরবি/ইংরেজি ফন্টসহ ফুল-ব্লিড A4 (210mm × 297mm) PDF হিসেবে ডাউনলোড করে
 */
const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;

export async function downloadElementAsA4Pdf(
  element: HTMLElement,
  filename: string
): Promise<void> {
  const dataUrl = await toPng(element, {
    backgroundColor: "#ffffff",
    width: A4_WIDTH_PX,
    height: A4_HEIGHT_PX,
    pixelRatio: 2.5,
    cacheBust: true,
    filter: excludeNoPrint,
    style: {
      width: `${A4_WIDTH_PX}px`,
      minHeight: `${A4_HEIGHT_PX}px`,
      height: `${A4_HEIGHT_PX}px`,
      transform: "none",
      margin: "0",
    },
  });

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  pdf.addImage(dataUrl, "PNG", 0, 0, 210, 297, undefined, "FAST");
  pdf.save(`${sanitizeFilename(filename)}.pdf`);
}

/**
 * কন্টেন্টের প্রকৃত প্রস্থ ও উচ্চতা অনুযায়ী (কোনো স্ট্রেচ বা বিকৃতি ছাড়াই) ডাইনামিক সাইজের PDF ডাউনলোড করে
 */
export async function downloadElementAsAutoSizePdf(
  element: HTMLElement,
  filename: string
): Promise<void> {
  const rect = element.getBoundingClientRect();
  const widthPx = Math.max(element.scrollWidth, Math.ceil(rect.width));
  const heightPx = Math.max(element.scrollHeight, Math.ceil(rect.height));

  const dataUrl = await toPng(element, {
    backgroundColor: "#ffffff",
    width: widthPx,
    height: heightPx,
    pixelRatio: 2.5,
    cacheBust: true,
    filter: excludeNoPrint,
  });

  // 1px ≈ 0.264583mm — কন্টেন্টের আসল রেশিও হুবহু বজায় রাখবে
  const pxToMm = 0.264583;
  const widthMm = Number((widthPx * pxToMm).toFixed(2));
  const heightMm = Number((heightPx * pxToMm).toFixed(2));

  const pdf = new jsPDF({
    orientation: widthMm >= heightMm ? "landscape" : "portrait",
    unit: "mm",
    format: [widthMm, heightMm],
    compress: true,
  });

  pdf.addImage(dataUrl, "PNG", 0, 0, widthMm, heightMm, undefined, "FAST");
  pdf.save(`${sanitizeFilename(filename)}.pdf`);
}
