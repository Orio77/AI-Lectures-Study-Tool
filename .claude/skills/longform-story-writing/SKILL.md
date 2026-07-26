---
name: longform-story-writing
description: Write a complete multi-chapter short story or novella (~8000 words) by driving a dedicated writer subagent through the EQ-Bench Longform Creative Writing Benchmark's exact 13-prompt pipeline — brainstorm, plan, critique for LLM tells, replan, character profiles, then eight ~1000-word chapters, all in one continuous conversation. Use this whenever someone wants a long story, a novella, a multi-chapter piece, a story "done properly" with planning first, or asks to run the EQ-Bench longform prompts. Also use it when they hand over a one-line premise and ask for a full story out of it, even if they never say "longform" or "chapters". Prefer this over writing a long story straight through yourself — the staged pipeline produces markedly better structure, voice, and consistency.
---

# Longform story writing

This runs the generation half of the [EQ-Bench Longform Creative Writing
Benchmark](https://github.com/EQ-bench/longform-writing-bench): thirteen
prompts, sent verbatim, in a single unbroken conversation with one writer.

You are the **conductor**, not the writer. You spawn a writer subagent, feed it
the thirteen prompts in order, and collect what comes back. You do not write
prose, and you do not edit the prose that comes back.

## Why the pipeline is shaped this way

Worth understanding, because it tells you which parts are load-bearing:

**Steps 1–2 separate divergence from convergence.** Step 1 asks for a wide net
of ideas and then a reflection that explicitly makes no decisions. Step 2 then
forces a commitment. Models that plan and decide in one breath latch onto their
first idea; splitting the two gets a genuinely considered choice.

**Step 3 is the interesting one.** It asks the writer to name the ways LLMs
write badly — writing safely, wrapping everything up with a bow, writing
impressively at the expense of readability — and then audit *its own plan* for
those tells. Naming the failure mode before writing suppresses it far better
than any "write in a human voice" instruction, because the writer produces the
critique in its own terms and then has to live with it.

**Step 4 replans with that critique in the conversation.** The critique is not
advice from outside; it is something the writer said, three turns back, and now
has to honour.

**Step 5 builds characters after the plot is settled**, with flavour dialogue
written out. Those quotes become a voice reference the writer can drift back to
across eight chapters.

**Steps 6–13 write chapters against an already-committed plan**, one per turn.
The plan, critique, and profiles all sit in the context window for every single
chapter. That, more than anything, is what keeps chapter 8 consistent with
chapter 1.

The upshot: **one continuous conversation is the mechanism.** Restarting the
writer, summarising the plan for it, or farming chapters out to separate
subagents throws away the whole effect. If you find yourself doing any of
those, you have stopped running this pipeline.

## Send the prompts verbatim

The wording is doing specific work. "Ok now chapter 3. Follow your plan. 1000
words." is terse on purpose — an elaborate re-brief each turn invites the writer
to re-plan mid-story. Do not paraphrase, do not add encouragement, do not append
reminders about what happened last chapter, do not tell it to "make this one
really land."

To avoid transcription drift, print each prompt instead of retyping it. Paths
below are relative to this skill's own directory, so set `SKILL` to it once:

```bash
SKILL=<this skill's directory>
python3 "$SKILL/scripts/prompt.py" --list                      # the run's shape
python3 "$SKILL/scripts/prompt.py" 1 --prompt-file premise.txt # step 1 (embeds the premise)
python3 "$SKILL/scripts/prompt.py" 7                           # chapter 2 of 8
python3 "$SKILL/scripts/prompt.py" 9 --chapters 6              # chapter 4 of a 6-chapter run
```

Pass `--chapters N` to every call in a run if it isn't the default 8; the script
uses it to pick the right chapter template and fill in step 1's scope.

## Getting the premise

The benchmark's twelve premises are in `references/seed-prompts.md`. Use those
verbatim if the user wants a leaderboard-comparable run or just says "use the
benchmark prompts."

Otherwise write one in the same shape — a genre label on one line, then `Write a
short story over several chapters to this prompt:` and one or two sentences.
These premises are *thin on purpose*; a line like "Gods wore sneakers" gives the
pipeline room to invent. If the user hands you three paragraphs of worldbuilding,
use it as-is rather than trimming it — their specification beats the house style.
Save the premise to `premise.txt` in the output directory so step 1 is
reproducible.

## Running it

**1. Set up the output directory.** Default to `stories/<slug>/` under the
working directory unless the user says otherwise, and write `premise.txt` there.

**2. Spawn the writer**, synchronously, with an agent type that has `Write`
access (`general-purpose` works). Use `run_in_background: false` — every step
depends on the one before it, so there is nothing to parallelise. To reproduce a
specific leaderboard entry, pin `model`; otherwise let it inherit.

The first message establishes the protocol and then carries step 1. Keep the
protocol part short and fence it off clearly, so the writer can tell house-
keeping from the prompt itself:

```
You are the writer for a multi-turn story-writing session. You will receive a
series of prompts, one per message, in a single continuous conversation. Answer
each one directly and in full — your prose response IS the deliverable.

Protocol, which applies to every message including this one:
- Your output directory is <absolute path to output_dir>. Write your complete
  response to steps/step-NN-<slug>.md inside it, then reply to me with only the
  file path and the word count. Do not paste the prose back to me; the file is
  the artifact.
- Do not research, search the web, or read other files. Just write.
- Do not ask clarifying questions or comment on the process. Every message you
  receive is a writing instruction, not a discussion.
- Keep everything you have written in mind for later messages; this is one
  continuous piece of work.

Write this one to steps/step-01-brainstorm.md.

--- PROMPT ---

<paste the exact output of `python3 "$SKILL/scripts/prompt.py" 1 --prompt-file premise.txt`>
```

Having the writer save its own output matters: if the prose round-trips through
you, you will silently normalise it. Whatever you retype is no longer what the
writer wrote.

**3. Send every remaining step with `SendMessage`** — 2 through 13 on a default
run — using the writer's ID, one at a time, waiting for each to finish before
sending the next. `SendMessage` is what keeps the conversation intact; a fresh
`Agent` call would start a writer with no memory of the plan. The writer already
knows the protocol, so these messages are the verbatim prompt plus one line
naming the file:

```
Write this one to steps/step-07-chapter-02.md.

--- PROMPT ---

Ok now chapter 2. Follow your plan. 1000 words.
```

That one-line file instruction is the only addition the pipeline tolerates.
Everything else in the message is the benchmark's text, unchanged.

**4. Report progress as you go.** Thirteen sequential generations is a long
run — around 8,000 words of prose plus the planning material. After each step,
say which step finished in one short line. Don't summarise the content; the user
can read the files.

## Step map

| Step | File | What it produces |
|------|------|------------------|
| 1 | `step-01-brainstorm.md` | Brainstorming + Reflection |
| 2 | `step-02-plan.md` | Intention + chapter plan |
| 3 | `step-03-critique.md` | LLM-tells critique of the plan |
| 4 | `step-04-final-plan.md` | Revised intention + chapter plan |
| 5 | `step-05-characters.md` | Character profiles with flavour dialogue |
| 6–13 | `step-06-chapter-01.md` … `step-13-chapter-08.md` | The chapters |

With `--chapters N`, steps 6…(5+N) are the chapters; the last one uses the
"finish the story" template.

## Assembling the result

When the chapters are done, concatenate them into `story.md` with `# Chapter N`
headings — a shell concatenation, not a retyping pass. Keep the planning files
in `steps/`; they are the interesting part of the artifact for anyone comparing
runs, and the user may well want to read the step 3 critique.

Then tell the user where the story is and roughly how long it came out. Offer a
critique pass rather than performing one — `references/quality-criteria.md` has
the benchmark's rubric and the failure modes actually worth checking for, but
read it only if they take you up on it, and never paste it into the writer's
conversation. A rubric in-thread makes the writer optimise for the checklist,
which is precisely what step 3 exists to prevent.

## When something goes wrong

**A step comes back thin or truncated.** Re-send that exact prompt to the same
writer. Do not add "that was too short, try again" — a plain re-send is closer
to the bench's retry behaviour and does not poison the conversation with meta-
commentary about its own performance.

**The writer replies with commentary instead of prose** (common on step 6, where
models like to preface chapter 1). Re-send the prompt; its "without any
additional commentary" clause usually lands on the second pass.

**The writer's context fills up.** Nothing to be done within a run — this is the
cost of the design. Note it and finish; do not restart the writer mid-story to
"fix" it, because a fresh writer has none of the plan and the story will visibly
change hands.

**The user asks to change the plan partway through.** Steps 1–5 are the place
for that. If the chapters have started, the honest options are to finish the run
and then revise, or to restart from step 1 with an amended premise. Say which
you're doing rather than quietly patching a chapter.

## Customising

- **Chapter count** — `--chapters N`, from 1 up. The bench uses 8; below about 4
  the plan-then-write structure has little room to pay off.
- **Word count per chapter** is baked into the prompt text at 1000. Changing it
  means editing `assets/prompts/`, which makes the run no longer comparable to
  the leaderboard — fine if that's not the goal, worth saying out loud if it is.
