import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fresh, messy, NOSES, result, score, shuffle, strangest, toWords, vote } from './docs/game.js';
import { loadNose } from './docs/nose.js';

const W = (...list) => list.map(([text, surprise]) => ({ text, surprise })), calm = () => .5;
const answers = [{ player: 0, text: 'I had breakfast.', surprise: 2, words: W(['I', 1], ['breakfast.', 3]) }, { player: 1, text: 'smelled petrol lol', surprise: 7, words: W(['smelled', 14], ['petrol', 11], ['lol', 3]) },
  { player: 2, text: 'I had tea.', surprise: 3, words: W(['tea.', 4]) }];

test('word pieces become words with the surprise of the strangest piece', () =>
  assert.deepEqual(toWords([{ text: 'pet', surprise: 2 }, { text: 'rol', surprise: 9 }, { text: ' is', surprise: 1 }, { text: '.', surprise: 0 }]), W(['petrol', 9], ['is.', 1])));
test('punctuation is never the strangest word', () => assert.equal(strangest(W(['tea', 2], ['!!', 20])).text, 'tea'));
test('three noses suspect the surprising player, one the smooth one', () => {
  for (const n of ['whole', 'word', 'neat']) assert.equal(vote(n, 0, answers, calm).player, 1);
  assert.equal(vote('smooth', 1, answers, calm).player, 0);
  assert.match(vote('word', 0, answers, calm).why, /"petrol"/);
});
test('the first word is only blamed when it is alone', () => { assert.equal(strangest(W(['my', 12], ['toast', 6], ['burned', 5])).text, 'toast'); assert.equal(strangest(W(['petrol', 9])).text, 'petrol'); });
test('nobody accuses with a word it used itself', () => {
  const list = [{ player: 0, text: 'I Had tea.', surprise: 2, words: W(['I', 1], ['Had', 3], ['tea.', 2]) }, { player: 1, text: 'we had petrol', surprise: 7, words: W(['we', 5], ['had', 11], ['petrol', 8]) }];
  assert.match(vote('word', 0, list, calm).why, /"petrol"/);
  list[1].words = W(['we', 5], ['had', 11]); assert.doesNotMatch(vote('word', 0, list, calm).why, /"|undefined/);
});
test('unseen things come first, then the ones seen longest ago', () => { for (let i = 0; i < 50; i++) { assert.deepEqual(fresh(['a', 'b', 'c', 'd'], ['c', 'a', 'd'], 1), ['b']); assert.deepEqual(fresh(['a', 'b', 'c'], ['c', 'a', 'b'], 2), ['c', 'a']); } });
test('the score counts games, passes and the fewest votes', () => assert.deepEqual(score(score(null, 4, false), 2, true), { games: 2, passed: 1, fewest: 2 }));
test('nobody votes for itself', () => { for (const n of Object.keys(NOSES)) for (let i = 0; i < 200; i++) for (const p of [0, 1, 2]) assert.notEqual(vote(n, p, answers).player, p); });
test('most votes is out, a tie saves everybody', () => {
  assert.equal(result([{ player: 1 }, { player: 1 }, { player: 2 }], [0, 1, 2]).out, 1);
  assert.equal(result([{ player: 1 }, { player: 2 }], [0, 1, 2]).out, null);
});
test('neat writing is not messy', () => { assert.equal(messy('I had breakfast.'), 0); assert.ok(messy('burned my toast lol') >= 3); });
test('shuffle keeps everything', () => assert.deepEqual(shuffle([1, 2, 3, 4]).sort(), [1, 2, 3, 4]));
test('every question has enough answers for four AIs', () => { const b = Object.values(JSON.parse(readFileSync('docs/answers.json'))); assert.equal(b.length, 30); assert.ok(b.every(a => new Set(a).size >= 8 && a.every(x => x.length <= 260))); });
test('surprise is the negative log of the chance of each word', async () => {
  const lib = { AutoTokenizer: { from_pretrained: async () => ({ apply_chat_template: m => m[0].content, encode: t => [...t].map(Number), decode: i => String(i[0]) }) }, Tensor: class { constructor(t, d) { this.d = d; } },
    AutoModelForCausalLM: { from_pretrained: async () => async ({ input_ids }) => ({ logits: { dims: [1, input_ids.d.length, 4], data: Float32Array.from({ length: input_ids.d.length * 4 }, (_, i) => i % 4 === 2 ? Math.log(5) : 0) } }) } };
  const s = await (await loadNose(lib))('01', '20');
  assert.deepEqual(s.pieces.map(p => p.text), ['2', '0']);
  assert.ok(Math.abs(s.pieces[0].surprise - Math.log(8 / 5)) < 1e-5 && Math.abs(s.pieces[1].surprise - Math.log(8)) < 1e-5);
});
