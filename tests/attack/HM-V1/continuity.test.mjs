import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL('../../../storyline/' + name, import.meta.url), 'utf8');
const story = read('STORYLINE.md').replaceAll('\r\n', '\n');
const manifest = JSON.parse(read('scenes.json'));
const section = name => story.split('\n## ' + name + '\n')[1].split(/^## /m)[0];
const [intro, ...blocks] = section('Scenes').split(/^### Scene \d{2}\b.*$/m);
const scenes = blocks.map(block => {
  const [picture, voice] = block.split(/^\*\*Narrator\*\*/m);
  return { picture, voice };
});

function numberOf(word) {
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six'];
  return /^\d+$/.test(word) ? Number(word) : words.indexOf(word.toLowerCase());
}

test('A cut cannot leave the scene count stale in either production note', () => {
  assert.deepEqual(manifest, { scenes: scenes.length });
  for (const note of [intro, section('Look and sound')]) {
    const count = note.match(/\b(\w+) scenes\b/i);
    assert.ok(count, 'Expected a scene count in the production notes');
    assert.equal(numberOf(count[1]), manifest.scenes, count[0]);
  }
});

test('The opening fold is cued by a word actually spoken in the opening shot', () => {
  const { picture, voice } = scenes[0];
  const cue = picture.match(/on the word ["“](\w+)[,.!?]?["”]/i);
  assert.ok(cue, 'Missing the spoken cue for the fold');
  const words = voice.toLowerCase().match(/\w+/g);
  assert.ok(words.includes(cue[1].toLowerCase()), 'Narrator never says ' + cue[1]);
});

test('The upvote and the later support vote each have their own matching explanation', () => {
  const upvote = scenes.findIndex(s => /\bupvotes?\b/i.test(s.picture));
  const vote = scenes.findIndex(s => /vote to support/i.test(s.picture));
  assert.ok(upvote >= 0 && vote > upvote, 'Show the upvote before the separate voting step');
  assert.match(scenes[upvote].voice, /\bupvote\b/i);
  assert.match(scenes[vote].voice, /\bvoting\b.*\bseparate\b/i);
  assert.match(scenes[vote].voice, /\beligible members\b/i);
});

test('The author approves the storyline before storyboard panels appear or are announced', () => {
  const build = scenes.find(s => /\bstoryboard panels\b/i.test(s.picture));
  assert.ok(build, 'Missing the transition to the storyboard');
  assert.match(build.picture, /storyline.*signs off.*storyboard panels/is);
  assert.match(build.voice, /author approves.*storyboarding/is);
});

test('The closing invitation points back to the field used to contribute the suggestion', () => {
  const edit = scenes.find(s => /\bmerge\b/i.test(s.picture));
  assert.ok(edit, 'Missing the author merging the suggestion');
  const field = edit.picture.match(/["“](add a comment)[.,]?["”]/i);
  assert.ok(field, 'Missing the comment field in the demonstration');
  const last = scenes.at(-1);
  assert.notEqual(edit, last);
  assert.ok(last.picture.includes(field[1]), 'Closing shot shows a different control');
  assert.match(last.voice, /comment box.*open an idea/is);
});

test('The final cursor hold fits inside the last shot with time left for the reveal', () => {
  const { picture } = scenes.at(-1);
  const range = picture.match(/(\d+)\s*[-–]\s*(\d+) seconds/);
  const hold = picture.match(/final (\w+) seconds/i);
  assert.ok(range && hold, 'Missing the closing range or hold duration');
  const seconds = numberOf(hold[1]);
  assert.ok(seconds > 0 && seconds < Number(range[2]) - Number(range[1]), hold[0]);
});
