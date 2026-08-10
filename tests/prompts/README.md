# Prompt regression tests

Prompts are code with no type checker. A change that reads better can be
measurably worse, and nothing in the build will say so. These scripts are
the check.

They call the real provider, so they need a key and they cost money:

```bash
NOVUS_AI_NIM_API_KEY=... node tests/prompts/memory-extraction.mjs
```

## memory-extraction.mjs

Exercises the Memory Engine's extraction prompt against a fixed set of
cases. The failure mode it guards against is **over-extraction**: a small
model will happily record that a greeting happened, or store a figure the
assistant computed, which then rots in the user's memory.

The prompt in this file mirrors `lib/memory/extraction.ts`. Keep them in
step: if you change the prompt, copy it here and re-run before committing.

Expected result at the last run: 6 of 6.
