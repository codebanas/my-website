# Vayn V1 — local intent recognition

An original, narrowly scoped Codebanas text classifier, trained from randomly initialized (zero) linear weights via softmax gradient descent on synthetic examples. It is not a conversational LLM. Training and inference require no external AI service.

## Develop and test
From the repository root:
```sh
python rebuild/app/vayn-ai/train.py
node rebuild/app/vayn-ai/evaluate.mjs
```
Python 3 standard library only; Node.js 22+ for JSON import attributes. The trainer exports the learned token weights and vocabulary to the committed model JSON. Dataset phrases and five templates create 830 training examples. The evaluation suite contains 45 distinct phrase checks (including typo, unknown, external service and safety cases) and 18 context/explicit-command assertions. This is a small, developer-authored regression suite, not an independent benchmark or evidence of real-world accuracy.

## Runtime
The single Vayn form resolves a text request locally to one allowlisted CLI command (signup, profile edit, add payment, plans, help), an Inventory availability notice (the old illustrative catalog is removed), or a clarification. Exact explicit slash commands still use the existing CLI handler. The existing registry, access rules, confirmations and forms remain authoritative. Exact continuation phrases are accepted only when an applicable form is active. A natural-language classifier never generates yes/no confirmation actions. No input is sent to an AI endpoint or collected for training. If uncertain or out of scope, Vayn asks the user to rephrase; it cannot answer general questions, access personal information independently, or learn from users automatically. Maintain this dataset with reviewed, non-sensitive examples and retest before publishing new model versions.
