---
name: story-prompt-generator
description: Generate creative writing prompts in the style of the EQ-Bench Creative Writing v3 benchmark — tightly constrained story briefs with a category, a title, a concrete situation, explicit POV/tense/word-count specs, fences around the obvious take, and a set of ten seed modifiers for producing variations. Use this whenever someone asks for story prompts, writing prompts, creative writing exercises, a brief for a piece of fiction, prompts to test a model's prose, or material for a writing challenge — and also when they describe a genre, mood, character, or scenario and want it turned into something actually writable, even if they never say the word "prompt". Prefer this over improvising a one-liner; the constrained format reliably produces far better writing than an open theme does.
---

# Story prompt generator

Writes story prompts in the shape used by [EQ-Bench Creative Writing
v3](https://github.com/EQ-bench/creative-writing-bench): a category, a title, a
specific situation, a stack of constraints, and ten seed modifiers.

The format exists because it discriminates. "Write about loss" gets you the same
competent, hedged, tidily-resolved piece from anyone. A prompt that names a
situation, forbids the obvious take, and specifies the form gets you something
that either works or visibly doesn't. That's the goal — prompts with somewhere
to fail.

## Anatomy

```
<Title>

<Category>: <the situation — who, where, when, what's happening right now,
what the piece has to do, what it must not do>

<Form spec: POV, tense, dialogue/monologue ratios if relevant>

<SEED> <Length>
```

Not every prompt uses every line, and the order flexes — some open with the
category, some with the title, some drop straight into a fragment of prose to
establish register. What's constant: a concrete situation, at least one
constraint the writer can't wriggle out of, and a terminal spec line carrying
`<SEED>` and the word count.

`<SEED>` is a literal placeholder. At generation time it's replaced with one
seed modifier, so the same prompt yields ten related-but-distinct pieces.

If you haven't internalised the shape, read `references/exemplars.md` — ten real
prompts, each annotated with what it's structurally doing. It's the fastest way
to calibrate, and worth reading before writing your first batch.

## How to build one

**Start from a situation, not a theme.** Not "a story about regret" but "a
lighthouse keeper writing to his mother, working class, Scottish, struggling
with the isolation of his posting." Themes let the writer choose the easiest
instance; situations don't. The test of a good situation is that you could film
it.

**Stack constraints that fight each other.** This is the single highest-leverage
move. A social scene that must be written almost entirely in internal monologue.
Sustained physical contact between two people both trying to maintain mental
distance. A comedic voice that has to land genuinely useful advice. When the
constraints all pull the same way the prompt is easy; when they pull against
each other the writer has to find a solution, and solutions are where the
interesting writing lives.

**Fence off the obvious take.** Name the reflex answer and forbid it — a
gladiator story with no combat scene, a Sisyphus story where almost none of the
advice is a boulder metaphor, a chapter that establishes conflict and is not
allowed to resolve it. Go one level deeper than feels necessary: block the
obvious take, then block the clever-second-thought take too. Each fence pushes
the writer past a reflex, and reflexes are exactly what a good prompt is trying
to get underneath.

**Build characters out of contradictions.** "A rogue with a fragile ego, which
needs to be fed by having everyone like him" — charm as need rather than talent,
so the scene has an engine. A character described by attributes alone is inert;
a character whose wants are at odds with themselves generates scenes on their
own.

**Specify the form, numerically when it helps.** POV and tense at minimum.
Composition ratios ("roughly 50% dialogue, 20% internal monologue, 30%
exposition") are a distinctive move of this format and they work — they force
structural choices the writer would otherwise drift past.

**Match scope to the word count.** 1000 words is the default budget, which is a
scene, not an arc. Say so: "the piece should feel like a slice of a larger
story," or "write a chapter in this story." A prompt that implies a beginning,
middle and end in 1000 words guarantees a rushed, summarising piece — you've
prescribed the failure.

**Withhold the ending.** Set up the situation and hand over the aftermath.
"They are then left to negotiate the fallout and attempt to salvage (or perhaps
sabotage) the remainder of the date" specifies the pressure and refuses the
outcome. If you write the ending into the prompt, all that's left is
transcription.

**Anchor style by author sparingly.** "In the style of Terry Pratchett",
"(Author style: Asimov)" work as compression — a lot of tonal instruction in
three words. Overused they invite pastiche, so reach for them when the register
is genuinely hard to describe otherwise.

### What makes a bad one

- **Evocative but empty** — "write about the architecture of memory." Nothing to
  hold onto, so every writer produces the same lyrical fog.
- **A plot summary in disguise** — every beat specified, nothing to invent. Ask
  yourself whether three good writers would produce three genuinely different
  pieces from it. If not, you've over-specified.
- **Constraints that all agree** — a moody noir prompt asking for moody noir
  atmosphere in a moody noir register. No friction, nothing to solve.
- **An arc crammed into a scene budget.** See scope, above.

## Seed modifiers

Ten per prompt. Each one gets substituted into `<SEED>` for a separate run, so
one prompt yields ten pieces — that's how the benchmark gets variance data out
of a small prompt set, and it's why the modifiers have specific properties:

**Concrete and small.** "A single torch flickers as the only light source,
casting dancing shadows on the crumbling walls." "The restaurant's WiFi password
is visibly taped to the counter." A prop, a sensory condition, a physical detail
— something the writer weaves in, not something they have to build around.

**Orthogonal to the plot.** Any modifier should slot into any reasonable
interpretation of the prompt without breaking it. The test they impose is *can
you absorb an arbitrary specific into a piece you'd already planned* — which is
a real skill, and a real failure mode when a writer bolts the detail on in one
sentence and forgets it.

**Not plot instructions.** "The date turns out to be a police officer" changes
the story; that's a different prompt, not a modifier. Keep them at the level of
texture, atmosphere, prop, or habit.

**Varied in kind across the ten.** Mix environmental conditions, objects,
character tics, small incidents, sensory anchors. Ten variations on lighting is
ten near-identical runs.

**Compatible with the prompt's own constraints.** A modifier that requires a
flashback in a piece specified as present-tense-single-scene is a contradiction,
and the writer will resolve it by ignoring one of you.

## Output

Default to readable markdown — one block per prompt, seed modifiers listed
beneath:

```markdown
## 1. The Lighthouse Keeper
*epistolary*

> The Lighthouse Keeper
>
> Epistolary Narrative: Write a story told entirely through...
> ... Write naturally and without cliches. <SEED> 1000 words.

**Seed modifiers**
1. Mention a specific landmark or geographical feature near the lighthouse.
2. ...
```

If the prompts are destined for an actual benchmark run — or the user asks for
JSON, a file, or something machine-readable — emit the bench's own schema so it
drops straight into `data/`, keyed by prompt number as a string:

```json
{
  "1": {
    "category": "historical fiction",
    "title": "Gladiator",
    "writing_prompt": "Historical Fiction: Write a scene ... <SEED> First person, past tense, 1000 words.",
    "seed_modifiers": ["...", "..."]
  }
}
```

## Working with the request

Ask only what you can't reasonably infer. How many, and any genre or tone they
want, is usually enough; if they've given you a seed idea, mine it for the
concrete situation rather than asking them to supply one. For a varied batch,
spread across categories — `references/exemplars.md` lists the 32-prompt set's
full category spread, which is a good sampling frame.

Ten seed modifiers per prompt is the benchmark standard and worth keeping if the
prompts are for a real run. For a human writer who just wants something to write,
three or four is friendlier, and it's fine to say that's what you did.

Before handing anything over, run each prompt against these:

- Could three good writers take this somewhere genuinely different? *(No means
  over-specified.)*
- Is there a constraint that makes the laziest version impossible?
- Does the scope actually fit the word count?
- Are POV, tense, and length stated?
- Would the piece still work with any one of the ten modifiers dropped in?

A prompt that fails the first two is a writing exercise, not a test — sometimes
that's what was wanted, but say so rather than letting it pass as the real thing.
