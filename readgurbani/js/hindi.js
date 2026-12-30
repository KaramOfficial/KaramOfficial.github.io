/* What a phone heard in Hindi, written as Gurbani writes the same sounds (SPEC 3.7). No page, no state.
   The two scripts stand letter for letter 0x100 apart; what differs is how the two spell one sound, and that is all that is here:
   Hindi's y between vowels (पाया ਪਾਇਆ, दया ਦਇਆ, जय ਜੈ), its joined letters (ध्यान ਧਿਆਨ, स्वामी ਸੁਆਮੀ, रक्षा ਰਖਿਆ), its Sanskrit letters (पुरुष ਪੁਰਖ, कृष्ण ਕ੍ਰਿਸਨ).
   Endings, nasals and letters that only sound alike (ਣ ਨ, ਵ ਬ, ਯ ਜ) are weighed by the follower's own measure and by Search's. */
const M = "ािीुूेैोौ", I = "आइईउऊएऐओऔ", C = "क-ह", alone = m => I[M.indexOf(m)];      // a vowel's sign, and the same vowel standing alone
const WHOLE = { "यह": "ਇਹੁ", "ये": "ਏਹ", "वह": "ਓਹੁ", "वो": "ਓਹੁ", "ॐ": "ਓਅੰ", "ओम": "ਓਅੰ", "याद": "ਯਾਦ", "यार": "ਯਾਰ", "या": "ਯਾ" };
const COUNT = { 1: "ਇਕ", 2: "ਦੁਇ", 3: "ਤੀਨਿ", 4: "ਚਾਰਿ", 5: "ਪੰਚ", 6: "ਛਿਅ", 7: "ਸਤ", 8: "ਅਠ", 9: "ਨਉ", 10: "ਦਸ", 100: "ਸਉ", 1000: "ਹਜਾਰ", 100000: "ਲਖ" };
const R = (re, to) => [new RegExp(re.replace(/C/g, `[${C}]`).replace(/M/g, `[${M}]`), "g"), to];
const RULES = [
  R("[ड]़|[ढ]़", "ड़"), R("([^ड]|^)़", "$1"), R("ः", ""), R("ँ", "ं"), R("ॉ", "ा"), R("ॅ", "ै"), R("ऑ", "आ"), R("ऍ", "ऐ"), R("ळ", "ल"), R("श", "स"),
  R("क्षा", "खिआ"), R("क्ष", "ख"), R("ज्ञ", "ग्य"), R("ऋ", "रि"), R("ृ", "्रि"), R("ष्(?=[^य])", "स्"), R("ष", "ख"),
  R("[ङञणन]्(?=[कखगघचछजझटठडढतथदध])|म्(?=[पफबभ])", "ं"), R("(C)्\\1", "$1"), R("क्(?=ख)|ग्(?=घ)|च्(?=छ)|ज्(?=झ)|ट्(?=ठ)|ड्(?=ढ)|त्(?=थ)|द्(?=ध)|प्(?=फ)|ब्(?=भ)", ""),
  R("^य", "ज"), R("्या", "िआ"), R("्य([ेैोौूीुि])", (_, m) => "ि" + alone(m)), R("्य", "ि"), R("्वा", "ुआ"),
  R("([िी])य(M)", (_, v, m) => v + alone(m)), R("([ाुूेैोौआ]|C)य([ेीै])", (_, v, m) => v + alone(m)), R("([ाुूेैोौआ]|C)य([ाोौूु])", (_, v, m) => v + "इ" + alone(m)), R("([ािीुूेैोौआ])य", "$1इ"), R("(C)य", "$1ै"), R("([ाआ])व$", "$1उ"),
];
const word = w => { const n = w.replace(/[०-९]/g, d => d.charCodeAt(0) - 0x966).replace(/,/g, ""); if (COUNT[n]) return COUNT[n]; if (WHOLE[w]) return WHOLE[w]; for (const [re, to] of RULES) w = w.replace(re, to); return w.replace(/ड़/g, "ੜ").replace(/[ँ-९]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x100)); };
/* the words as heard, without their stops: one here for one there */
export const heardWords = t => String(t || "").normalize("NFC").replace(/[।॥.?!'"“”‘’…;:()-]|,(?!\d)/g, " ").split(/\s+/).filter(Boolean);
export const gurmukhi = t => heardWords(t).map(word).join(" ");
