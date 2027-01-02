import { NumberToWordsView } from "~/features/text-tools";
import { buildPageMeta } from "~/lib/seo";

export function meta() {
  return buildPageMeta({
    title: "Number to Words · Nepal Bank Cheque & Lakh/Crore Writer",
    description:
      "Convert numbers into English Lakh/Crore and Nepali Devanagari words for bank cheques, with paisa, place-value check, and cheque preview.",
    path: "/tools/number-to-words",
    applicationCategory: "FinanceApplication",
    faq: [
      {
        question: "How do you write Rs. 1,25,000 in words on a Nepali bank cheque?",
        answer:
          "In English: Rupees One Lakh Twenty Five Thousand Only. In Nepali: एक लाख पच्चीस हजार रुपैयाँ मात्र.",
      },
      {
        question: "Does this tool support Nepali Devanagari digits and Paisa?",
        answer:
          "Yes. Enter English or Nepali digits like १२५०००.५० to get exact cheque wording with paisa in both English and Devanagari up to 99 Kharab.",
      },
    ],
  });
}

export default function NumberToWordsRoute() {
  return <NumberToWordsView />;
}
