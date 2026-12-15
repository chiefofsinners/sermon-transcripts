import type { SermonMeta } from "./types";

export interface ParsedReference {
  book: string;
  chapter: number;
  /** Null: the whole chapter. */
  verseStart: number | null;
  /** Null with a verseStart: to the end of the chapter. */
  verseEnd: number | null;
}

export interface BibleIndex {
  books: Map<string, Map<number, Set<number>>>;
  sermonRefs: Map<string, ParsedReference[]>;
}

export const BIBLE_BOOKS: { name: string; displayName?: string; testament: "OT" | "NT" }[] = [
  { name: "Genesis", testament: "OT" },
  { name: "Exodus", testament: "OT" },
  { name: "Leviticus", testament: "OT" },
  { name: "Numbers", testament: "OT" },
  { name: "Deuteronomy", testament: "OT" },
  { name: "Joshua", testament: "OT" },
  { name: "Judges", testament: "OT" },
  { name: "Ruth", testament: "OT" },
  { name: "1 Samuel", testament: "OT" },
  { name: "2 Samuel", testament: "OT" },
  { name: "1 Kings", testament: "OT" },
  { name: "2 Kings", testament: "OT" },
  { name: "1 Chronicles", testament: "OT" },
  { name: "2 Chronicles", testament: "OT" },
  { name: "Ezra", testament: "OT" },
  { name: "Nehemiah", testament: "OT" },
  { name: "Esther", testament: "OT" },
  { name: "Job", testament: "OT" },
  { name: "Psalm", displayName: "Psalms", testament: "OT" },
  { name: "Proverbs", testament: "OT" },
  { name: "Ecclesiastes", testament: "OT" },
  { name: "Song of Solomon", testament: "OT" },
  { name: "Isaiah", testament: "OT" },
  { name: "Jeremiah", testament: "OT" },
  { name: "Lamentations", testament: "OT" },
  { name: "Ezekiel", testament: "OT" },
  { name: "Daniel", testament: "OT" },
  { name: "Hosea", testament: "OT" },
  { name: "Joel", testament: "OT" },
  { name: "Amos", testament: "OT" },
  { name: "Obadiah", testament: "OT" },
  { name: "Jonah", testament: "OT" },
  { name: "Micah", testament: "OT" },
  { name: "Nahum", testament: "OT" },
  { name: "Habakkuk", testament: "OT" },
  { name: "Zephaniah", testament: "OT" },
  { name: "Haggai", testament: "OT" },
  { name: "Zechariah", testament: "OT" },
  { name: "Malachi", testament: "OT" },
  { name: "Matthew", testament: "NT" },
  { name: "Mark", testament: "NT" },
  { name: "Luke", testament: "NT" },
  { name: "John", testament: "NT" },
  { name: "Acts", testament: "NT" },
  { name: "Romans", testament: "NT" },
  { name: "1 Corinthians", testament: "NT" },
  { name: "2 Corinthians", testament: "NT" },
  { name: "Galatians", testament: "NT" },
  { name: "Ephesians", testament: "NT" },
  { name: "Philippians", testament: "NT" },
  { name: "Colossians", testament: "NT" },
  { name: "1 Thessalonians", testament: "NT" },
  { name: "2 Thessalonians", testament: "NT" },
  { name: "1 Timothy", testament: "NT" },
  { name: "2 Timothy", testament: "NT" },
  { name: "Titus", testament: "NT" },
  { name: "Philemon", testament: "NT" },
  { name: "Hebrews", testament: "NT" },
  { name: "James", testament: "NT" },
  { name: "1 Peter", testament: "NT" },
  { name: "2 Peter", testament: "NT" },
  { name: "1 John", testament: "NT" },
  { name: "2 John", testament: "NT" },
  { name: "3 John", testament: "NT" },
  { name: "Jude", testament: "NT" },
  { name: "Revelation", testament: "NT" },
];

const TYPO_MAP: Record<string, string> = {
  "1 Corinthinas": "1 Corinthians",
  "Matthews": "Matthew",
};

// Regex: book name (may start with digit), chapter, optional chapter range OR optional :verse with optional verse/chapter range
const REF_PATTERN =
  /^(\d?\s?[A-Za-z]+(?: [A-Za-z]+)*?)\s+(\d+)(?:[-\u2013](\d+)|(?::(\d+)(?:[-\u2013](\d+)(?::(\d+))?)?))?$/;

const KNOWN_BOOKS = new Set(BIBLE_BOOKS.map((b) => b.name));

const CHAPTER_COUNTS: Record<string, number> = {
  Genesis: 50, Exodus: 40, Leviticus: 27, Numbers: 36, Deuteronomy: 34,
  Joshua: 24, Judges: 21, Ruth: 4, "1 Samuel": 31, "2 Samuel": 24,
  "1 Kings": 22, "2 Kings": 25, "1 Chronicles": 29, "2 Chronicles": 36,
  Ezra: 10, Nehemiah: 13, Esther: 10, Job: 42, Psalm: 150,
  Proverbs: 31, Ecclesiastes: 12, "Song of Solomon": 8, Isaiah: 66,
  Jeremiah: 52, Lamentations: 5, Ezekiel: 48, Daniel: 12, Hosea: 14,
  Joel: 3, Amos: 9, Obadiah: 1, Jonah: 4, Micah: 7, Nahum: 3,
  Habakkuk: 3, Zephaniah: 3, Haggai: 2, Zechariah: 14, Malachi: 4,
  Matthew: 28, Mark: 16, Luke: 24, John: 21, Acts: 28, Romans: 16,
  "1 Corinthians": 16, "2 Corinthians": 13, Galatians: 6, Ephesians: 6,
  Philippians: 4, Colossians: 4, "1 Thessalonians": 5, "2 Thessalonians": 3,
  "1 Timothy": 6, "2 Timothy": 4, Titus: 3, Philemon: 1, Hebrews: 13,
  James: 5, "1 Peter": 5, "2 Peter": 3, "1 John": 5, "2 John": 1,
  "3 John": 1, Jude: 1, Revelation: 22,
};

export function validateBibleText(input: string): { valid: boolean; errors: string[] } {
  if (!input.trim()) return { valid: true, errors: [] };

  const errors: string[] = [];
  const parts = input.split(";");

  for (const raw of parts) {
    let text = raw.trim();
    if (!text) continue;

    // Apply typo fixes (same logic as parseSingleReference)
    for (const [typo, fix] of Object.entries(TYPO_MAP)) {
      if (text.startsWith(typo)) {
        text = fix + text.slice(typo.length);
      }
    }

    text = text.replace(/\u2013/g, "-");

    // Allow whole-book references (just a book name, no chapter)
    if (KNOWN_BOOKS.has(text)) continue;

    const m = REF_PATTERN.exec(text);
    if (!m) {
      errors.push(`Invalid reference: "${raw.trim()}"`);
      continue;
    }

    const book = m[1].trim();
    if (!KNOWN_BOOKS.has(book)) {
      errors.push(`Unknown book: "${book}"`);
      continue;
    }

    const chapter = parseInt(m[2], 10);
    const maxChapter = CHAPTER_COUNTS[book];
    if (maxChapter && chapter > maxChapter) {
      errors.push(`${book} only has ${maxChapter} chapter${maxChapter > 1 ? "s" : ""}`);
    }

    // Validate end chapter in chapter range (e.g. "Ezra 1-3")
    const endChapterStr = m[3];
    if (endChapterStr) {
      const endChapter = parseInt(endChapterStr, 10);
      if (maxChapter && endChapter > maxChapter) {
        errors.push(`${book} only has ${maxChapter} chapter${maxChapter > 1 ? "s" : ""}`);
      }
      if (endChapter <= chapter) {
        errors.push(`End chapter must be greater than start chapter in "${raw.trim()}"`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

/** Short forms that aren't simply the start of the book's name. */
const ABBREVIATIONS: Record<string, string> = {
  gn: "Genesis", ex: "Exodus", lv: "Leviticus", nm: "Numbers", nb: "Numbers", dt: "Deuteronomy",
  jsh: "Joshua", jdg: "Judges", jdgs: "Judges", judg: "Judges", rt: "Ruth",
  "1 sm": "1 Samuel", "2 sm": "2 Samuel", "1 kgs": "1 Kings", "2 kgs": "2 Kings",
  jb: "Job", ps: "Psalm", pss: "Psalm", psalms: "Psalm", prv: "Proverbs", qoheleth: "Ecclesiastes",
  "song of songs": "Song of Solomon", "songs of solomon": "Song of Solomon", canticles: "Song of Solomon", ss: "Song of Solomon",
  is: "Isaiah", jr: "Jeremiah", ezk: "Ezekiel", dn: "Daniel", jl: "Joel", ob: "Obadiah", mic: "Micah",
  hb: "Habakkuk", hg: "Haggai", zec: "Zechariah", ml: "Malachi",
  mt: "Matthew", matthews: "Matthew", mk: "Mark", mrk: "Mark", lk: "Luke", jn: "John", jhn: "John",
  ac: "Acts", rm: "Romans", "1 corinthinas": "1 Corinthians", phil: "Philippians", php: "Philippians",
  phlm: "Philemon", phm: "Philemon", "1 thes": "1 Thessalonians", "2 thes": "2 Thessalonians",
  "1 tm": "1 Timothy", "2 tm": "2 Timothy", jas: "James", jms: "James",
  "1 pt": "1 Peter", "2 pt": "2 Peter", "1 jn": "1 John", "2 jn": "2 John", "3 jn": "3 John",
  "1 jhn": "1 John", "2 jhn": "2 John", "3 jhn": "3 John",
  rv: "Revelation", revelations: "Revelation",
};

const ORDINALS: Record<string, string> = {
  i: "1", ii: "2", iii: "3", first: "1", second: "2", third: "3", "1st": "1", "2nd": "2", "3rd": "3",
};

/**
 * The book a name stands for: "John", "jn", "1cor", "II Samuel", "First Peter",
 * or any start of a name that fits only one book ("eph", "rev").
 * `localNames` maps our names to the page language's ("John" -> "约翰福音").
 */
function findBook(name: string, localNames?: Record<string, string>): string | null {
  const text = name
    .toLowerCase()
    .replace(/\./g, " ")
    .replace(/^([123])(?=[a-z])/, "$1 ")
    .replace(/^(i{1,3}|first|second|third|1st|2nd|3rd)\s+/, (_, n: string) => `${ORDINALS[n]} `)
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return null;

  const exact = BIBLE_BOOKS.find((b) => b.name.toLowerCase() === text);
  if (exact) return exact.name;
  if (Object.hasOwn(ABBREVIATIONS, text)) return ABBREVIATIONS[text];

  if (localNames) {
    const local = BIBLE_BOOKS.find((b) => localNames[b.name]?.toLowerCase() === text);
    if (local) return local.name;
  }

  if (text.replace(/^\d /, "").length < 3) return null;
  const starts = BIBLE_BOOKS.filter((b) => b.name.toLowerCase().startsWith(text));
  return starts.length === 1 ? starts[0].name : null;
}

// Book, chapter, optional verse, optional end: "-30" or "-20:5"
const REFERENCE = /^(.*?[^\d\s:-])\s*(\d+)(?:\s*:\s*(\d+)[a-c]?|\s+(\d+)[a-c]?)?(?:\s*-\s*(\d+)(?:\s*:\s*(\d+))?[a-c]?)?$/;

/**
 * Parse one reference into a piece per chapter, or [] if it isn't one.
 * A piece with no verseStart is the whole chapter; with a verseStart and no
 * verseEnd it runs to the end of the chapter.
 */
function parseReference(raw: string, localNames?: Record<string, string>): ParsedReference[] {
  const text = raw
    .normalize("NFKC") // full-width digits and colons
    .toLowerCase()
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/第(?=\s*\d)/g, "")
    .replace(/(\d)\s*[章篇]\s*(?=\d)/g, "$1:")
    .replace(/(\d)\s*[章篇节節]$/, "$1")
    .replace(/\b(?:chapters?|ch)\b\.?\s*(?=\d)/g, " ")
    .replace(/(\d)[\s,]*\b(?:verses?|vs|vv|v)\.?\s*(?=\d)/g, "$1:")
    .replace(/(\d)[\s,]*(?:verses?|vs|vv|v)\.?\s*(?=\d)/g, "$1:")
    .replace(/(\d)\s+(?:to|through|until)\s+(?=\d)/g, "$1-")
    .replace(/(\d)\.(?=\d)/g, "$1:")
    .replace(/\s+/g, " ")
    .trim();

  const m = REFERENCE.exec(text);
  if (!m) return [];
  const book = findBook(m[1], localNames);
  if (!book) return [];

  const num = (s: string | undefined) => (s === undefined ? null : parseInt(s, 10));
  const lastChapter = CHAPTER_COUNTS[book];
  let chapter = num(m[2])!;
  let verse = num(m[3] ?? m[4]);
  let endChapter: number | null;
  let endVerse: number | null;

  if (m[6] !== undefined) {
    // "6:33-7:25", "18-19:16"
    endChapter = num(m[5]);
    endVerse = num(m[6]);
  } else if (verse !== null) {
    // "19:16", "19:16-30"
    endChapter = chapter;
    endVerse = num(m[5]) ?? verse;
  } else {
    // "19", "1-3"
    endChapter = num(m[5]) ?? chapter;
    endVerse = null;
    if (lastChapter === 1 && endChapter > 1) {
      // Books of one chapter are cited by verse: "Jude 24-25"
      [verse, endVerse] = [chapter, endChapter];
      chapter = endChapter = 1;
    }
  }

  if (chapter < 1 || endChapter! > lastChapter || endChapter! < chapter) return [];
  // A range that runs backwards ("2:16-9") is a slip: keep the verse it starts at
  if (endChapter === chapter && verse !== null && endVerse !== null && endVerse < verse) endVerse = verse;

  const pieces: ParsedReference[] = [];
  for (let ch = chapter; ch <= endChapter!; ch++) {
    const first = ch === chapter ? verse : null;
    const last = ch === endChapter ? endVerse : null;
    pieces.push({ book, chapter: ch, verseStart: first ?? (last === null ? null : 1), verseEnd: last });
  }
  return pieces;
}

export function parseBibleText(bibleText: string | null): ParsedReference[] {
  if (!bibleText) return [];
  return bibleText.split(";").flatMap((part) => {
    // A book on its own ("Philemon") is all of it
    const book = findBook(part);
    if (book) return parseReference(`${book} 1${CHAPTER_COUNTS[book] > 1 ? `-${CHAPTER_COUNTS[book]}` : ""}`);
    return parseReference(part);
  });
}

/** A passage someone searched for, in one book. */
export interface PassageRange {
  book: string;
  pieces: ParsedReference[];
}

/**
 * Read a whole search query as a Bible reference: "John 19:16-30", "jn 19.16",
 * "1 cor 13", "John 19 v16 to 30". Null if it is anything else, including a
 * book name alone ("Mark", "Job"), which is as likely to be an ordinary word.
 */
export function parseReferenceQuery(query: string, localNames?: Record<string, string>): PassageRange | null {
  const pieces = parseReference(query, localNames);
  return pieces.length > 0 ? { book: pieces[0].book, pieces } : null;
}

/** Stands in for the last verse of a chapter; the longest, Psalm 119, has 176. */
const END_OF_CHAPTER = 176;

/**
 * How well a sermon's passage fits the one searched for: 1 for the very same
 * verses, less the more either goes beyond the other, 0 for no verse in common.
 */
export function passageMatch(refs: ParsedReference[], passage: PassageRange): number {
  const span = (r: ParsedReference) => [r.verseStart ?? 1, r.verseEnd ?? END_OF_CHAPTER] as const;
  const size = (pieces: ParsedReference[]) => pieces.reduce((n, r) => n + span(r)[1] - span(r)[0] + 1, 0);

  const sameBook = refs.filter((r) => r.book === passage.book);
  let shared = 0;
  for (const a of sameBook) {
    for (const b of passage.pieces) {
      if (a.chapter !== b.chapter) continue;
      shared += Math.max(0, Math.min(span(a)[1], span(b)[1]) - Math.max(span(a)[0], span(b)[0]) + 1);
    }
  }
  return shared === 0 ? 0 : shared / (size(sameBook) + size(passage.pieces) - shared);
}

export function buildBibleIndex(sermons: SermonMeta[]): BibleIndex {
  const books = new Map<string, Map<number, Set<number>>>();
  const sermonRefs = new Map<string, ParsedReference[]>();

  for (const sermon of sermons) {
    const refs = parseBibleText(sermon.bibleText);
    if (refs.length === 0) continue;
    sermonRefs.set(sermon.id, refs);

    for (const ref of refs) {
      let chapters = books.get(ref.book);
      if (!chapters) {
        chapters = new Map();
        books.set(ref.book, chapters);
      }

      let verses = chapters.get(ref.chapter);
      if (!verses) {
        verses = new Set();
        chapters.set(ref.chapter, verses);
      }

      if (ref.verseStart !== null) {
        const end = ref.verseEnd ?? ref.verseStart;
        for (let v = ref.verseStart; v <= end; v++) {
          verses.add(v);
        }
      }
    }
  }

  return { books, sermonRefs };
}

export function matchesPassageFilter(
  refs: ParsedReference[],
  book: string,
  chapter?: number,
  verse?: number,
): boolean {
  return refs.some((ref) => {
    if (ref.book !== book) return false;
    if (chapter === undefined) return true;
    if (ref.chapter !== chapter) return false;
    if (verse === undefined) return true;

    // Chapter-only reference — matches any verse in that chapter
    if (ref.verseStart === null) return true;

    // No verseEnd: the passage runs on into the next chapter
    return verse >= ref.verseStart && verse <= (ref.verseEnd ?? Infinity);
  });
}

export function parsePassageFilter(
  str: string,
): { book: string; chapter?: number; verse?: number } {
  // Formats: "John", "John 3", "John 3:16"
  const colonIdx = str.indexOf(":");
  if (colonIdx !== -1) {
    const verse = parseInt(str.slice(colonIdx + 1), 10);
    const beforeColon = str.slice(0, colonIdx);
    const spaceIdx = beforeColon.lastIndexOf(" ");
    const book = beforeColon.slice(0, spaceIdx);
    const chapter = parseInt(beforeColon.slice(spaceIdx + 1), 10);
    return { book, chapter, verse };
  }

  // Try to find a trailing number for chapter
  const match = str.match(/^(.+?)\s+(\d+)$/);
  if (match) {
    // But be careful with books like "1 Corinthians" — we need the book to be a known name
    const candidateBook = match[1];
    const candidateChapter = parseInt(match[2], 10);
    // Check if candidateBook is a real book name
    if (BIBLE_BOOKS.some((b) => b.name === candidateBook)) {
      return { book: candidateBook, chapter: candidateChapter };
    }
  }

  return { book: str };
}

export function countMatchingSermons(
  index: BibleIndex,
  book: string,
  chapter?: number,
  verse?: number,
): number {
  let count = 0;
  for (const [, refs] of index.sermonRefs) {
    if (matchesPassageFilter(refs, book, chapter, verse)) {
      count++;
    }
  }
  return count;
}
