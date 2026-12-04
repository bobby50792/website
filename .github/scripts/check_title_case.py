"""Warn about headings and names in content/notes that are not in Title Case.

Usage: python3 .github/scripts/check_title_case.py

Checks headings (## and below), theorem-block names, callout titles, page
titles, and the notes sidebar in _quarto.yml. The rules:

- Capitalize the first and last word, and the first word after ":", "(" or a dash.
- Otherwise lowercase articles, coordinating conjunctions, and prepositions of
  four letters or fewer. Capitalize everything else, including longer
  prepositions (Under, Between) and short verbs (Is, Be).
- In a hyphenated compound, capitalize each part except inner minor words
  (Out-of-Distribution).
- A word followed by math is not the last word ("Distance on $\\mathbb R^m$").
- Words that start with math, a digit or a Greek letter, single-letter
  variables, and words with inner capitals (PointNet) are left alone.

It only warns: it always exits 0. In GitHub Actions the warnings are shown
as annotations on the changed files.
"""

import os
import re
import sys
from pathlib import Path

NOTES = Path("content/notes")
MINOR = {
    "a", "an", "the",
    "and", "but", "or", "nor", "for", "so", "yet",
    "as", "at", "by", "from", "in", "into", "of", "off", "on", "onto", "out",
    "over", "per", "to", "up", "upon", "via", "with", "near", "down", "vs", "vs.",
    "like", "than", "past", "till", "amid", "atop",
}
# Also adverbs or adjectives often enough ("Speeding Up", "Monotone Onto Functions")
# that either case is accepted.
EITHER = {"up", "out", "off", "onto", "so", "yet", "down"}
# Lowercase words that are names, operators or abbreviations.
KEEP = {
    "de", "van", "von", "der", "den", "du", "di", "la", "le", "et", "al", "al.",
    "e.g.", "i.e.", "etc.", "iff", "th",
    "limsup", "liminf", "sup", "inf", "max", "min", "argmax", "argmin",
    "log", "ln", "exp", "sin", "cos", "tan", "det", "tr", "mod", "dim", "span",
}
# Established names kept as written, even where the rules would change them.
NAMES = ["As-Rigid-As-Possible", "Near Neighbor"]
DASHES = {"—", "–", "-"}
MATH = "\x00"

FENCE = re.compile(r"^\s*(```|~~~)")
HEADING = re.compile(r"^(#{2,6})\s+(.*?)\s*(\{[^}]*\})?\s*$")
BLOCK_NAME = re.compile(r'^\s*:{3,}\s*\{#[a-z]+-[^}]*?\bname="((?:[^"\\]|\\.)*)"')
CALLOUT_TITLE = re.compile(r'^\s*:{3,}\s*\{[^}]*\.callout[^}]*?\btitle="((?:[^"\\]|\\.)*)"')
PAGE_TITLE = re.compile(r'^title:\s*"?(.*?)"?\s*$')
SIDEBAR = re.compile(r'^\s*-?\s*(?:text|section):\s*"(.*)"\s*$')


def normalize(text):
    """Replace math and code with a marker; keep only the text of links and emphasis."""
    for name in NAMES:
        text = text.replace(name, name.upper())  # inner capitals: skipped below
    text = re.sub(r"\$\$.*?\$\$|\$[^$]+\$|`[^`]*`", f" {MATH} ", text)
    text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"\[([^\]]*)\]\{[^}]*\}", r"\1", text)
    text = re.sub(r"[*_]{1,2}(?=\S)|(?<=\S)[*_]{1,2}", "", text)
    # Math directly before a hyphen ("$n$-th") stays attached to the word.
    text = re.sub(rf" {MATH} -", f"{MATH}-", text)
    return text


def capitalized(word):
    return word[:1].isupper()


def skip(word):
    return (
        not re.match(r"[A-Za-zÀ-ɏ]", word)  # math, digits, Greek, symbols like ℓ
        or (len(word) == 1 and word != "a")
        or any(c.isupper() for c in word[1:])
        or word.lower() in KEEP
    )


def problems(text):
    """Return (word, expected) pairs for words that break the rules."""
    tokens = normalize(text).split()
    words = []  # (core, starts_clause)
    starts = True
    for token in tokens:
        if token in DASHES:
            starts = True
            continue
        if token == MATH:
            words.append((MATH, False))
            starts = False
            continue
        lead = token.startswith(("(", "“", '"', "‘"))
        core = token.strip("()\"'“”‘’[].,;!?")
        if token.endswith("?") or token.endswith("!"):
            core = core.rstrip("?!")
        words.append((core, starts or lead))
        starts = token.endswith(":")
    last = len(words) - 1
    while last >= 0 and not words[last][0]:
        last -= 1

    found = []
    for i, (word, starts) in enumerate(words):
        if not word or word == MATH:
            continue
        is_last = i == last
        for j, part in enumerate(re.split(r"(?<=.)-(?=.)", word)):
            if not part or MATH in part or skip(part):
                continue
            if j > 0 and MATH in word.split("-")[j - 1]:
                continue
            lower = part.lower()
            edge = j == 0 and (i == 0 or starts or is_last)
            if j > 0 and is_last and part == word.split("-")[-1]:
                edge = True
            if edge or lower not in MINOR:
                if not capitalized(part):
                    found.append((part, part[:1].upper() + part[1:]))
            elif capitalized(part) and lower not in EITHER:
                found.append((part, lower))
    return found


def sources():
    """Yield (path, line number, kind, text) for everything that should be in Title Case."""
    for path in sorted(NOTES.rglob("*.qmd")):
        if path.name == "results.qmd":
            continue
        in_code = in_meta = False
        for n, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
            if n == 1 and line == "---":
                in_meta = True
                continue
            if in_meta:
                if line == "---":
                    in_meta = False
                elif match := PAGE_TITLE.match(line):
                    yield path, n, "page title", match.group(1)
                continue
            if FENCE.match(line):
                in_code = not in_code
                continue
            if in_code:
                continue
            if match := HEADING.match(line):
                yield path, n, "heading", match.group(2)
            elif match := BLOCK_NAME.match(line):
                yield path, n, "block name", match.group(1)
            elif match := CALLOUT_TITLE.match(line):
                yield path, n, "callout title", match.group(1)
    config = Path("_quarto.yml")
    in_notes = False
    for n, line in enumerate(config.read_text(encoding="utf-8").splitlines(), 1):
        if re.match(r"\s*- id: notes\s*$", line):
            in_notes = True
        elif in_notes and re.match(r"\S", line):
            in_notes = False
        if in_notes and (match := SIDEBAR.match(line)):
            yield config, n, "sidebar entry", match.group(1)


def main():
    github = os.environ.get("GITHUB_ACTIONS") == "true"
    count = 0
    for path, line, kind, text in sources():
        for word, expected in problems(text):
            count += 1
            message = f'{kind} "{text}": "{word}" should be "{expected}"'
            if github:
                print(f"::warning file={path},line={line},title=Title Case::{message}")
            else:
                print(f"{path}:{line}: {message}")
    print(f"{count} Title Case warning(s).", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
