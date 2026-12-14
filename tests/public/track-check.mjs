#!/usr/bin/env node
// The document check of a Hivemind tracks build as a command (docs/HIVEMIND.md H124, H178, H182, H186): the rules of
// track-rules.mjs on the documents of this repository's phase (track-phase.mjs: the phase, and for a storyline the
// video's length, for a storyboard its number of scenes). The workflow .github/workflows/documents.yml runs it from main
// twice: with --list, for the paths it then reads from the pull request's tree, and on those documents. It reads the
// files and runs nothing; it prints our own words, the phase's paths and numbers only, never a document's text.
//
//   node tests/public/track-check.mjs --list
//   node tests/public/track-check.mjs [--strict] --doc <path> <file> [--doc <path> <file>]...
//
// A storyline's scenes file (storyline/scenes.json) is checked as one of its documents, and its number of scenes is
// what STORYLINE.md's "### Scene NN" sections are counted against: STORYLINE.md without it fails.
// Exit codes: 0 the list, or every document named passes; 1 a document fails; 2 a usage error (a path that is not one
// of the phase's documents included) or a file that cannot be read.

import { readFileSync, statSync } from 'node:fs';
import { MAX_BYTES } from './doc-rules.mjs';
import * as FACTS from './track-phase.mjs';
import { SCENES_FILE, checkScenesFile, checkTrackDocument, checkedPaths, phaseDocuments, problemLine } from './track-rules.mjs';

const USAGE = 'usage: node tests/public/track-check.mjs --list | [--strict] --doc <path> <file> [--doc <path> <file>]...';
const PHASE = FACTS.PHASE;
const SCENES = PHASE === 'scenes' ? FACTS.SCENES : null;
const DOCS = phaseDocuments(PHASE, SCENES);
const PATHS = checkedPaths(PHASE, SCENES);

function parse(argv) {
  if (argv.length === 1 && argv[0] === '--list') return { list: true };
  const out = { strict: false, files: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--strict' && !out.strict) out.strict = true;
    else if (a === '--doc' && i + 2 < argv.length) {
      const path = argv[i + 1];
      if (!PATHS.includes(path) || !argv[i + 2] || out.files.some((f) => f.path === path)) return null;
      out.files.push({ path, doc: DOCS.find((d) => d.path === path) ?? null, file: argv[i + 2] });
      i += 2;
    } else return null;
  }
  return out.files.length ? out : null;
}

/** A file's bytes, or null when it cannot be read; `big` when it is far over the gate's file limit. */
function bytesOf(file) {
  try {
    if (statSync(file).size > 4 * MAX_BYTES) return 'big';
    return readFileSync(file);
  } catch {
    return null;
  }
}

const args = parse(process.argv.slice(2));
if (!args) {
  process.stderr.write(`${USAGE}\n`);
  process.exitCode = 2;
} else if (args.list) {
  process.stdout.write(PATHS.map((p) => `${p}\n`).join(''));
} else {
  let status = 0;
  // The storyline's number of scenes first: STORYLINE.md is counted against it (null: missing or not valid).
  const scenesArg = args.files.find((f) => f.path === SCENES_FILE);
  const scenesBytes = scenesArg ? bytesOf(scenesArg.file) : null;
  const scenesFile = scenesBytes instanceof Uint8Array ? checkScenesFile(scenesBytes, FACTS.LENGTH) : null;
  for (const { path, doc, file } of args.files) {
    const bytes = path === SCENES_FILE ? scenesBytes : bytesOf(file);
    if (bytes === 'big') {
      process.stdout.write(`${path}: fails\n  length: over ${4 * MAX_BYTES} bytes; at most ${MAX_BYTES}\n`);
      status = Math.max(status, 1);
      continue;
    }
    if (bytes === null) {
      process.stdout.write(`${path}: could not be read\n`);
      status = 2;
      continue;
    }
    const { ok, problems } = path === SCENES_FILE ? scenesFile
      : checkTrackDocument(doc.kind, bytes.toString('utf8'), {
        strict: args.strict,
        ...(doc.kind === 'storyline' ? { scenes: scenesFile?.scenes ?? null } : {}),
        ...(doc.kind === 'overview' ? { scenes: SCENES } : {}),
        ...(doc.kind === 'scene' ? { scene: doc.scene } : {}),
      });
    process.stdout.write(ok ? `${path}: passes\n` : `${path}: fails\n${problems.map((p) => `  ${problemLine(p)}\n`).join('')}`);
    if (!ok) status = Math.max(status, 1);
  }
  process.exitCode = status;
}
