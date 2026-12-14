import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../../../storyline/', import.meta.url);
const story = readFileSync(new URL('STORYLINE.md', root), 'utf8').replaceAll('\r\n', '\n');
const manifest = JSON.parse(readFileSync(new URL('scenes.json', root), 'utf8'));

function section(name) {
  return story.split('## ' + name + '\n')[1].split(/^## /m)[0];
}

const [intro, ...scenes] = section('Scenes').split(/^### Scene \d{2}\b.*$/m);
const cue = /^(\d+)\s*[-–]\s*(\d+) seconds?\s*·\s*(\d+) seconds?$/gm;
const blocks = scenes.map(scene => scene.replaceAll('**', '').trim());

function timeline() {
  assert.equal(blocks.length, manifest.scenes, 'A timed block is needed for each storyboard');
  return blocks.map((block, i) => {
    const cues = [...block.matchAll(cue)];
    assert.equal(cues.length, 1, 'Expected one time range in scene ' + (i + 1));
    const [start, end, duration] = cues[0].slice(1).map(Number);
    return { start, end, duration };
  });
}

test('Every scene has positive screen time matching its stated duration', () => {
  for (const { start, end, duration } of timeline()) {
    assert.ok(end > start, 'Empty or reversed interval at second ' + start);
    assert.equal(end - start, duration, 'Wrong duration at second ' + start);
  }
});

test('Cuts cover the video from zero without gaps or overlaps, even if they cancel out', () => {
  let next = 0;
  for (const { start, end } of timeline()) {
    assert.equal(start, next, 'Unexpected cut at second ' + start);
    next = end;
  }
});

test('The last cut, sum of durations and both runtime promises agree on a 30 to 60 second video', () => {
  const cuts = timeline();
  const total = cuts.reduce((sum, cut) => sum + cut.duration, 0);
  assert.ok(total >= 30 && total <= 60, 'Outside the requested video length');
  assert.equal(cuts.at(-1).end, total, 'Final cut disagrees with the sum of scene lengths');
  for (const text of [section('TL;DR'), intro]) {
    const seconds = text.match(/\b(\d+)[- ]seconds?\b/i);
    assert.ok(seconds, 'Missing stated runtime');
    assert.equal(Number(seconds[1]), total, 'Stated runtime disagrees with the scene lengths');
  }
});

test('Each scene gives the artist visual direction apart from the timing and voiceover', () => {
  for (const [i, block] of blocks.entries()) {
    const visual = block.split(/^Narrator\b/m)[0].replace(cue, '');
    assert.match(visual, /\p{L}/u, 'Missing picture direction in scene ' + (i + 1));
  }
});

test('Every scene supplies spoken words for the promised verbatim captions', () => {
  for (const [i, block] of blocks.entries()) {
    assert.match(block, /^Narrator\s+["“][^"”\n]*\p{L}[^"”\n]*["”]/mu, 'Missing speech in scene ' + (i + 1));
  }
});
