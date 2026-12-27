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
export const strangest = words => real(words).reduce((a, b) => (a && a.surprise >= b.surprise ? a : b), null);
export const messy = text => (/^[a-z]/.test(text) ? 1 : 0) + (/[.!?]$/.test(text) ? 0 : 1) + (/\b(lol|haha+|idk|omg|btw)\b|\bi\b|dont|cant|!!|\?\?/.test(text) ? 1 : 0);

/** One AI chooses whom it suspects. `answers`: [{ player, text, surprise, words }] */
export function vote(nose, me, answers, random = Math.random) {
  const others = answers.filter(a => a.player !== me), doubt = () => (random() - .5) * .7;
  const middle = answers.reduce((s, a) => s + a.surprise, 0) / answers.length, far = a => Math.abs(a.surprise - middle);
  const how = { whole: far, word: a => strangest(a.words)?.surprise * .45 ?? 0, neat: a => a.surprise + messy(a.text) * .6, smooth: a => -a.surprise }[nose];
  const pick = others.map(a => ({ a, n: how(a) + doubt() })).sort((x, y) => y.n - x.n)[0].a, w = strangest(pick.words)?.text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  const why = nose === 'smooth' || (nose === 'whole' && pick.surprise < middle) ? 'Too smooth. Somebody is trying hard to sound like us.' : nose === 'neat' && messy(pick.text) > 0 ? 'We finish our sentences neatly. This one did not.'
    : nose === 'word' ? `Who says "${w}"? I did not see that word coming.` : `I could not guess where this answer was going. Look at "${w}".`;
  return { by: me, player: pick.player, why };
}

/** Who is thrown out: the player with the most votes. In a tie nobody is. */
export function result(votes, players) {
  const count = players.map(p => votes.filter(v => v.player === p).length), top = Math.max(...count), first = count.indexOf(top);
  return { count, out: count.lastIndexOf(top) === first ? players[first] : null };
}
export function shuffle(list, random = Math.random) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
