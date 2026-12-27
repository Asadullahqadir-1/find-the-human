// Scores all answers of the AIs, and test answers typed by hand, to see if the nose can tell them apart.
import { readFileSync } from 'node:fs';
import * as lib from '@huggingface/transformers';
import { loadNose } from './docs/nose.js';
const players = JSON.parse(readFileSync('docs/answers.json')), typed = JSON.parse(readFileSync('typed.json'));
const smell = await loadNose(lib), out = { ai: [], typed: [] };
for (const [q, list] of Object.entries(players)) for (const a of list) out.ai.push([q, a, +(await smell(q, a)).surprise.toFixed(3)]);
for (const [q, a, how] of typed) out.typed.push([q, a, how, +(await smell(q, a)).surprise.toFixed(3)]);
console.log('RESULT ' + JSON.stringify(out));
