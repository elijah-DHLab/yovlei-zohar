#!/usr/bin/env python3
"""
compact-data.py - lossless size reduction of the unit data.

data/units/uNNN.json keeps, for every row, the Word "score" as a list of runs
(sourceScore.runs). The importer writes one run per tab and per space, so a line
of 20 words becomes ~100 runs that all carry the same formatting. This script
merges neighbouring runs that have identical formatting into a single run.
The reader concatenates run text before it analyses it, so nothing changes in
what is shown; footnote markers, page breaks and line breaks are never merged.

Usage:  python scripts/compact-data.py            (rewrites data/units in place)
"""
import glob, json, os, sys

SPECIAL = ("footnoteRef", "isFootnoteMarker", "pageBreak", "lineBreak", "footnoteText")


def fmt_key(run):
    return tuple(sorted((k, repr(v)) for k, v in run.items() if k != "text"))


def merge_runs(runs):
    out = []
    last_key = None
    for run in runs:
        plain = not any(k in run for k in SPECIAL)
        key = fmt_key(run) if plain else None
        if out and plain and last_key is not None and key == last_key:
            out[-1]["text"] = out[-1].get("text", "") + run.get("text", "")
            continue
        out.append(dict(run))
        last_key = key
    return out


def main(root="data/units"):
    before = after = 0
    for path in sorted(glob.glob(os.path.join(root, "u*.json"))):
        with open(path, encoding="utf-8") as fh:
            raw = fh.read()
        before += len(raw.encode("utf-8"))
        unit = json.loads(raw)
        for block in unit.get("alignmentBlocks", []):
            for row in block.get("rows", []):
                score = row.get("sourceScore")
                if score and isinstance(score.get("runs"), list):
                    score["runs"] = merge_runs(score["runs"])
        text = json.dumps(unit, ensure_ascii=False, separators=(",", ":"))
        after += len(text.encode("utf-8"))
        with open(path, "w", encoding="utf-8", newline="") as fh:
            fh.write(text)
    print(f"units: {before / 1e6:.1f} MB -> {after / 1e6:.1f} MB")


if __name__ == "__main__":
    main(*sys.argv[1:])
