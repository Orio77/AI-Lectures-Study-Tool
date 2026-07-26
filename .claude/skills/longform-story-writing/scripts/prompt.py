#!/usr/bin/env python3
"""Emit the exact prompt text for one step of the longform pipeline.

The point of this script is fidelity. The pipeline's power comes from the
prompts being sent verbatim -- paraphrasing them ("now write chapter 3, keep
it tight") collapses the effect, because the wording is doing specific work
(see SKILL.md). Rather than retyping templates and substituting placeholders
by hand, print the step you need and paste the output.

Usage:
    python3 prompt.py 1 --prompt-file seed.txt      # planning step 1
    python3 prompt.py 3                             # planning step 3
    python3 prompt.py 7 --chapters 8                # chapter 2 of 8
    python3 prompt.py --list --chapters 8           # what each step is
"""

import argparse
import sys
from pathlib import Path

PROMPTS_DIR = Path(__file__).resolve().parent.parent / "assets" / "prompts"
NUM_PLANNING_STEPS = 5

STEP_LABELS = {
    1: "Brainstorm + Reflection",
    2: "Intention + Chapter Planning",
    3: "Humanlike-writing critique",
    4: "Final plan",
    5: "Character profiles",
}


def read(name):
    path = PROMPTS_DIR / name
    if not path.exists():
        sys.exit(f"error: missing template {path}")
    return path.read_text(encoding="utf-8").rstrip("\n")


def build(step, chapters, writing_prompt):
    total = NUM_PLANNING_STEPS + chapters
    if not 1 <= step <= total:
        sys.exit(f"error: step must be 1..{total} for a {chapters}-chapter run")

    if step <= NUM_PLANNING_STEPS:
        text = read(f"prompt{step}.txt")
        if "{writing_prompt}" in text:
            if writing_prompt is None:
                sys.exit(
                    "error: step 1 embeds the story premise; pass --prompt "
                    "or --prompt-file"
                )
            text = text.replace("{writing_prompt}", writing_prompt.strip())
        return text.replace("{n_chapters}", str(chapters))

    chapter_number = step - NUM_PLANNING_STEPS
    if chapter_number == 1:
        # The first chapter gets its own template: it is the handoff from
        # planning to prose, so it says "follow your plan" and suppresses
        # the preamble models like to write before a first chapter.
        return read("prompt_chapter_first.txt")
    if chapter_number == chapters:
        return read("prompt_chapter_last.txt").format(chapter_number=chapter_number)
    return read("prompt_chapter_intermediate.txt").format(chapter_number=chapter_number)


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("step", nargs="?", type=int, help="step number, 1..5+chapters")
    ap.add_argument("--chapters", type=int, default=8,
                    help="chapter count for the run (default: 8, as on the bench)")
    ap.add_argument("--prompt", help="the story premise, for step 1")
    ap.add_argument("--prompt-file", type=Path,
                    help="file holding the story premise, for step 1")
    ap.add_argument("--list", action="store_true",
                    help="list every step in the run without printing prompt bodies")
    args = ap.parse_args()

    if args.chapters < 1:
        sys.exit("error: --chapters must be at least 1")

    if args.list:
        total = NUM_PLANNING_STEPS + args.chapters
        for s in range(1, total + 1):
            if s <= NUM_PLANNING_STEPS:
                label = STEP_LABELS[s]
            else:
                label = f"Chapter {s - NUM_PLANNING_STEPS} (~1000 words)"
            print(f"{s:2d}/{total}  {label}")
        return

    if args.step is None:
        ap.error("give a step number, or use --list")

    writing_prompt = args.prompt
    if args.prompt_file:
        if not args.prompt_file.exists():
            sys.exit(f"error: no such file {args.prompt_file}")
        writing_prompt = args.prompt_file.read_text(encoding="utf-8")

    print(build(args.step, args.chapters, writing_prompt))


if __name__ == "__main__":
    main()
