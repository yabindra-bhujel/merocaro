import { describe, expect, it } from "vitest";

import {
  convertNumerals,
  countTextStats,
  detectLikelyScript,
  preetiToUnicode,
  unicodeToPreeti,
} from "./preeti-unicode";

describe("preetiToUnicode", () => {
  it("converts core Nepali words accurately", () => {
    expect(preetiToUnicode("g]kfn")).toBe("नेपाल");
    expect(preetiToUnicode("gd:t]")).toBe("नमस्ते");
    expect(preetiToUnicode("g]kfn ;/sf/")).toBe("नेपाल सरकार");
    expect(preetiToUnicode("sf7df8f}F")).toBe("काठमाडौँ");
    expect(preetiToUnicode("sf7df8f}+")).toBe("काठमाडौं");
  });

  it("reorders hraswa i-kar (l) across single consonants, half-letters, and rakar", () => {
    expect(preetiToUnicode("lktf")).toBe("पिता");
    expect(preetiToUnicode("lglZrt")).toBe("निश्चित");
    expect(preetiToUnicode("ljBfno")).toBe("विद्यालय");
    expect(preetiToUnicode("lj1fg")).toBe("विज्ञान");
    expect(preetiToUnicode("k|lqmof")).toBe("प्रक्रिया");
    expect(preetiToUnicode("lk|o")).toBe("प्रिय");
  });

  it("reorders reph ({) over base consonants, matras, and conjuncts", () => {
    expect(preetiToUnicode("sfo{qmd")).toBe("कार्यक्रम");
    expect(preetiToUnicode("lgdf{0f")).toBe("निर्माण");
    expect(preetiToUnicode("cy{ dGqfno")).toBe("अर्थ मन्त्रालय");
    expect(preetiToUnicode('k"0f{')).toBe("पूर्ण");
    expect(preetiToUnicode(';"o{')).toBe("सूर्य");
    expect(preetiToUnicode("jflif{s")).toBe("वार्षिक");
    expect(preetiToUnicode("b'Jo{jxf/")).toBe("दुर्व्यवहार");
    expect(preetiToUnicode("cGt/f{li6«o")).toBe("अन्तर्राष्ट्रिय");
  });

  it("handles Preeti m-tail forms (फ, झ, ऊ, क्र, क्त) without leaking across spaces", () => {
    expect(preetiToUnicode("cfkm\\gf]")).toBe("आफ्नो");
    expect(preetiToUnicode("pm")).toBe("ऊ");
    expect(preetiToUnicode("em08f")).toBe("झण्डा");
    expect(preetiToUnicode("k]m/L")).toBe("फेरी");
    expect(preetiToUnicode("qmd")).toBe("क्रम");
    expect(preetiToUnicode("eQm")).toBe("भक्त");
    expect(preetiToUnicode("O{Zj/")).toBe("ईश्वर");
  });

  it("converts numerals according to the numeral preference", () => {
    expect(preetiToUnicode("@)*# ;fn")).toBe("२०८३ साल");
    expect(preetiToUnicode("@)*# ;fn", { numerals: "english" })).toBe("2083 साल");
  });

  it("supports Kantipur and PCS Nepali legacy fonts", () => {
    expect(preetiToUnicode("g]kfn", { font: "kantipur" })).toBe("नेपाल");
    expect(preetiToUnicode("2083 ;fn", { font: "pcs" })).toBe("२०८३ साल");
  });
});

describe("unicodeToPreeti", () => {
  it("converts Unicode Nepali back to valid Preeti keystrokes", () => {
    expect(unicodeToPreeti("नेपाल")).toBe("g]kfn");
    expect(unicodeToPreeti("नमस्ते")).toBe("gd:t]");
    expect(unicodeToPreeti("विद्यालय")).toBe("ljBfno");
    expect(unicodeToPreeti("कार्यक्रम")).toBe("sfo{qmd");
    expect(unicodeToPreeti("निर्माण")).toBe("lgdf{0f");
    expect(unicodeToPreeti("प्रक्रिया")).toBe("k|lqmof");
    expect(unicodeToPreeti("निश्चित")).toBe("lglZrt");
    expect(unicodeToPreeti("वार्षिक")).toBe("jflif{s");
    expect(unicodeToPreeti("अर्थ मन्त्रालय")).toBe("cy{ dGqfno");
    expect(unicodeToPreeti("अन्तर्राष्ट्रिय")).toBe("cGt/f{li6«o");
    expect(unicodeToPreeti("२०८३ साल")).toBe("@)*# ;fn");
  });

  it("round-trips representative Nepali sentences cleanly", () => {
    const sentences = [
      "नेपाल सरकार, अर्थ मन्त्रालय, काठमाडौँ ।",
      "विद्यालय र विज्ञान कार्यक्रम २०८३ सालमा निर्माण भयो ।",
      "अन्तर्राष्ट्रिय वार्षिक प्रतिवेदन पूर्ण भयो ।",
      "दुर्व्यवहार तथा प्रक्रिया निश्चित गर्नुहोस् ।",
      "नेपाल राष्ट्र बैंक रू १०,००० ।",
      "आफ्नो क्रम भक्त ईश्वर श्री क्षेत्र ।",
    ];

    for (const sentence of sentences) {
      const preeti = unicodeToPreeti(sentence);
      expect(preetiToUnicode(preeti)).toBe(sentence);
    }
  });

  it("optionally preserves ASCII digits when convertAsciiDigits is false", () => {
    expect(unicodeToPreeti("साल 2083", { convertAsciiDigits: true })).toBe(";fn @)*#");
    expect(unicodeToPreeti("साल 2083", { convertAsciiDigits: false })).toBe(";fn 2083");
  });
});

describe("helpers", () => {
  it("converts numerals between Devanagari and English", () => {
    expect(convertNumerals("२०८३-०९-१५", "english")).toBe("2083-09-15");
    expect(convertNumerals("2083-09-15", "nepali")).toBe("२०८३-०९-१५");
  });

  it("counts text stats accurately", () => {
    expect(countTextStats("")).toEqual({ chars: 0, words: 0, lines: 0 });
    expect(countTextStats("नेपाल सरकार\nकाठमाडौँ")).toEqual({ chars: 20, words: 3, lines: 2 });
  });

  it("detects likely script from input text", () => {
    expect(detectLikelyScript("")).toBe("unknown");
    expect(detectLikelyScript("नेपाल सरकार")).toBe("unicode");
    expect(detectLikelyScript("g]kfn ;/sf/")).toBe("preeti");
  });
});
