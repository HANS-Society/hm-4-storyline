// The document rules of a Hivemind tracks build (docs/HIVEMIND.md H121, H124, H176, H182, H186, H178): the documents
// each phase writes, in order with the posted one last, and the rules of the documents doc-rules.mjs does not know. The
// research and the specification of a spec build keep the rules of doc-rules.mjs as they are. It imports doc-rules.mjs
// and nothing else, so the public tests (tests/public/), the held-back tests (hidden/ holds both files) and the
// workflow's check (track-check.mjs) all apply the same rules. It reads text and runs nothing. A problem names its rule,
// its line and our own words, never the document's text: nothing a document says is ever printed back (a workflow reads
// a line that starts with "::" as a command).
//
// A spec build's repository keeps release 1's copy of this file and of track-check.mjs (spec-build/r1/), byte for byte;
// its documents' rules are the same here.

import { DOCUMENTS, FAMILIES, MAX_BYTES, MAX_LINE, SECTION_MIN_WORDS, checkDocument, problemLine } from './doc-rules.mjs';

export { problemLine };

/** H124: the posted document's first "## " section, and the most words it holds (at least 1). */
export const TLDR = 'TL;DR';
export const TLDR_MAX_WORDS = 200;

/** H186: the storyline's scenes file: at most 64 bytes, `{"scenes": N}`, N within the range of the idea's length. */
export const SCENES_FILE = 'storyline/scenes.json';
export const SCENES_FILE_MAX_BYTES = 64;
export const SCENES_RANGE = Object.freeze({
  '30s': Object.freeze([1, 4]), '60s': Object.freeze([2, 6]), '3m': Object.freeze([3, 10]), '10m': Object.freeze([5, 16]),
});
/** H187: each length of a video, in words. */
export const LENGTH_WORDS = Object.freeze({
  '30s': '1 to 30 seconds', '60s': '30 to 60 seconds', '3m': '1 to 3 minutes', '10m': '3 to 10 minutes',
});
const two = (n) => String(n).padStart(2, '0');
/** H121: scene NN's document, NN from 01. */
export const scenePath = (n) => `scenes/scene-${two(n)}/SCENE.md`;

/**
 * The documents only a tracks build writes (H121, H124, H176): each its path, its length bounds, whether it is posted,
 * its required "## " sections in order (for a posted one, after its TL;DR), `scenesIn`: the section that holds its
 * "### Scene NN" sections, and `merger`: the rules of H182 (a public source for every claim, no email address or phone
 * number).
 */
export const TRACK_DOCUMENTS = Object.freeze({
  summary: Object.freeze({ kind: 'summary', path: 'summary/SUMMARY.md', minWords: 300, maxChars: 20_000, posted: true }),
  storyline: Object.freeze({ kind: 'storyline', path: 'storyline/STORYLINE.md', minWords: 300, maxChars: 60_000, posted: true,
    sections: Object.freeze(['Audience and aim', 'The story', 'Scenes', 'Look and sound']), scenesIn: 'Scenes' }),
  scene: Object.freeze({ kind: 'scene', path: 'scenes/scene-NN/SCENE.md', minWords: 150, maxChars: 29_999, posted: false,
    sections: Object.freeze(['What happens', 'Shots', 'Sound and text']) }),
  overview: Object.freeze({ kind: 'overview', path: 'summary/SUMMARY.md', minWords: 300, maxChars: 40_000, posted: true,
    sections: Object.freeze(['Running time', 'Scene by scene', 'Against the storyline', 'What it needs']), scenesIn: 'Scene by scene' }),
  'diligence-research': Object.freeze({ kind: 'diligence-research', path: 'research/RESEARCH.md', minWords: 800, maxChars: 60_000, posted: false,
    sections: Object.freeze(['The project', 'Product and traction', 'Team and backing', 'Funding and token', 'Security record',
      'Public contact routes', 'Open questions', 'Sources']), merger: true }),
  benefits: Object.freeze({ kind: 'benefits', path: 'benefits/BENEFITS.md', minWords: 500, maxChars: 40_000, posted: false,
    sections: Object.freeze(['For members', 'For HANS', 'For the project', 'What must hold', 'Sources']), merger: true }),
  risks: Object.freeze({ kind: 'risks', path: 'risks/RISKS.md', minWords: 500, maxChars: 40_000, posted: false,
    sections: Object.freeze(['Project risks', 'Security risks', 'Legal and reputation', 'For members', 'What would lower them', 'Sources']),
    merger: true }),
  report: Object.freeze({ kind: 'report', path: 'report/REPORT.md', minWords: 300, maxChars: 60_000, posted: true,
    sections: Object.freeze(['The project', 'Benefits', 'Risks', 'Recommendation', 'Sources']), merger: true }),
});

/** Each phase's documents in order, the posted one last (H121); `scene` stands for each of the scenes. */
export const PHASE_DOCUMENTS = Object.freeze({
  spec: Object.freeze(['research', 'spec', 'summary']),
  storyline: Object.freeze(['storyline']),
  scenes: Object.freeze(['scene', 'overview']),
  diligence: Object.freeze(['diligence-research', 'benefits', 'risks', 'report']),
});

/** The rules of the tracks' own documents by family: each public test checks one; `strict` holds the held-back ones. */
export const TRACK_FAMILIES = Object.freeze({
  tldr: Object.freeze(['title', 'tldr']),
  sections: Object.freeze(['sections']),
  length: Object.freeze(['length']),
  plain: FAMILIES.plain,
  secret: FAMILIES.secret,
  strict: Object.freeze(['section-words', 'placeholder', 'sources-cited', 'sources-numbered', 'source-words']),
  heading: Object.freeze(['title', 'sections']),
  scenes: Object.freeze(['scenes']),
  sources: FAMILIES.sources,
  contact: Object.freeze(['contact']),
});

/** The families each kind's public test checks, in order. */
export const PUBLIC_FAMILIES = Object.freeze({
  summary: Object.freeze(['tldr', 'sections', 'length', 'plain', 'secret']),
  storyline: Object.freeze(['tldr', 'sections', 'scenes', 'length', 'plain', 'secret']),
  scene: Object.freeze(['heading', 'length', 'plain', 'secret']),
  overview: Object.freeze(['tldr', 'sections', 'scenes', 'length', 'plain', 'secret']),
  'diligence-research': Object.freeze(['heading', 'length', 'plain', 'sources', 'contact', 'secret']),
  benefits: Object.freeze(['heading', 'length', 'plain', 'sources', 'contact', 'secret']),
  risks: Object.freeze(['heading', 'length', 'plain', 'sources', 'contact', 'secret']),
  report: Object.freeze(['tldr', 'sections', 'length', 'plain', 'sources', 'contact', 'secret']),
});

/** A document by its kind: one of doc-rules.mjs's or one of ours, or null. */
export function documentOf(kind) {
  if (typeof kind !== 'string') return null;
  if (Object.hasOwn(TRACK_DOCUMENTS, kind)) return TRACK_DOCUMENTS[kind];
  if (Object.hasOwn(DOCUMENTS, kind)) return DOCUMENTS[kind];
  return null;
}

const isScenes = (n) => Number.isInteger(n) && n >= 1 && n <= 16;

/**
 * The documents of `phase`, in order: [{ n, kind, path, posted }] (n from 1); `scenes`: the number of scenes of a
 * `scenes` phase (1 to 16), each scene's entry with its number as `scene`. Throws for a phase not known here.
 */
export function phaseDocuments(phase, scenes = null) {
  if (typeof phase !== 'string' || !Object.hasOwn(PHASE_DOCUMENTS, phase)) {
    throw new TypeError(`unknown phase: ${String(phase).slice(0, 20)}`);
  }
  if (phase === 'scenes') {
    if (!isScenes(scenes)) throw new TypeError('scenes: a whole number from 1 to 16');
    return [
      ...Array.from({ length: scenes }, (_, i) => ({ n: i + 1, kind: 'scene', path: scenePath(i + 1), posted: false, scene: i + 1 })),
      { n: scenes + 1, kind: 'overview', path: TRACK_DOCUMENTS.overview.path, posted: true },
    ];
  }
  return PHASE_DOCUMENTS[phase].map((kind, i) => ({ n: i + 1, kind, path: documentOf(kind).path, posted: documentOf(kind).posted === true }));
}

/** What the repository's check reads for `phase`: its documents' paths, and for `storyline` its scenes file too. */
export function checkedPaths(phase, scenes = null) {
  return [...phaseDocuments(phase, scenes).map((d) => d.path), ...(phase === 'storyline' ? [SCENES_FILE] : [])];
}

// --- Markdown, read line by line, as doc-rules.mjs reads it: fenced code blocks, then the headings outside them. ---
const OPEN = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const CLOSE = /^ {0,3}(`{3,}|~{3,})[ \t]*$/;
const HEADING = /^ {0,3}(#{1,6})(?=[ \t]|$)/;
const WORD = /[\p{L}\p{N}][\p{L}\p{N}'_-]*/gu;
/** H124's word, for the TL;DR alone: a run of characters that are not white space. */
const TLDR_WORD = /\S+/g;
const words = (s) => (s.match(WORD) ?? []).length;

function headingText(line, hashes) {
  let rest = line.slice(line.indexOf('#') + hashes).trim();
  let k = rest.length;
  while (k > 0 && rest[k - 1] === '#') k -= 1;
  if (k === 0) return '';
  if (k < rest.length && (rest[k - 1] === ' ' || rest[k - 1] === '\t')) rest = rest.slice(0, k).trim();
  return rest;
}

function read(text) {
  const lines = text.split('\n').map((l) => (l.endsWith('\r') ? l.slice(0, -1) : l));
  const code = lines.map(() => false);
  let open = null;
  lines.forEach((line, i) => {
    if (open) {
      code[i] = true;
      const m = CLOSE.exec(line);
      if (m && m[1][0] === open.char && m[1].length >= open.length) open = null;
      return;
    }
    const m = OPEN.exec(line);
    if (m && !(m[1][0] === '`' && m[2].includes('`'))) {
      open = { char: m[1][0], length: m[1].length };
      code[i] = true;
    }
  });
  const headings = [];
  lines.forEach((line, i) => {
    if (code[i] || line.length > MAX_LINE) return;
    const m = HEADING.exec(line);
    if (m) headings.push({ level: m[1].length, name: headingText(line, m[1].length), line: i + 1 });
  });
  return { lines, code, headings };
}

/**
 * H124's rule for a posted document, on a document already read: its first line is `# <title>` (and no other "# "
 * line); after nothing but blank lines its first "## " section is "## TL;DR", plain text with no heading and no code
 * block in it, of 1 to TLDR_MAX_WORDS words. -> { problems, tldr } (tldr: the TL;DR's heading, or null).
 */
function tldrRule({ lines, code, headings }) {
  const problems = [];
  const top = headings.filter((h) => h.level === 1);
  const titled = lines[0]?.startsWith('# ') && top[0]?.line === 1 && top[0].name !== '';
  if (!titled) problems.push({ rule: 'title', line: 1, message: 'the first line must be the title, "# <title>"' });
  for (const h of top.slice(titled ? 1 : 0)) {
    if (h.line !== 1) problems.push({ rule: 'title', line: h.line, message: 'only the first line is a "# " title; sections are "## "' });
  }
  const tldr = headings.find((h) => h.level === 2) ?? null;
  if (!tldr || tldr.name !== TLDR) {
    problems.push({ rule: 'tldr', line: tldr?.line ?? null, message: `the first "## " section must be "## ${TLDR}"` });
    return { problems, tldr: null };
  }
  if (titled && lines.slice(1, tldr.line - 1).some((l) => l.trim() !== '')) {
    problems.push({ rule: 'tldr', line: tldr.line, message: `nothing but blank lines between the title and "## ${TLDR}"` });
  }
  const next = headings.find((h) => h.line > tldr.line) ?? null;
  const stop = next ? next.line - 1 : lines.length;
  if (next && next.level > 2) problems.push({ rule: 'tldr', line: next.line, message: `no heading inside the ${TLDR}; it ends at the next "## " section` });
  const body = lines.slice(tldr.line, stop);
  const fenced = body.findIndex((l, i) => code[tldr.line + i]);
  if (fenced !== -1) problems.push({ rule: 'tldr', line: tldr.line + fenced + 1, message: `no code block in the ${TLDR}` });
  const n = body.reduce((a, l) => a + (l.match(TLDR_WORD) ?? []).length, 0);
  if (n < 1 || n > TLDR_MAX_WORDS) problems.push({ rule: 'tldr', line: tldr.line, message: `the ${TLDR} has ${n} words; 1 to ${TLDR_MAX_WORDS}` });
  return { problems, tldr };
}

/** H124's TL;DR rule alone, on a document's text: { ok, problems } (rules `title` and `tldr`). */
export function checkTldr(text) {
  if (typeof text !== 'string') throw new TypeError('the document must be text');
  const { problems } = tldrRule(read(text));
  return { ok: problems.length === 0, problems };
}

/** A document that is not posted starts with its title, as doc-rules.mjs has it: one line "# <title>", one only. */
function titleRule({ lines, headings }) {
  const problems = [];
  const first = lines.findIndex((l) => l.trim() !== '');
  const top = headings.filter((h) => h.level === 1);
  if (first === -1 || !top.length || top[0].line !== first + 1 || !top[0].name) {
    problems.push({ rule: 'title', line: first === -1 ? null : first + 1, message: 'the document must start with its title, one line "# <title>"' });
  }
  for (const h of top.slice(1)) problems.push({ rule: 'title', line: h.line, message: 'only the first line is a "# " title; sections are "## "' });
  return problems;
}

/** The required "## " sections, each once and in order among `level2` (others may sit between), Sources last. */
function sectionsRule(level2, required) {
  const problems = [];
  let after = -1, afterName = null;
  for (const name of required) {
    const at = level2.filter((h) => h.name === name);
    if (!at.length) { problems.push({ rule: 'sections', line: null, message: `missing the section "## ${name}"` }); continue; }
    if (at.length > 1) problems.push({ rule: 'sections', line: at[1].line, message: `"## ${name}" appears ${at.length} times; once only` });
    const position = level2.indexOf(at[0]);
    if (position < after) problems.push({ rule: 'sections', line: at[0].line, message: `"## ${name}" must come after "## ${afterName}"` });
    else { after = position; afterName = name; }
  }
  const sources = required.includes('Sources') ? level2.findIndex((h) => h.name === 'Sources') : -1;
  if (sources !== -1 && sources !== level2.length - 1) {
    problems.push({ rule: 'sections', line: level2[sources + 1].line, message: '"## Sources" must be the last "## " section' });
  }
  return problems;
}

/** The words of a "## " section, to the next heading of level 2 or above. */
function sectionWords({ lines, headings }, h) {
  const stop = headings.find((x) => x.line > h.line && x.level <= 2)?.line ?? lines.length + 1;
  return words(lines.slice(h.line, stop - 1).join('\n'));
}

// H186: a scene's section in the storyline and the overview, "### Scene NN" (NN two digits, then the end, or ": name").
const SCENE_HEADING = /^Scene ([0-9]{2})(?![0-9])/;
const SCENE_LIKE = /^scene\s*[0-9]/i;

/**
 * The "### Scene NN" sections of `doc` (storyline, overview): each under its `scenesIn` section, numbered from 01 in
 * order, each once; `expected`: the number of scenes they must be (undefined: at least one; null: none is known).
 */
function sceneSections({ lines, headings }, doc, expected) {
  const problems = [];
  const home = headings.find((h) => h.level === 2 && h.name === doc.scenesIn) ?? null;
  const end = home ? (headings.find((h) => h.line > home.line && h.level <= 2)?.line ?? lines.length + 1) : null;
  const found = [];
  for (const h of headings.filter((x) => x.level === 3)) {
    const m = SCENE_HEADING.exec(h.name);
    if (!m) {
      if (SCENE_LIKE.test(h.name)) problems.push({ rule: 'scenes', line: h.line, message: 'a scene\'s section is "### Scene NN", its number in two digits' });
      continue;
    }
    if (!home || h.line < home.line || h.line >= end) problems.push({ rule: 'scenes', line: h.line, message: `each "### Scene NN" section sits under "## ${doc.scenesIn}"` });
    found.push({ n: Number(m[1]), line: h.line });
  }
  const wrong = found.findIndex((f, i) => f.n !== i + 1);
  if (wrong !== -1) problems.push({ rule: 'scenes', line: found[wrong].line, message: 'the "### Scene NN" sections are numbered from "### Scene 01", in order, each once' });
  if (expected === null) {
    problems.push({ rule: 'scenes', line: null, message: `no number of scenes to count the "### Scene NN" sections against: ${SCENES_FILE} is missing or does not hold one` });
  } else if (expected !== undefined && found.length !== expected) {
    problems.push({ rule: 'scenes', line: null, message: `${found.length} "### Scene NN" sections; the scenes are ${expected}` });
  } else if (expected === undefined && !found.length) {
    problems.push({ rule: 'scenes', line: null, message: 'no "### Scene NN" section' });
  }
  return problems;
}

// --- H182: what a merger document may not hold. Our words only in a problem; the line's text is never repeated. ------
// >>> H182's contact shapes: the same lines, byte for byte, in scripts/factory/spec-build/track-rules.mjs (the
// repository's check) and api/hivemind/_lib/contact.js (the posting's, which reads no file under scripts/), held equal by
// tests/hivemind-tracks-join.test.mjs (e). Text only, line by line (a line over CONTACT_WINDOW characters in windows that
// overlap by half), then each paragraph's lines once more joined, as the page shows them.
const CONTACT_WINDOW = 10_000;
/** The most code points one character becomes in the shapes' reading: one that NFKC makes longer is read as a space. */
export const NFKC_MAX = 3;
const nfkcOf = (c) => {
  const n = c.normalize('NFKC');
  return n.length <= NFKC_MAX || [...n].length <= NFKC_MAX ? n : ' ';
};
/**
 * A line as the shapes read it: no format character; each character in NFKC on its own, at most NFKC_MAX code points
 * (so the reading is at most NFKC_MAX times as long as the line); no combining mark; each dash "-", each space or line
 * break " ", a middle dot ".", a slash "/".
 */
export function contactText(line) {
  const s = String(line);
  if (!/[^\x00-\x7f]/.test(s)) return s.replace(/[\t\r]/g, ' ');
  const seen = new Map();
  return s.replace(/\p{Cf}/gu, '')
    .replace(/[^\x00-\x7f]/gu, (c) => { let n = seen.get(c); if (n === undefined) seen.set(c, (n = nfkcOf(c))); return n; })
    .replace(/\p{M}/gu, '').replace(/[\p{Pd}−]/gu, '-').replace(/[\p{Z}\t\r\u0085]/gu, ' ')
    .replace(/[·•‧∙⋅。・･]/gu, '.').replace(/[⁄∕]/gu, '/');
}
// An email address: a name, "@" (spaces or brackets around it allowed) or "at" in brackets, then a domain whose dots may
// be ".", " ." (a space before it), "." or "dot" in brackets, or " dot "; after a known mail host, ". " too.
const LOCAL = '[\\p{L}\\p{N}._%+-]+';
const LABEL = '[\\p{L}\\p{N}-]+';
const DOT = '(?:\\.| +\\. *| *[\\[({<] *(?:\\.|dot) *[\\])}>] *| +dot +)';
const AT = '(?: *(?:[\\[({<] *)?@ *(?:[\\])}>] *)?| *[\\[({<] *at *[\\])}>] *)';
const EMAIL = new RegExp(`(?<![\\p{L}\\p{N}._%+-])${LOCAL}${AT}${LABEL}(?:${DOT}${LABEL})*${DOT}\\p{L}{2,}`, 'iu');
// "name at host dot com" written out: only with a "dot" written out and a known ending, or a known mail host's domain,
// so prose ("we looked at the dot plot", "the code is at docs[.]site[.]org") is not one.
const AT_WORD = new RegExp(`(?<![\\p{L}\\p{N}._%+-])${LOCAL} +at +(${LABEL}(?:${DOT}${LABEL})+)`, 'giu');
const DOT_SPLIT = new RegExp(`(${DOT})`, 'iu');
const TLDS = new Set(['com', 'org', 'net', 'io', 'co', 'xyz', 'info', 'biz', 'me', 'dev', 'app', 'ai', 'gg', 'sh', 'tech', 'email', 'edu', 'gov',
  'uk', 'us', 'de', 'fr', 'eu', 'ch', 'nl', 'es', 'ca', 'au', 'jp', 'cn', 'ru', 'br', 'se', 'pl', 'at']);
const MAIL_HOSTS = new Set(['gmail', 'googlemail', 'yahoo', 'ymail', 'hotmail', 'outlook', 'icloud', 'aol', 'proton', 'protonmail', 'gmx', 'yandex',
  'zoho', 'tutanota', 'fastmail', 'qq']);
const HOST_EMAIL = new RegExp(`(?<![\\p{L}\\p{N}._%+-])${LOCAL}${AT}(?:${[...MAIL_HOSTS].join('|')})(?: *\\. *|${DOT})\\p{L}{2,}`, 'iu');
const NOT_HOSTS = new Set(['a', 'an', 'the', 'this', 'that', 'it', 'its', 'our', 'their', 'his', 'her', 'my', 'your', 'one', 'each', 'every', 'any', 'some']);
function atWordShaped(s) {
  AT_WORD.lastIndex = 0;
  for (let m = AT_WORD.exec(s); m; m = AT_WORD.exec(s)) {
    const parts = m[1].split(DOT_SPLIT);
    const host = parts[0].toLowerCase();
    let spelled = false;
    for (let k = 2; !NOT_HOSTS.has(host) && k < parts.length; k += 2) {
      spelled ||= /dot/i.test(parts[k - 1]);
      const end = parts[k].toLowerCase();
      if ((spelled && TLDS.has(end)) || (MAIL_HOSTS.has(host) && /^\p{L}{2,}$/u.test(end))) return true;
    }
    AT_WORD.lastIndex = m.index + 1;
  }
  return false;
}
const emailShapedText = (s) => /@|at/i.test(s) && (EMAIL.test(s) || HOST_EMAIL.test(s) || atWordShaped(s));
// A phone link, refused whole and never read as an ordinary link: a scheme that dials or texts (tel:, sms:, callto: ...)
// or a link's phone=, mobile= ... with 7 or more digits; a chat by its number (wa.me/<n>, t.me/+<n>, signal.me/#p/+<n>,
// viber.click/<n>, their dots written as an email's may be); "/+" or "=+" and 7 digits.
const PHONE_LINK = new RegExp('(?<![\\p{L}\\p{N}_.+-])(?:tel|telprompt|sms|smsto|mms|mmsto|callto|facetime|facetime-audio|whatsapp|viber|sgnl|skype):(\\S{0,40})'
  + '|[?&;#](?:phone|tel|mobile|msisdn|cell|number)=(\\S{0,40})'
  + `|(?<![\\p{L}\\p{N}_.-])(?:wa${DOT}me\\/(?:c\\/)?|(?:t|telegram)${DOT}me\\/\\+|signal${DOT}me\\/#p\\/|viber${DOT}click\\/)\\+?\\p{Nd}{7}`
  + '|[/=](?:\\+|%2b)\\p{Nd}{7}', 'giu');
function phoneLink(s) {
  for (const m of s.matchAll(PHONE_LINK)) {
    const rest = m[1] ?? m[2];
    if (rest === undefined || (rest.match(/\p{Nd}/gu) ?? []).length >= 7) return true;
  }
  return false;
}
/** A word that makes a bare run of digits a phone number, anywhere on the same line ("calls" and "cell" are report words). */
const PHONE_WORD = /(?<![\p{L}\p{N}_])(?:tel|telephones?|phones?|call|callto|mobiles?|cellphones?|whatsapp|sms|fax)(?![\p{L}\p{N}_])/iu;
// Words that make the digits after them a phone number only that close: a verb of reaching someone, the digits starting
// within PHONE_NEAR characters after it ("reach the founder directly at 5551234567"); a noun that labels a phone, the
// digits within PHONE_LABEL ("number: ", "text ", "cell is "), so "a number of users, 1000000000" is not one.
const PHONE_VERB = /(?<![\p{L}\p{N}_])(?:contact(?:s|ed|ing)?|reach(?:es|ed|ing)?|ring(?:s|ing)?|dial(?:s|led|ing)?)(?![\p{L}\p{N}_])/giu;
const PHONE_NOUN = /(?<![\p{L}\p{N}_])(?:number|text|cell)(?![\p{L}\p{N}_])/giu;
const PHONE_NEAR = 40;
const PHONE_LABEL = 4;
/** (at) -> whether digits starting at `at` in `t` follow a PHONE_VERB or a PHONE_NOUN that closely. */
function nearOf(t) {
  const ends = [...[...t.matchAll(PHONE_VERB)].map((m) => [m.index + m[0].length, PHONE_NEAR]),
    ...[...t.matchAll(PHONE_NOUN)].map((m) => [m.index + m[0].length, PHONE_LABEL])];
  return (at) => ends.some(([end, most]) => end <= at && at - end <= most);
}
// What is not a phone number, each read as "#" before the digits are counted: an address with a scheme, or a host and a
// path (x.com/name/status/1789012345678901234, docs[.]site[.]org/page), to the next space; 0x hex (an address, a hash);
// a UUID; a DOI (10.1145/3290605.3300857); an ISBN after the word, its check digit right; a date (2026-12-01,
// 12/01/2026, 01.12.2026); years and spans of years (2019-2026); a number grouped in thousands with commas (12,500,000;
// 1,250,000.50), and with no phone word on the line, one grouped with spaces or dots, the same one throughout
// (12 500 000; 12.500.000,50), but for three groups of three right after a PHONE_VERB or a PHONE_NOUN (612 345 678).
const URL_TOKEN = /(?<![\p{L}\p{N}+.-])\p{L}[\p{L}\p{N}+.-]*:\/\/\S*|(?<![\p{L}\p{N}._\[\]-])(?:[\p{L}\p{N}-]+(?:\.|\[\.\]))+\p{L}{2,}\/\S*/gu;
const HEX = /(?<![\p{L}\p{N}_])0x[0-9a-f]+/giu;
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/giu;
const DOI = /(?<![\p{L}\p{N}_./])10\.\p{Nd}{4,9}\/\S+/gu;
const ISBN = /(?<![\p{L}\p{N}_])isbn(?:-?1[03])?:? *(97[89](?:[ -]?[0-9]){10}|[0-9](?:[ -]?[0-9]){8}[ -]?[0-9x])(?![\p{L}\p{N}_]|[ -][0-9])/giu;
function isbnOk(n) {
  const d = n.replace(/[ -]/g, '').toUpperCase();
  if (d.length === 13) return [...d].reduce((a, c, i) => a + Number(c) * (i % 2 ? 3 : 1), 0) % 10 === 0;
  return [...d].reduce((a, c, i) => a + (c === 'X' ? 10 : Number(c)) * (10 - i), 0) % 11 === 0;
}
const DATE = /(?<!\p{Nd})(?:(?:19|20)\d\d([-/.])(?:0?[1-9]|1[0-2])\1(?:0?[1-9]|[12]\d|3[01])|(?:0?[1-9]|[12]\d|3[01])([-/.])(?:0?[1-9]|[12]\d|3[01])\2(?:19|20)\d\d)(?!\p{Nd})/gu;
const YEARS = /(?<!\p{Nd})(?:19|20)\d\d(?: *[-/] *(?:19|20)\d\d)+(?!\p{Nd})/gu;
const THOUSANDS = /(?<!\p{Nd}|\p{Nd}[.,])\d{1,3}(?:,\d{3})+(?:\.\d+)?(?!\p{Nd}|[.,]\p{Nd})/gu;
const GROUPED = /(?<!\p{Nd}|\p{Nd}[ .,/-]|\+ *|\) *)\p{Nd}{1,3}([ .])\p{Nd}{3}(?:\1\p{Nd}{3})*(?:(?!\1)[.,]\p{Nd}+)?(?!\p{Nd}|[ .,/-]\p{Nd})/gu;
// Groups of digits joined by spaces, dots, dashes, slashes or brackets (1 to 3 of them) or one comma, maybe after a "+".
const CHAIN = /(?<![\p{L}\p{N}_])(?:\+ *)?(?:\( *)?\p{Nd}+(?:(?:[ ./()-]{1,3}|,)\p{Nd}+)*/gu;
/** How many numbers in a chain hold a decimal point (a lone "." between two digits). */
function decimalsOf(run) {
  let count = 0, open = false;
  for (const m of run.matchAll(/\P{Nd}+/gu)) {
    if (m.index === 0) continue;
    if (m[0] === '.') count += open ? 0 : 1;
    open = m[0] === '.';
  }
  return count;
}
const SEVEN_DIGITS = /(?:\p{Nd}\P{Nd}*){7}/u;
/** A letter O between digits, read as a zero (555-1O2-4567). */
const O_ZERO = /(?<=\p{Nd}[Oo]*)[Oo](?=[Oo]*\p{Nd})/gu;
const NINE = /^\p{Nd}{3}([ .])\p{Nd}{3}\1\p{Nd}{3}$/u;
function phoneShapedText(line, word = PHONE_WORD.test(line)) {
  const s = line.replace(O_ZERO, '0');
  if (!SEVEN_DIGITS.test(s)) return false;
  if (phoneLink(s)) return true;
  let t = s.replace(URL_TOKEN, '#').replace(HEX, '#').replace(UUID, '#').replace(DOI, '#').replace(ISBN, (m, n) => (isbnOk(n) ? '#' : m))
    .replace(DATE, '#').replace(YEARS, '#').replace(THOUSANDS, '#');
  if (!word) {
    const near = nearOf(t);
    t = t.replace(GROUPED, (m, sep, at) => (NINE.test(m) && near(at) ? m : '#'));
  }
  const near = nearOf(t);
  for (const m of t.matchAll(CHAIN)) {
    const run = m[0];
    const digits = run.match(/\p{Nd}/gu).length, groups = run.match(/\p{Nd}+/gu).length;
    if (run.startsWith('+')) {
      if (digits >= 8) return true;
    } else if (groups > 1) {
      // not one decimal number, not two or more (a range or a list of prices, yields, versions), not a range of two long
      // runs joined by one dash (blocks 19876543-19876999)
      if (digits >= 8 && !/^\(?\p{Nd}+\.\p{Nd}+$/u.test(run) && decimalsOf(run) < 2 && !/^\(?\p{Nd}{6,} *- *\p{Nd}{6,}$/u.test(run)) return true;
    } else if ((word || near(m.index)) && digits >= 10 && digits <= 15 && !/^[\p{L}_]/u.test(t.slice(m.index + run.length))) return true;
  }
  return false;
}
/** What one line holds, read in windows: { email, phone } (a phone word anywhere on the line counts in each window). */
function shapesOf(line) {
  if (line.length <= CONTACT_WINDOW) {
    const s = contactText(line);
    return { email: emailShapedText(s), phone: phoneShapedText(s) };
  }
  const windows = [];
  for (let at = 0; at === 0 || at + CONTACT_WINDOW / 2 < line.length; at += CONTACT_WINDOW / 2) windows.push(contactText(line.slice(at, at + CONTACT_WINDOW)));
  const word = windows.some((s) => PHONE_WORD.test(s));
  return { email: windows.some(emailShapedText), phone: windows.some((s) => phoneShapedText(s, word)) };
}
/**
 * H182: a phone number: a phone link; 8 or more digits in groups joined by spaces, dots, dashes, slashes, brackets or
 * commas (not one decimal number, not two or more, not two runs of 6 or more digits joined by one dash); "+" and 8 or
 * more digits; 10 to 15 digits in a row on a line with a phone word, or right after a PHONE_VERB or a PHONE_NOUN; never
 * what is read as "#" above. A letter O between digits reads as a zero.
 */
export const phoneShaped = (line) => shapesOf(String(line)).phone;
/** H182: an email address, also with spaces or brackets around "@" and the dots, and with "at" and "dot" written out. */
export const emailShaped = (line) => shapesOf(String(line)).email;
// A paragraph, as the page joins its lines: outside code fences, a run of lines that are not blank, each line's quote
// marks and its spaces at either end left out; a heading, a list item or a fence starts another.
const FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const FENCE_CLOSE = /^ {0,3}(`{3,}|~{3,})[ \t]*$/;
const QUOTE = /^ {0,3}(?:> ?)+/;
const HEADING_LINE = /^ {0,3}#{1,6}(?:[ \t]|$)/;
const ITEM_LINE = /^[ \t]*(?:[-*+]|[0-9]{1,9}[.)])(?:[ \t]|$)/;
/**
 * H182: the lines of `text` (1-based) that hold an email address or a phone number: [{ line, email, phone }]. Each line is
 * read alone, then each paragraph with its lines joined: a shape a line break splits, which no line of the paragraph
 * holds alone, is named on the first line of the first two lines that hold it joined (else on the paragraph's first).
 */
export function contactShapes(text) {
  const lines = String(text).split('\n').map((l) => (l.endsWith('\r') ? l.slice(0, -1) : l));
  const found = lines.map(shapesOf);
  let fence = null, block = [];
  const flush = () => {
    if (block.length > 1) {
      const joined = (from, to) => block.slice(from, to).map((i) => lines[i].replace(QUOTE, '').trim()).join(' ');
      const all = shapesOf(joined(0, block.length));
      for (const kind of ['email', 'phone']) {
        if (!all[kind] || block.some((i) => found[i][kind])) continue;
        let at = block[0];
        for (let k = 0; k + 1 < block.length; k += 1) if (shapesOf(joined(k, k + 2))[kind]) { at = block[k]; break; }
        found[at][kind] = true;
      }
    }
    block = [];
  };
  lines.forEach((line, i) => {
    if (fence) {
      const m = FENCE_CLOSE.exec(line);
      if (m && m[1][0] === fence[0] && m[1].length >= fence.length) fence = null;
      return;
    }
    const m = FENCE_OPEN.exec(line);
    if (m && !(m[1][0] === '`' && m[2].includes('`'))) { flush(); fence = m[1]; return; }
    if (/^[ \t]*$/.test(line)) { flush(); return; }
    const bare = line.replace(QUOTE, '');
    if (HEADING_LINE.test(bare) || ITEM_LINE.test(bare)) flush();
    block.push(i);
    if (HEADING_LINE.test(bare)) flush();
  });
  flush();
  return found.flatMap((f, i) => (f.email || f.phone ? [{ line: i + 1, email: f.email, phone: f.phone }] : []));
}
// <<< H182's contact shapes.

function contactRule(text) {
  const problems = [];
  for (const { line, email, phone } of contactShapes(text)) {
    if (email) {
      problems.push({ rule: 'contact', line, message: 'something shaped like an email address: contacts are public, professional routes only (the project\'s site, its X account, a public team page)' });
    }
    if (phone) {
      problems.push({ rule: 'contact', line, message: 'something shaped like a phone number (a phone link, or 8 or more digits joined by spaces, dots, dashes, slashes, brackets or commas or after a +, or 10 to 15 digits in a row on a line with a word such as phone or call): write a number with commas in groups of three, as 12,345,678, and a date as 2026-12-01; write a range as X to Y' });
    }
  }
  return problems;
}

// --- H182: every factual claim names a public source, paragraph by paragraph, in a merger document's claim sections. --
// The sections whose paragraphs and list items state facts. Left out: the TL;DR and every section not named here
// (Sources; the sections that ask, weigh or recommend: Public contact routes, Open questions, What must hold, What would
// lower them, Recommendation; any other "## " section a document adds).
const NOT_CLAIMS = Object.freeze({
  'diligence-research': ['Public contact routes', 'Open questions'], benefits: ['What must hold'], risks: ['What would lower them'], report: ['Recommendation'],
});
/** H182: each merger document's claim sections, in order: each of their paragraphs and list items names a listed source. */
export const CLAIM_SECTIONS = Object.freeze(Object.fromEntries(Object.entries(NOT_CLAIMS)
  .map(([kind, out]) => [kind, Object.freeze(TRACK_DOCUMENTS[kind].sections.filter((s) => s !== 'Sources' && !out.includes(s)))])));
const SOURCE_MARKER = /\[S([1-9][0-9]{0,2})\]/g;
const SOURCE_ENTRY = /^ {0,3}(?:[-*+]|[0-9]{1,9}[.)])[ \t]+\[S([1-9][0-9]{0,2})\]/;
const LIST_ITEM = /^[ \t]*(?:[-*+]|[0-9]{1,9}[.)])[ \t]+\S/;

/**
 * In each claim section, every paragraph and list item with a word in it names at least one source listed under
 * "## Sources" (doc-rules.mjs's markers and entries), but a paragraph that leads straight into a list (only blank lines
 * between), which only introduces it. Fenced code blocks and "### " headings are not paragraphs. With no source listed
 * this says nothing: doc-rules.mjs's own sources rule says so once.
 */
function claimRule({ lines, code, headings }, kind) {
  const level2 = headings.filter((h) => h.level === 2);
  const sources = level2.find((h) => h.name === 'Sources');
  const listed = new Set();
  if (sources) {
    const end = headings.find((h) => h.line > sources.line && h.level <= 2)?.line ?? lines.length + 1;
    for (let i = sources.line; i < end - 1; i += 1) {
      const m = code[i] || lines[i].length > MAX_LINE ? null : SOURCE_ENTRY.exec(lines[i]);
      if (m) listed.add(Number(m[1]));
    }
  }
  if (!listed.size) return [];
  const problems = [];
  for (const h of level2.filter((x) => CLAIM_SECTIONS[kind].includes(x.name))) {
    const end = headings.find((x) => x.line > h.line && x.level <= 2)?.line ?? lines.length + 1;
    const heads = new Set(headings.filter((x) => x.line > h.line && x.line < end).map((x) => x.line - 1));
    const skip = (i) => code[i] || heads.has(i) || lines[i].trim() === '';
    const onlyBlank = (a, b) => { for (let j = a + 1; j < b; j += 1) if (code[j] || heads.has(j) || lines[j].trim() !== '') return false; return true; };
    // paragraphs and list items (a list item runs to the next blank line, heading, code block or list item)
    const blocks = [];
    let open = null;
    for (let i = h.line; i < end - 1; i += 1) {
      if (skip(i)) { open = null; continue; }
      if (LIST_ITEM.test(lines[i])) {
        const before = blocks.at(-1);
        if (before && !before.list && onlyBlank(before.last, i)) before.intro = true;
        blocks.push(open = { start: i, last: i, list: true, intro: false, text: [lines[i]] });
      } else if (open) {
        open.last = i;
        open.text.push(lines[i]);
      } else {
        blocks.push(open = { start: i, last: i, list: false, intro: false, text: [lines[i]] });
      }
    }
    for (const b of blocks) {
      const text = b.text.join('\n');
      if (b.intro || !words(text) || [...text.matchAll(SOURCE_MARKER)].some((m) => listed.has(Number(m[1])))) continue;
      problems.push({ rule: 'sources', line: b.start + 1, message: `a ${b.list ? 'list item' : 'paragraph'} of "## ${h.name}" names no source listed under "## Sources": `
        + 'each paragraph and list item of this section names at least one, such as [S1]' });
    }
  }
  return problems;
}

/**
 * H186: storyline/scenes.json, as bytes (or text, read as its UTF-8 bytes), for a video of `length`: at most 64 bytes;
 * UTF-8 JSON; an object with the one key `scenes`, a whole number within the length's range. The posting reads it the
 * same way (api/hivemind/_lib/tracks.js scenesCountOf). -> { ok, scenes (the number, or null), problems }
 */
export function checkScenesFile(input, length) {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  if (!(bytes instanceof Uint8Array)) throw new TypeError('the scenes file must be bytes or text');
  if (typeof length !== 'string' || !Object.hasOwn(SCENES_RANGE, length)) throw new TypeError(`unknown length: ${String(length).slice(0, 10)}`);
  const no = (message) => ({ ok: false, scenes: null, problems: [{ rule: 'scenes', line: null, message: `${SCENES_FILE}: ${message}` }] });
  if (bytes.length > SCENES_FILE_MAX_BYTES) return no(`${bytes.length} bytes; at most ${SCENES_FILE_MAX_BYTES}`);
  let value;
  try { value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); } catch { return no('not JSON in UTF-8'); }
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length !== 1 || !Object.hasOwn(value, 'scenes')) {
    return no('one JSON object with one key, "scenes"');
  }
  const [min, max] = SCENES_RANGE[length];
  if (!Number.isInteger(value.scenes) || value.scenes < min || value.scenes > max) {
    return no(`"scenes" is a whole number from ${min} to ${max} for a video of ${LENGTH_WORDS[length]}`);
  }
  return { ok: true, scenes: value.scenes, problems: [] };
}

// doc-rules.mjs's line rules (plain Markdown, hidden characters, secrets, a line's length, and, held back, placeholder
// text) are the same for every document; so are its sources rules, which a merger document follows (H182). Its title,
// sections and whole-document bounds are the research's, so they are left out of its answer here and this module checks
// those of its own documents itself.
const LINE_RULES = new Set([...FAMILIES.plain, ...FAMILIES.secret]);
const SOURCE_RULES = new Set(FAMILIES.sources);
const STRICT_SOURCE_RULES = new Set(['sources-cited', 'sources-numbered', 'source-words']);
function lineProblems(found, strict) {
  return found.filter((p) => LINE_RULES.has(p.rule) || (p.rule === 'length' && p.line !== null) || (strict && p.rule === 'placeholder'));
}

/**
 * Check one document of a tracks build. `kind`: one of doc-rules.mjs's (its rules, unchanged) or of TRACK_DOCUMENTS.
 * `strict`: the held-back rules too. `scenes`: for the storyline and the overview, the number of scenes their
 * "### Scene NN" sections must be (null: none is known; left out: at least one). `scene`: a scene's own number, which
 * its title names.
 *   -> { ok, problems: [{ rule, line (1-based, or null for the whole), message }] }
 */
export function checkTrackDocument(kind, text, { strict = false, scenes, scene } = {}) {
  const doc = documentOf(kind);
  if (!doc) throw new TypeError(`unknown document kind: ${String(kind).slice(0, 20)}`);
  if (typeof text !== 'string') throw new TypeError('the document must be text');
  if (!Object.hasOwn(TRACK_DOCUMENTS, kind)) return checkDocument(kind, text, { strict });
  const problems = [];
  const seen = new Set();
  const say = (p) => {
    const key = `${p.rule}:${p.line}:${p.message}`;
    if (!seen.has(key)) { seen.add(key); problems.push(p); }
  };

  // Length first: a document far too large is not read further.
  const bytes = new TextEncoder().encode(text).length;
  if (bytes > MAX_BYTES) say({ rule: 'length', line: null, message: `${bytes} bytes; at most ${MAX_BYTES} (the gate's file limit)` });
  if (bytes > 4 * MAX_BYTES) return { ok: false, problems };
  const chars = [...text].length;
  if (chars > doc.maxChars) say({ rule: 'length', line: null, message: `${chars} characters; at most ${doc.maxChars}` });
  const count = words(text);
  if (count < doc.minWords) say({ rule: 'length', line: null, message: `${count} words; at least ${doc.minWords}` });

  const parsed = read(text);
  const { headings } = parsed;
  const level2 = headings.filter((h) => h.level === 2);
  // The sections a held-back rule counts the words of.
  let counted = [];
  if (doc.posted) {
    const { problems: tl, tldr } = tldrRule(parsed);
    tl.forEach(say);
    // The detail: "## " sections after the TL;DR, at least one; the document's own required ones among them.
    const detail = tldr ? level2.filter((h) => h.line > tldr.line) : [];
    if (tldr && !detail.length) say({ rule: 'sections', line: null, message: `the detail follows the ${TLDR} in "## " sections; there is none` });
    if (tldr && detail.length && doc.sections) sectionsRule(detail, doc.sections).forEach(say);
    counted = detail.filter((h) => h.name !== 'Sources' || !doc.merger);
  } else {
    titleRule(parsed).forEach(say);
    sectionsRule(level2, doc.sections).forEach(say);
    counted = level2.filter((h) => h.name !== 'Sources' && doc.sections.includes(h.name));
  }
  if (doc.scenesIn) sceneSections(parsed, doc, scenes).forEach(say);
  if (kind === 'scene') {
    const title = headings.find((h) => h.level === 1);
    const m = title ? SCENE_HEADING.exec(title.name) : null;
    if (title && (!m || (isScenes(scene) && Number(m[1]) !== scene))) {
      say({ rule: 'title', line: title.line, message: `the title names the scene: "# Scene ${isScenes(scene) ? two(scene) : 'NN'}", or "# Scene ${isScenes(scene) ? two(scene) : 'NN'}: <name>"` });
    }
  }

  const found = checkDocument('research', text, { strict }).problems;
  lineProblems(found, strict).forEach(say);
  if (doc.merger) {
    found.filter((p) => SOURCE_RULES.has(p.rule) || (strict && STRICT_SOURCE_RULES.has(p.rule))).forEach(say);
    claimRule(parsed, kind).forEach(say);
    contactRule(text).forEach(say);
  }

  if (strict) {
    for (const h of counted) {
      const n = sectionWords(parsed, h);
      if (n < SECTION_MIN_WORDS) {
        say({ rule: 'section-words', line: h.line, message: doc.sections?.includes(h.name)
          ? `"## ${h.name}" has ${n} words; at least ${SECTION_MIN_WORDS}`
          : `a "## " section of the detail has ${n} words; at least ${SECTION_MIN_WORDS}` });
      }
    }
  }
  const order = (p) => (p.line ?? 0);
  problems.sort((a, b) => order(a) - order(b));
  return { ok: problems.length === 0, problems };
}
