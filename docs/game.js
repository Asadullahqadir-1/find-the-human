// The rules of the game, without the page, so they can be tested.
export const ROUNDS = 3;
// Every AI looks at the same surprise numbers in its own way.
export const NOSES = {
  whole: 'suspects whoever is most different, in any direction', word: 'looks for the one strangest word', neat: 'also looks at how neatly you write', smooth: 'thinks that too smooth is a mask',
};

/** Puts word pieces together to words, each with the surprise of its strangest piece. */
export function toWords(pieces) {
  const words = [];
  for (const { text, surprise } of pieces) {
    if (!words.length || /^\s/.test(text)) words.push({ text: text.trim(), surprise }); else { const w = words.at(-1); w.text += text; w.surprise = Math.max(w.surprise, surprise); }
  }
  return words.filter(w => w.text);
}
const real = words => words.filter(w => /[\p{L}\p{N}]/u.test(w.text));
const plain = text => text.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
/** The most surprising word. The first word is only used if it is alone: a small first letter alone makes any word look unlikely. */
export function strangest(words, known = new Set()) {
  const all = real(words), list = (all.length > 1 ? all.slice(1) : all).filter(w => !known.has(plain(w.text)));
  return list.reduce((a, b) => (a && a.surprise >= b.surprise ? a : b), null);
}
export const messy = text => (/^[a-z]/.test(text) ? 1 : 0) + (/[.!?]$/.test(text) ? 0 : 1) + (/\b(lol|haha+|idk|omg|btw)\b|\bi\b|dont|cant|!!|\?\?/.test(text) ? 1 : 0);

/** One AI chooses whom it suspects. `answers`: [{ player, text, surprise, words }] */
export function vote(nose, me, answers, random = Math.random) {
  const others = answers.filter(a => a.player !== me), doubt = () => (random() - .5) * .7;
  const middle = answers.reduce((s, a) => s + a.surprise, 0) / answers.length, far = a => Math.abs(a.surprise - middle);
  const own = new Set((answers.find(a => a.player === me)?.words ?? []).map(w => plain(w.text)));   // nobody accuses with a word it wrote itself
  const how = { whole: far, word: a => (strangest(a.words, own)?.surprise ?? 0) * .45, neat: a => a.surprise + messy(a.text) * .6, smooth: a => -a.surprise }[nose];
  const pick = others.map(a => ({ a, n: how(a) + doubt() })).sort((x, y) => y.n - x.n)[0].a, w = strangest(pick.words, own)?.text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  const why = nose === 'smooth' || (nose === 'whole' && pick.surprise < middle) ? 'Too smooth. Somebody is trying hard to sound like us.' : nose === 'neat' && messy(pick.text) > 0 ? 'We finish our sentences neatly. This one did not.'
    : !w ? 'I could not guess where this answer was going.' : nose === 'word' ? `Who says "${w}"? I did not see that word coming.` : `I could not guess where this answer was going. Look at "${w}".`;
  return { by: me, player: pick.player, why };
}

/** After all votes are fixed, the two AIs whose suspects are furthest apart say why. No vote changes. Nobody argues when all suspect the same player.
 *  `noses`: player -> nose, `whose`: player -> "your" or "Red's". */
export function argue(votes, answers, noses, whose, random = Math.random) {
  const of = p => answers.find(a => a.player === p), big = t => t[0].toUpperCase() + t.slice(1), clean = w => w?.text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  const word = v => clean(strangest(of(v.player).words, new Set((of(v.by)?.words ?? []).map(w => plain(w.text)))));
  const pairs = votes.flatMap((v, i) => votes.slice(i + 1).filter(u => u.player !== v.player).map(u => of(v.player).surprise >= of(u.player).surprise ? [v, u] : [u, v]));
  if (!pairs.length) return [];
  const gap = ([x, y]) => of(x.player).surprise - of(y.player).surprise, [hot, cold] = pairs.reduce((x, y) => (gap(y) > gap(x) ? y : x));
  const H = whose(hot.player), C = whose(cold.player), middle = answers.reduce((t, a) => t + a.surprise, 0) / answers.length, nose = noses[cold.by], strange = word(hot), other = word(cold), pick = list => list[Math.floor(random() * list.length)];
  if (gap([hot, cold]) < .5) return [{ by: hot.by, text: `It is close, but I stay with ${H} answer.` }, { by: cold.by, text: `It is close, and I stay with ${C} answer.` }];
  const back = nose === 'smooth' || (nose === 'whole' && of(cold.player).surprise < middle) ? pick([`That proves nothing. ${big(C)} answer is too smooth, like somebody who is hiding.`, `Too easy. A careful human would write exactly like ${C} answer.`, `You look for noise, I look for silence. Nothing in ${C} answer stands out, and that is strange.`])
    : nose === 'neat' && messy(of(cold.player).text) > 0 ? `That proves nothing. ${big(C)} answer is the one that is not neat.` : nose === 'word' && other ? `One word is enough for me: "${other}" in ${C} answer.` : `I still say it is ${C} answer. I could not guess where it was going.`;
  return [{ by: hot.by, text: `${big(H)} answer surprised me more than ${cold.player === hot.by ? 'my own' : `${C} answer`}.${strange ? ` Who says "${strange}"?` : ''}` }, { by: cold.by, text: back }];
}

/** Who is thrown out: the player with the most votes. In a tie nobody is. */
export function result(votes, players) {
  const count = players.map(p => votes.filter(v => v.player === p).length), top = Math.max(...count), first = count.indexOf(top);
  return { count, out: count.lastIndexOf(top) === first ? players[first] : null };
}
/** Takes `n` of the list by chance, the ones this player has not seen first and then the ones seen longest ago. */
export function fresh(list, seen, n, random = Math.random) { return shuffle(list, random).sort((a, b) => seen.lastIndexOf(a) - seen.lastIndexOf(b)).slice(0, n); }
/** The score over all games on this device. */
export function score(old, votes, passed) { return { games: (old?.games ?? 0) + 1, passed: (old?.passed ?? 0) + (passed ? 1 : 0), fewest: Math.min(old?.fewest ?? Infinity, votes) }; }
export function shuffle(list, random = Math.random) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
