# Source and attribution

The eight `.txt` files in this directory are the prompt templates from the
Longform Creative Writing Benchmark, copied byte-for-byte from
`data/` in <https://github.com/EQ-bench/longform-writing-bench> (MIT licensed,
S.J. Paech, 2025).

They are reproduced verbatim on purpose. The pipeline's behaviour depends on the
exact wording — see SKILL.md, "Send the prompts verbatim". If you edit them, the
run is no longer comparable to <https://eqbench.com/creative_writing_longform.html>,
which is fine as long as it's a deliberate choice.

| File | Pipeline step |
|------|---------------|
| `prompt1.txt` | 1 — brainstorm + reflection |
| `prompt2.txt` | 2 — intention + chapter plan |
| `prompt3.txt` | 3 — humanlike-writing critique |
| `prompt4.txt` | 4 — final plan |
| `prompt5.txt` | 5 — character profiles |
| `prompt_chapter_first.txt` | 6 — chapter 1 |
| `prompt_chapter_intermediate.txt` | 7…(N+4) — chapters 2 to N-1 |
| `prompt_chapter_last.txt` | N+5 — final chapter |

Placeholders (`{writing_prompt}`, `{n_chapters}`, `{chapter_number}`) are filled
by `scripts/prompt.py`, matching how `core/benchmark.py` does it upstream.

The twelve story premises in `references/seed-prompts.md` come from
`data/longform_creative_writing_prompts_minimalist.json` in the same repository,
and the rubric in `references/quality-criteria.md` from
`data/longform_creative_writing_criteria_chapter.txt`.
