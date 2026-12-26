/* Where each raag of Sri Guru Granth Sahib Ji begins, and the Banis after the
   raags: [name, English, Ang]. The names are the ones in the text's own
   headings, and every Ang was checked against them. */
export const RAAGS = [
  ["ਸਿਰੀਰਾਗੁ", "Siree Raag", 14], ["ਮਾਝ", "Maajh", 94], ["ਗਉੜੀ", "Gauree", 151], ["ਆਸਾ", "Aasaa", 347],
  ["ਗੂਜਰੀ", "Goojree", 489], ["ਦੇਵਗੰਧਾਰੀ", "Dev Gandhaaree", 527], ["ਬਿਹਾਗੜਾ", "Bihaagraa", 537], ["ਵਡਹੰਸੁ", "Vadhans", 557],
  ["ਸੋਰਠਿ", "Sorath", 595], ["ਧਨਾਸਰੀ", "Dhanaasree", 660], ["ਜੈਤਸਰੀ", "Jaitsree", 696], ["ਟੋਡੀ", "Todee", 711],
  ["ਬੈਰਾੜੀ", "Bairaaree", 719], ["ਤਿਲੰਗ", "Tilang", 721], ["ਸੂਹੀ", "Soohee", 728], ["ਬਿਲਾਵਲੁ", "Bilaaval", 795],
  ["ਗੋਂਡ", "Gond", 859], ["ਰਾਮਕਲੀ", "Raamkalee", 876], ["ਨਟ ਨਾਰਾਇਨ", "Nat Naaraayan", 975], ["ਮਾਲੀਗਉੜਾ", "Maalee Gauraa", 984],
  ["ਮਾਰੂ", "Maaroo", 989], ["ਤੁਖਾਰੀ", "Tukhaaree", 1107], ["ਕੇਦਾਰਾ", "Kedaaraa", 1118], ["ਭੈਰਉ", "Bhairo", 1125],
  ["ਬਸੰਤੁ", "Basant", 1168], ["ਸਾਰਗ", "Saarag", 1197], ["ਮਲਾਰ", "Malaar", 1254], ["ਕਾਨੜਾ", "Kaanraa", 1294],
  ["ਕਲਿਆਨ", "Kaliaan", 1319], ["ਪ੍ਰਭਾਤੀ", "Prabhaatee", 1327], ["ਜੈਜਾਵੰਤੀ", "Jaijaavantee", 1352],
];
/* the last Angs, after the raags */
const AFTER = [["ਸਲੋਕ ਸਹਸਕ੍ਰਿਤੀ", "Salok Sahaskritee", 1353], ["ਗਾਥਾ", "Gaathaa", 1360], ["ਫੁਨਹੇ", "Funhe", 1361], ["ਚਉਬੋਲੇ", "Chaubole", 1363],
  ["ਸਲੋਕ ਭਗਤ ਕਬੀਰ ਜੀਉ ਕੇ", "Salok Kabeer Jee", 1364], ["ਸਲੋਕ ਸੇਖ ਫਰੀਦ ਕੇ", "Salok Fareed Jee", 1377], ["ਸਵਯੇ", "Savaiye", 1385],
  ["ਸਲੋਕ ਵਾਰਾਂ ਤੇ ਵਧੀਕ", "Salok Vaaraan Te Vadheek", 1410], ["ਸਲੋਕ ਮਹਲਾ ੯", "Salok Mahalaa 9", 1426], ["ਮੁੰਦਾਵਣੀ", "Mundaavanee", 1429]];
const BEFORE = [["ਜਪੁ", "Jap", 1], ["ਸੋ ਦਰੁ", "So Dar", 8], ["ਸੋ ਪੁਰਖੁ", "So Purakh", 10], ["ਸੋਹਿਲਾ", "Sohilaa", 12]];
const ALL = [...BEFORE, ...RAAGS, ...AFTER];
/* what an Ang is part of: the last of these to begin at or before it */
export function partOf(ang) { let r = ALL[0]; for (const x of ALL) { if (x[2] <= ang) r = x; else break; } return r; }
export const isRaag = r => RAAGS.includes(r);
