export type SectionGroup =
  | "before"
  | "preparation"
  | "word"
  | "anaphora"
  | "communion"
  | "aside";

export type Section = {
  id: string;
  group: SectionGroup;
  /** Shown as the main label. */
  am: string;
  en: string;
  /** A few words a listener can recognize. Not the prayer. */
  cue?: string;
  /** False for mahlet, sermon, pauses: the model should not search the book here. */
  inBook: boolean;
  /** Walked by the Next button. Asides are only chosen from the full list. */
  inSequence: boolean;
  note?: string;
};

export const GROUP_LABEL: Record<SectionGroup, { am: string; en: string }> = {
  before: { am: "ከቅዳሴ በፊት", en: "Before the Qidase" },
  preparation: { am: "ዝግጅት", en: "Preparation" },
  word: { am: "ንባብ", en: "Readings" },
  anaphora: { am: "ቅዳሴ ዘሐዋርያት", en: "Anaphora of the Apostles" },
  communion: { am: "ቁርባን", en: "Communion and dismissal" },
  aside: { am: "ሌላ", en: "Outside the order" },
};

/**
 * Working map for labeling a live Sunday. Not a text of the liturgy.
 *
 * Order follows the common Ethiopian Qidase: preparation, liturgy of the
 * word, Anaphora of the Apostles, communion, dismissal. The shape matches
 * the sections in Brightman's Ethiopic liturgy (enarxis, censing, lections,
 * creed, lavatory, kiss of peace, thanksgiving, intercession, invocation,
 * Lord's Prayer, inclination, fraction, communion, dismissal) and the
 * parish division into preparation, readings, and anaphora.
 *
 * After ቅዱስ the names follow the Apostles. On another anaphora, still mark
 * ቅዱስ, አቡነ, ቁርባን, and ስንብት, and jump when a name does not match what is heard.
 * Correct this list with a deacon after the first labeled service.
 */
export const SECTIONS: Section[] = [
  {
    id: "mahlet",
    group: "before",
    am: "ማኅሌት",
    en: "Hymns before the Qidase",
    inBook: false,
    inSequence: true,
    note: "Choir. Not a page in the Qidase book.",
  },
  {
    id: "preparation",
    group: "preparation",
    am: "ዝግጅት",
    en: "Preparation of the gifts",
    inBook: true,
    inSequence: true,
    note: "Often still inside the sanctuary, and quiet.",
  },
  {
    id: "thanksgiving",
    group: "word",
    am: "ጸሎተ ምስጋና",
    en: "Prayer of thanksgiving",
    cue: "ሰላም ለኵልክሙ",
    inBook: true,
    inSequence: true,
  },
  {
    id: "litany",
    group: "word",
    am: "ጸልዩ",
    en: "Deacon's litany",
    cue: "እግዚኦ ተሠሃለነ",
    inBook: true,
    inSequence: true,
  },
  {
    id: "censing",
    group: "word",
    am: "እጣን",
    en: "Censing",
    inBook: true,
    inSequence: true,
  },
  {
    id: "paul",
    group: "word",
    am: "መልእክተ ጳውሎስ",
    en: "Epistle of Paul",
    inBook: true,
    inSequence: true,
    note: "The reading for the day changes. The section does not.",
  },
  {
    id: "catholic",
    group: "word",
    am: "መልእክተ ሐዋርያት",
    en: "Catholic epistle",
    inBook: true,
    inSequence: true,
  },
  {
    id: "acts",
    group: "word",
    am: "ግብረ ሐዋርያት",
    en: "Acts of the Apostles",
    inBook: true,
    inSequence: true,
  },
  {
    id: "gospel-procession",
    group: "word",
    am: "የወንጌል ሰልፍ",
    en: "Gospel procession",
    inBook: true,
    inSequence: true,
  },
  {
    id: "gospel",
    group: "word",
    am: "ወንጌል",
    en: "Gospel",
    cue: "ወንጌል ቅዱስ",
    inBook: true,
    inSequence: true,
  },
  {
    id: "sermon",
    group: "word",
    am: "ስብከት",
    en: "Sermon or explanation",
    inBook: false,
    inSequence: true,
    note: "Spoken Amharic. The book pointer should wait.",
  },
  {
    id: "creed",
    group: "word",
    am: "ሃይማኖት",
    en: "Creed",
    cue: "ነአምን",
    inBook: true,
    inSequence: true,
  },
  {
    id: "faithful",
    group: "word",
    am: "ጸሎተ ምእመናን",
    en: "Prayers of the faithful",
    inBook: true,
    inSequence: true,
  },
  {
    id: "lavabo",
    group: "word",
    am: "የእጅ መታጠብ",
    en: "Washing of hands",
    inBook: true,
    inSequence: true,
    note: "Easy to miss from the nave. Jump ahead if you never hear it.",
  },
  {
    id: "peace",
    group: "word",
    am: "ሰላምታ",
    en: "Kiss of peace",
    inBook: true,
    inSequence: true,
  },
  {
    id: "dialogue",
    group: "anaphora",
    am: "የቅዳሴ መግቢያ",
    en: "Opening of the anaphora",
    inBook: true,
    inSequence: true,
  },
  {
    id: "preface",
    group: "anaphora",
    am: "ምስጋና",
    en: "Thanksgiving",
    inBook: true,
    inSequence: true,
  },
  {
    id: "intercession",
    group: "anaphora",
    am: "ምልጃ",
    en: "Intercession before the Sanctus",
    inBook: true,
    inSequence: true,
  },
  {
    id: "sanctus",
    group: "anaphora",
    am: "ቅዱስ",
    en: "Holy, holy, holy",
    cue: "ቅዱስ ቅዱስ ቅዱስ",
    inBook: true,
    inSequence: true,
  },
  {
    id: "institution",
    group: "anaphora",
    am: "የቁርባን ማቋቋም",
    en: "Institution",
    inBook: true,
    inSequence: true,
    note: "Apostles wording. Jump if this Sunday uses another anaphora.",
  },
  {
    id: "anamnesis",
    group: "anaphora",
    am: "ዝክረ ሞት",
    en: "Remembrance",
    inBook: true,
    inSequence: true,
  },
  {
    id: "epiclesis",
    group: "anaphora",
    am: "ርዕደተ መንፈስ ቅዱስ",
    en: "Invocation of the Holy Spirit",
    cue: "ኀበነ ንህበር",
    inBook: true,
    inSequence: true,
  },
  {
    id: "diptychs",
    group: "anaphora",
    am: "ምዕናን",
    en: "Commemorations",
    inBook: true,
    inSequence: true,
  },
  {
    id: "our-father",
    group: "communion",
    am: "አቡነ ዘበሰማያት",
    en: "Lord's Prayer",
    cue: "አቡነ ዘበሰማያት",
    inBook: true,
    inSequence: true,
  },
  {
    id: "inclination",
    group: "communion",
    am: "ስግደት",
    en: "Inclination",
    cue: "አድነኑ አርእስቲክሙ",
    inBook: true,
    inSequence: true,
  },
  {
    id: "fraction",
    group: "communion",
    am: "ስብራት",
    en: "Fraction",
    inBook: true,
    inSequence: true,
  },
  {
    id: "communion",
    group: "communion",
    am: "ቁርባን",
    en: "Communion",
    inBook: true,
    inSequence: true,
  },
  {
    id: "thanks-after",
    group: "communion",
    am: "ምስጋና ከቁርባን በኋላ",
    en: "Thanksgiving after communion",
    inBook: true,
    inSequence: true,
  },
  {
    id: "dismissal",
    group: "communion",
    am: "ስንብት",
    en: "Dismissal and blessing",
    cue: "እትዉ በሰላም",
    inBook: true,
    inSequence: true,
  },
  {
    id: "pause",
    group: "aside",
    am: "ዝምታ",
    en: "Pause or announcement",
    inBook: false,
    inSequence: false,
  },
  {
    id: "unsure",
    group: "aside",
    am: "አላወቅኩም",
    en: "Not sure",
    inBook: false,
    inSequence: false,
    note: "Honest gap. Better than a wrong part.",
  },
];

export const ANAPHORAS = [
  { id: "apostles", am: "ቅዳሴ ዘሐዋርያት", en: "Apostles" },
  { id: "our-lord", am: "ቅዳሴ እግዚእ", en: "Our Lord" },
  { id: "mary", am: "ቅዳሴ ማርያም", en: "St Mary" },
  { id: "john-evangelist", am: "ቅዳሴ ዘዮሐንስ ወልደ ነጓድጓድ", en: "John the Evangelist" },
  { id: "three-hundred", am: "ቅዳሴ ዘሠለስቱ ምዕት", en: "The 318" },
  { id: "athanasius", am: "ቅዳሴ ዘአትናቴዎስ", en: "Athanasius" },
  { id: "basil", am: "ቅዳሴ ባስልዮስ", en: "Basil" },
  { id: "gregory", am: "ቅዳሴ ጎርጎርዮስ", en: "Gregory" },
  { id: "epiphanius", am: "ቅዳሴ ዘኤጲፋንዮስ", en: "Epiphanius" },
  { id: "chrysostom", am: "ቅዳሴ ዘዮሐንስ አፈ ወርቅ", en: "John Chrysostom" },
  { id: "cyril", am: "ቅዳሴ ዘቄርሎስ", en: "Cyril" },
  { id: "james-serug", am: "ቅዳሴ ዘያዕቆብ ዘሥሩግ", en: "James of Serug" },
  { id: "dioscorus", am: "ቅዳሴ ዘዲዮስቆሮስ", en: "Dioscorus" },
  { id: "gregory-ii", am: "ቅዳሴ ዘጎርጎርዮስ ካልዕ", en: "Gregory (the other)" },
  { id: "unknown", am: "አላውቅም", en: "Not sure yet" },
] as const;

export type AnaphoraId = (typeof ANAPHORAS)[number]["id"];

export type ZemaMode = "geez" | "ezl" | "araray" | "unknown";

export type Occasion = "ordinary" | "fast" | "feast" | "other";

export const MODES: { id: ZemaMode; am: string; en: string }[] = [
  { id: "geez", am: "ግዕዝ", en: "Ordinary" },
  { id: "ezl", am: "ዕዝል", en: "Fast" },
  { id: "araray", am: "አራራይ", en: "Feast" },
  { id: "unknown", am: "አላውቅም", en: "Not sure" },
];

export const OCCASIONS: { id: Occasion; en: string }[] = [
  { id: "ordinary", en: "Ordinary Sunday" },
  { id: "fast", en: "Fast" },
  { id: "feast", en: "Feast" },
  { id: "other", en: "Other" },
];

const byId = new Map(SECTIONS.map((section) => [section.id, section]));

export function sectionById(id: string): Section | undefined {
  return byId.get(id);
}

export function sequence(): Section[] {
  return SECTIONS.filter((section) => section.inSequence);
}

export function nextInSequence(currentId: string | null): Section | null {
  const ordered = sequence();
  if (!currentId) return ordered[0] ?? null;
  const index = ordered.findIndex((section) => section.id === currentId);
  if (index < 0) return ordered[0] ?? null;
  return ordered[index + 1] ?? null;
}
