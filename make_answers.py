"""Lets a free AI model on this computer (Ollama) answer every question twelve times, as the other players of the game."""
import json
import os
import re
import sys
import urllib.request

RULE = ("You are playing a game in a chat room. Everybody answers the same question. "
        "Answer like in a chat, in one or two short sentences, at most 25 words. No lists, no emojis, no hashtags.")
MODEL = os.getenv("MODEL", "qwen2.5:3b")


def ask(question: str, seed: int) -> str:
    body = {"model": MODEL, "stream": False, "messages": [{"role": "system", "content": RULE}, {"role": "user", "content": question}],
            "options": {"temperature": 0.9, "seed": seed, "num_predict": 60, "num_ctx": 1024}}
    request = urllib.request.Request("http://localhost:11434/api/chat", json.dumps(body).encode(), {"Content-Type": "application/json"})
    return " ".join(json.load(urllib.request.urlopen(request, timeout=600))["message"]["content"].split()).strip('"')


def good(text: str) -> bool:
    return 4 <= len(text.split()) <= 32 and text[-1] in ".!?" and not re.search(r"[^\x00-\x7F’‘“”–—é]|#|\bAI\b|language model", text)


def main() -> None:
    part, parts = int(sys.argv[1]), int(sys.argv[2])
    questions = open("questions.txt", encoding="utf-8").read().split("\n")
    questions = [q for q in questions if q][part::parts]
    result = {}
    for question in questions:
        answers, seed = [], 0
        while len(answers) < 12 and seed < 24:
            seed += 1
            text = ask(question, seed)
            if good(text) and text not in answers:
                answers.append(text)
        result[question] = answers
        print(question, len(answers), flush=True)
    print("RESULT " + json.dumps(result, ensure_ascii=True))


if __name__ == "__main__":
    main()
