# Find the human

**[Play it](https://find-the-human-omega.vercel.app)**. If you liked it, a star helps other people find it.

![Five masks and the words: honestly no idea, ask my cat lol](docs/card.png)

Four AIs and you are in one chat room. The AIs know that one player is human, and they want that player out. Answer three questions so that nobody notices you.

After the game you see every word you wrote, colored by how much it surprised the AI. Those are the words that gave you away.

## How the AIs find you

A small language model ([SmolLM2 135M](https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct)) runs inside your browser. It reads the question and your answer from left to right, and before each word it guesses what comes next. The worse the guess, the higher the surprise. People surprise it more than machines do.

Each AI uses these numbers in its own way: one looks for the single strangest word, one also looks at how neatly you write, one suspects whoever is most different, and one thinks that an answer that is too smooth must be a mask. Votes have a little luck in them.

All four decide before anybody is heard, and their votes appear at the same time. Then the two whose suspects are furthest apart argue. No vote changes: you see that the same numbers can be read in two ways.

What you write never leaves your device. There is no server and no API key.

## Does it work?

A small check with test answers written while building the game, 12 casual ones and 12 that try to sound like an AI, against the 358 answers of the AI players:

| | Average surprise | Thrown out |
|---|---|---|
| Casual answers | 7.0 | 100% |
| Trying to sound like an AI | 2.4 | 44% |
| The AI players | 3.9 | |

This is only a check of the game, not a study of real people. AI detectors that use the same idea are often wrong, so nobody should be judged by a number like this.

## The files

- `docs/` is the game. `game.js` has the rules, `nose.js` measures the surprise.
- `make_answers.py` let a free model (Qwen2.5 3B, with Ollama) write the answers of the AI players.
- `try_nose.mjs` makes the numbers in the table.

Run `npx serve docs` to play on your computer, and `node --test` for the tests.
