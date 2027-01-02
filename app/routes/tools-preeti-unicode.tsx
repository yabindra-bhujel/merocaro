import { PreetiUnicodeView } from "~/features/text-tools";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "Preeti to Unicode & Unicode to Preeti Converter · Free Nepali Tool",
    description:
      "Convert Preeti, Kantipur, and PCS Nepali fonts to Nepali Unicode and Unicode back to Preeti instantly in your browser. Clean, fast, and offline-ready.",
    path: "/tools/preeti-unicode",
    applicationCategory: "UtilitiesApplication",
    faq: [
      {
        question: "How do I convert Preeti font text to Nepali Unicode?",
        answer:
          "Paste or type your Preeti text in the left panel. It converts live into standard UTF-8 Nepali Unicode with accurate i-kar, reph, and conjunct handling, ready to copy or download.",
      },
      {
        question: "Can I convert Nepali Unicode back to Preeti for Microsoft Word?",
        answer:
          "Yes. Switch to Unicode → Preeti, paste your Nepali Unicode text, copy the converted keystrokes, and set the font to Preeti in Word, InDesign, or Photoshop.",
      },
      {
        question: "Does this converter work offline and keep my text private?",
        answer:
          "Yes. All conversion runs locally in your browser with zero server uploads and no ads.",
      },
    ],
  });
}

export default function PreetiUnicodeRoute() {
  return <PreetiUnicodeView />;
}
