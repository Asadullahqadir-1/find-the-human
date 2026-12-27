// How surprising is a text to an AI? A small language model reads the question and then the answer, word piece by word piece.
// Before each piece it guesses what comes next. The less it expected the real piece, the higher the surprise.
export const MODEL = 'HuggingFaceTB/SmolLM2-135M-Instruct';

export async function loadNose(lib, onProgress) {
  const options = { progress_callback: onProgress };
  const [tokenizer, model] = await Promise.all([lib.AutoTokenizer.from_pretrained(MODEL, options), lib.AutoModelForCausalLM.from_pretrained(MODEL, { dtype: 'q8', ...options })]);

  return async function smell(question, answer) {
    const before = tokenizer.apply_chat_template([{ role: 'user', content: question }], { add_generation_prompt: true, tokenize: false });
    const start = tokenizer.encode(before, { add_special_tokens: false }), all = tokenizer.encode(before + answer, { add_special_tokens: false });
    const n = BigInt(all.length), ids = new lib.Tensor('int64', BigInt64Array.from(all, BigInt), [1, all.length]);
    const mask = new lib.Tensor('int64', new BigInt64Array(all.length).fill(1n), [1, Number(n)]);
    const { logits } = await model({ input_ids: ids, attention_mask: mask }), size = logits.dims[2], data = logits.data, pieces = [];
    for (let i = start.length; i < all.length; i++) {
      const row = data.subarray((i - 1) * size, i * size); let top = -Infinity, sum = 0;
      for (const v of row) if (v > top) top = v;
      for (const v of row) sum += Math.exp(v - top);
      pieces.push({ text: tokenizer.decode([all[i]]), surprise: -(row[all[i]] - top - Math.log(sum)) });
    }
    return { pieces, surprise: pieces.reduce((s, p) => s + p.surprise, 0) / Math.max(1, pieces.length) };
  };
}
