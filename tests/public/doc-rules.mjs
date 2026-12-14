// The document rules of a Hivemind spec build (docs/HIVEMIND.md H84). One module with no imports, so the public tests
// (tests/public/), the held-back tests (which may import only files inside hidden/) and the workflow's check
// (.github/workflows/documents.yml, through doc-check.mjs) all apply the same rules. It reads text and runs nothing.
// A problem names its rule, its line and our own words, never the document's text: nothing a document says is ever
// printed back (a workflow reads a line that starts with "::" as a command).

/** The gate's file limit (maxFileBytes in .factory/rules.mjs): a larger file fails the gate's hygiene step. */
export const MAX_BYTES = 100_000;
/** The longest line read: a longer one is a problem of its own, and the other rules skip it. */
export const MAX_LINE = 5_000;
/** Held back (strict): the words each required section needs, and the words a source's entry needs after its marker. */
export const SECTION_MIN_WORDS = 40;
export const SOURCE_MIN_WORDS = 4;

/** The two documents, their required "## " sections in order (Sources last) and their length bounds. */
export const DOCUMENTS = Object.freeze({
  research: Object.freeze({
    kind: 'research', path: 'research/RESEARCH.md', minWords: 800, maxChars: 60_000,
    sections: Object.freeze(['What exists', 'Constraints', 'Risks', 'Options', 'Open questions', 'Sources']),
  }),
  spec: Object.freeze({
    kind: 'spec', path: 'spec/SPEC.md', minWords: 1_200, maxChars: 90_000,
    sections: Object.freeze(['Scope', 'Flows', 'Data', 'API', 'Screens and states', 'Security', 'Tests', 'Rollout',
      'Open decisions', 'Sources']),
  }),
});

/** The rules by family: each public test checks one family; `strict` holds the held-back tests' own rules. */
export const FAMILIES = Object.freeze({
  sections: Object.freeze(['title', 'sections']),
  length: Object.freeze(['length']),
  plain: Object.freeze(['html', 'image', 'link', 'fence', 'hidden-character']),
  sources: Object.freeze(['sources']),
  secret: Object.freeze(['secret']),
  strict: Object.freeze(['section-words', 'sources-cited', 'sources-numbered', 'source-words', 'placeholder',
    'research-cited']),
});

// --- Secrets: the patterns of the gate's scanner (.factory/scan.mjs), and the bundle's (machine.js) last one. -------
// Written so that this file does not match itself.
const SECRETS = [
  ['a private key block', /-{5}BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY(?: BLOCK)?-{5}/],
  ['an AWS access key', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ['a GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9_.-]{36,}|github_pat_[A-Za-z0-9_]{40,}\b)/],
  ['a Slack token', /\bxox[abposr]-[A-Za-z0-9-]{10,}/],
  ['a Stripe live key', /\b[rs]k_live_[A-Za-z0-9]{16,}/],
  ['a Google API key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['a model API key', /\bsk-(?:proj-|ant-[a-z0-9]+-)?[A-Za-z0-9_-]{32,}/],
  ['an npm token', /\bnpm_[A-Za-z0-9]{36}\b/],
  ['a JSON web token', /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
  ['a password in an address', /\b[a-z][a-z0-9+.-]*:\/\/[^/\s:@'"`]+:[^/\s@'"`]+@/i],
  ['a private key or seed', /\b(?:priv(?:ate)?[_ -]?key|secret|mnemonic|seed)\b[^\n]{0,24}?\b(?:0x)?[0-9a-fA-F]{64}\b/i],
  ['a setting that holds a secret',
    /\b(?:FACTORY|EARN|HANS|VERCEL|RAILWAY|ALCHEMY|TELEGRAM|X_OAUTH)_[A-Z_]*(?:SECRET|TOKEN|KEY|PASSWORD|URL)\s*[=:]\s*\S{8,}/],
];
const ASSIGNED = /\b(?:api[_-]?key|secret|token|password|passwd|auth)["']?\s*[:=]\s*["']([^"'\s]{16,})["']/gi;
function entropy(s) {
  const n = new Map();
  for (const c of s) n.set(c, (n.get(c) ?? 0) + 1);
  return [...n.values()].reduce((h, k) => h - (k / s.length) * Math.log2(k / s.length), 0);
}

// --- Hidden characters: the classes of the gate's scanner (unicodeRule in .factory/scan.mjs). ----------------------
const FORMAT = /^\p{Cf}$/u;
/** What kind of hidden character the code point `cp` is, in words, or null for an ordinary one. */
export function hiddenKind(cp) {
  if ((cp >= 0x202a && cp <= 0x202e) || (cp >= 0x2066 && cp <= 0x2069) || cp === 0x200e || cp === 0x200f
    || cp === 0x061c) return 'a bidirectional control character';
  if ((cp >= 0x200b && cp <= 0x200d) || (cp >= 0x2060 && cp <= 0x2064) || cp === 0xfeff || cp === 0x180e
    || cp === 0x00ad || cp === 0x034f || cp === 0x115f || cp === 0x1160 || cp === 0x3164 || cp === 0xffa0
    || cp === 0x17b4 || cp === 0x17b5 || cp === 0x2800) return 'an invisible character';
  if ((cp >= 0xe0000 && cp <= 0xe007f) || (cp >= 0xe0100 && cp <= 0xe01ef) || (cp >= 0xfe00 && cp <= 0xfe0d)
    || (cp >= 0xe000 && cp <= 0xf8ff) || cp >= 0xf0000) return 'a tag, variation selector or private-use character';
  if ((cp < 0x20 && cp !== 0x09 && cp !== 0x0a && cp !== 0x0d) || (cp >= 0x7f && cp <= 0x9f) || cp === 0x2028
    || cp === 0x2029) return 'a control character';
  if (cp > 0x7f && FORMAT.test(String.fromCodePoint(cp))) return 'an invisible formatting character';
  return null;
}

// --- Markdown, read line by line. --------------------------------------------------------------------------------
// A fenced code block: three or more backticks or tildes, indented at most three spaces; a backtick fence's info
// may hold no backtick. It closes with the same character, at least as many, and nothing else on the line. Anything
// this reading could take as code where a renderer would not (a fence inside a list item or a quote) is read as text,
// so it is checked; a fence never closed is a problem of its own (a renderer may end it earlier).
const OPEN = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const CLOSE = /^ {0,3}(`{3,}|~{3,})[ \t]*$/;
const HEADING = /^ {0,3}(#{1,6})(?=[ \t]|$)/;
const TAG = /<\/?[A-Za-z][A-Za-z0-9-]*(?=[\s/>]|$)/;
const MARKUP = /<!--|<![A-Za-z[]|<\?/;
const IMAGE = /!\[/;
const INLINE_LINK = /\]\(\s*(<[^>\n]*>|[^\s)]*)/g;
const REFERENCE = /^ {0,3}\[[^\]\n]+\]:[ \t]*(<[^>\n]*>|\S+)/;
const AUTOLINK = /<([A-Za-z][A-Za-z0-9+.-]{1,31}:[^\s<>]*)>/g;
const SCHEME_SLASHES = /\b([A-Za-z][A-Za-z0-9+.-]*):\/\//g;
const BAD_SCHEME = /(?<![\w.+-])(?:javascript|vbscript|data|file):(?=\S)/i;
const MARKER = /\[S([1-9][0-9]{0,2})\]/g;
const ENTRY = /^ {0,3}(?:[-*+]|[0-9]{1,9}[.)])[ \t]+\[S([1-9][0-9]{0,2})\](.*)$/;
const PLACEHOLDER = /\b(?:TODO|TBD|FIXME)\b/;
const LOREM = /lorem ipsum/i;
const WORD = /[\p{L}\p{N}][\p{L}\p{N}'_-]*/gu;

const words = (s) => (s.match(WORD) ?? []).length;
/** A heading's text: after the #s, without the spaces around it and a closing run of #s (no regex, so no slow case). */
function headingText(line, hashes) {
  let rest = line.slice(line.indexOf('#') + hashes).trim();
  let k = rest.length;
  while (k > 0 && rest[k - 1] === '#') k -= 1;
  if (k === 0) return '';
  if (k < rest.length && (rest[k - 1] === ' ' || rest[k - 1] === '\t')) rest = rest.slice(0, k).trim();
  return rest;
}
const goodTarget = (d) => /^https:\/\/[^\s<>"'`]+$/.test(d) || /^#[^\s<>"'`]*$/.test(d);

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
      open = { char: m[1][0], length: m[1].length, line: i + 1 };
      code[i] = true;
    }
  });
  const headings = [];
  lines.forEach((line, i) => {
    if (code[i]) return;
    const m = HEADING.exec(line);
    if (m) headings.push({ level: m[1].length, name: headingText(line, m[1].length), line: i + 1 });
  });
  return { lines, code, headings, unclosed: open ? open.line : null };
}

/**
 * Check one document. `kind`: 'research' or 'spec'. `strict`: the held-back rules too.
 * -> { ok, problems: [{ rule, line (1-based, or null for the whole document), message }] }
 */
export function checkDocument(kind, text, { strict = false } = {}) {
  const doc = DOCUMENTS[kind];
  if (!doc) throw new TypeError(`unknown document kind: ${String(kind).slice(0, 20)}`);
  if (typeof text !== 'string') throw new TypeError('the document must be text');
  const problems = [];
  const seen = new Set();
  const say = (rule, line, message) => {
    const key = `${rule}:${line}:${message}`;
    if (!seen.has(key)) { seen.add(key); problems.push({ rule, line, message }); }
  };

  // Length first: a document far too large is not read further.
  const bytes = new TextEncoder().encode(text).length;
  if (bytes > MAX_BYTES) say('length', null, `${bytes} bytes; at most ${MAX_BYTES} (the gate's file limit)`);
  if (bytes > 4 * MAX_BYTES) return { ok: false, problems };
  const chars = [...text].length;
  if (chars > doc.maxChars) say('length', null, `${chars} characters; at most ${doc.maxChars}`);
  const count = words(text);
  if (count < doc.minWords) say('length', null, `${count} words; at least ${doc.minWords}`);

  const { lines, code, headings, unclosed } = read(text);

  // Title and sections.
  const first = lines.findIndex((l) => l.trim() !== '');
  const top = headings.filter((h) => h.level === 1);
  if (first === -1 || !top.length || top[0].line !== first + 1 || !top[0].name) {
    say('title', first === -1 ? null : first + 1, 'the document must start with its title, one line "# <title>"');
  }
  for (const h of top.slice(1)) say('title', h.line, 'only the first line is a "# " title; sections are "## "');
  const level2 = headings.filter((h) => h.level === 2);
  let after = -1, afterName = null;
  for (const name of doc.sections) {
    const at = level2.filter((h) => h.name === name);
    if (!at.length) { say('sections', null, `missing the section "## ${name}"`); continue; }
    if (at.length > 1) say('sections', at[1].line, `"## ${name}" appears ${at.length} times; once only`);
    const position = level2.indexOf(at[0]);
    if (position < after) say('sections', at[0].line, `"## ${name}" must come after "## ${afterName}"`);
    else { after = position; afterName = name; }
  }
  const sourcesAt = level2.findIndex((h) => h.name === 'Sources');
  if (sourcesAt !== -1 && sourcesAt !== level2.length - 1) {
    say('sections', level2[sourcesAt + 1].line, '"## Sources" must be the last "## " section');
  }

  // Plain Markdown, line by line outside fenced code blocks (inline code is checked too).
  if (unclosed) say('fence', unclosed, 'a fenced code block is never closed');
  lines.forEach((line, i) => {
    const n = i + 1;
    for (const ch of line) {
      const what = hiddenKind(ch.codePointAt(0));
      if (what) { say('hidden-character', n, `${what} (U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')})`); break; }
    }
    if (line.length > MAX_LINE) { say('length', n, `a line of ${line.length} characters; at most ${MAX_LINE}`); return; }
    if (code[i]) return;
    if (TAG.test(line) || MARKUP.test(line)) say('html', n, 'raw HTML; plain Markdown only (put markup in a fenced code block)');
    if (IMAGE.test(line)) say('image', n, 'an image; documents carry no images');
    const targets = [...line.matchAll(INLINE_LINK)].map((m) => m[1]);
    const ref = REFERENCE.exec(line);
    if (ref) targets.push(ref[1]);
    for (const m of line.matchAll(AUTOLINK)) targets.push(m[1]);
    for (const t of targets) {
      const target = t.startsWith('<') && t.endsWith('>') ? t.slice(1, -1) : t;
      if (!goodTarget(target)) { say('link', n, 'a link goes only to an https:// address or a "#" anchor in the document'); break; }
    }
    for (const m of line.matchAll(SCHEME_SLASHES)) {
      if (m[1].toLowerCase() !== 'https') { say('link', n, 'only https:// addresses'); break; }
    }
    if (BAD_SCHEME.test(line)) say('link', n, 'no javascript:, vbscript:, data: or file: address');
  });

  // Sources: every marker resolves to an entry under "## Sources"; the list is not empty; something cites.
  const heading = sourcesAt === -1 ? null : level2[sourcesAt];
  const end = heading ? (headings.find((h) => h.line > heading.line && h.level <= 2)?.line ?? lines.length + 1) : null;
  const inSources = (n) => heading !== null && n > heading.line && n < end;
  const entries = new Map();
  const order = [];
  const cited = new Map();
  lines.forEach((line, i) => {
    const n = i + 1;
    if (code[i] || line.length > MAX_LINE) return;
    const entry = inSources(n) ? ENTRY.exec(line) : null;
    if (entry) {
      const id = Number(entry[1]);
      order.push(id);
      if (entries.has(id)) say('sources', n, `[S${id}] is listed twice`);
      else entries.set(id, { line: n, words: words(entry[2].replace(MARKER, ' ')), text: entry[2] });
    }
    for (const m of line.matchAll(MARKER)) {
      if (entry && m.index === line.indexOf('[S')) continue;
      const id = Number(m[1]);
      if (!cited.has(id)) cited.set(id, { line: n, claim: !inSources(n) });
      else if (!inSources(n)) cited.get(id).claim = true;
    }
  });
  if (!heading) say('sources', null, 'no "## Sources" section');
  else if (!entries.size) say('sources', heading.line, '"## Sources" lists no source: each is a list item that starts with its marker, [S1], [S2] ...');
  for (const [id, c] of cited) if (!entries.has(id)) say('sources', c.line, `[S${id}] is cited but not listed under "## Sources"`);
  if (heading && entries.size && ![...cited.values()].some((c) => c.claim)) {
    say('sources', null, 'nothing cites a source: a claim that leans on a source names its marker, such as [S1]');
  }

  for (const [label, re] of SECRETS) {
    lines.forEach((line, i) => { if (re.test(line.slice(0, 2 * MAX_LINE))) say('secret', i + 1, `something shaped like ${label}`); });
  }
  lines.forEach((line, i) => {
    for (const m of line.slice(0, 2 * MAX_LINE).matchAll(ASSIGNED)) {
      if (entropy(m[1]) >= 3.5) { say('secret', i + 1, 'something shaped like a credential set to a value'); break; }
    }
  });

  if (strict) {
    for (const name of doc.sections) {
      if (name === 'Sources') continue;
      const h = level2.find((x) => x.name === name);
      if (!h) continue;
      const stop = headings.find((x) => x.line > h.line && x.level <= 2)?.line ?? lines.length + 1;
      const n = words(lines.slice(h.line, stop - 1).join('\n'));
      if (n < SECTION_MIN_WORDS) say('section-words', h.line, `"## ${name}" has ${n} words; at least ${SECTION_MIN_WORDS}`);
    }
    for (const [id, e] of entries) {
      if (!cited.get(id)?.claim) say('sources-cited', e.line, `[S${id}] is listed but nothing cites it`);
      if (e.words < SOURCE_MIN_WORDS) {
        say('source-words', e.line, `[S${id}] needs its title, author or publisher, date and where to find it`);
      }
    }
    if (order.length && order.some((id, i) => id !== i + 1)) {
      say('sources-numbered', heading.line, `the sources are numbered [S1] to [S${order.length}], in order`);
    }
    lines.forEach((line, i) => {
      if (!code[i] && line.length <= MAX_LINE && (PLACEHOLDER.test(line) || LOREM.test(line))) {
        say('placeholder', i + 1, 'placeholder text (TODO, TBD, FIXME or lorem ipsum)');
      }
    });
    if (kind === 'spec' && ![...entries.values()].some((e) => e.text.includes(DOCUMENTS.research.path))) {
      say('research-cited', heading?.line ?? null, `${DOCUMENTS.research.path} of this repository is not among the sources`);
    }
  }
  return { ok: problems.length === 0, problems };
}

/** One problem as a line a person reads: our words and numbers only. */
export const problemLine = (p) => `${p.line ? `line ${p.line}: ` : ''}${p.rule}: ${p.message}`;
