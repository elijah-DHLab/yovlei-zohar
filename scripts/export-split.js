#!/usr/bin/env node
/*
 * export-split.js
 * Converts the single large synoptic JSON (data/shemot.synoptic.json, ~184MB)
 * into a compact "split" dataset that is small enough for Git / GitHub Pages:
 *
 *   data/index.json            edition info, witnesses and per-unit metadata
 *   data/units/u001.json ...   the alignment blocks of one unit each
 *
 * The app loads index.json first and fetches a unit file only when that unit is opened.
 * Nothing the viewer reads is lost: only default-valued fields (false flags, empty
 * row styles, empty gap reasons) are left out and pretty-printing is dropped.
 *
 * Usage:  node scripts/export-split.js --input data/shemot.synoptic.json --output data
 */
const fs = require("fs");
const path = require("path");

const args = process.argv.slice(2);
const getArg = (name, fallback) => {
  const i = args.indexOf("--" + name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const input = path.resolve(getArg("input", "data/shemot.synoptic.json"));
const output = path.resolve(getArg("output", "data"));
const unitsDir = path.join(output, "units");

const FALSY_FLAGS = ["editorialNote", "deletion", "supplied", "unclear"];

function compactToken(token) {
  const out = {};
  for (const [key, value] of Object.entries(token)) {
    if (FALSY_FLAGS.includes(key) && !value) continue;
    out[key] = value;
  }
  return out;
}

function compactRow(row) {
  const out = { witness: row.witness, language: row.language };
  if (row.isPlaceholder) out.isPlaceholder = true;
  if (row.gapReason) out.gapReason = row.gapReason;
  const bg = row.rowStyle && row.rowStyle.backgroundColor;
  if (bg) out.rowStyle = { backgroundColor: bg };
  if (row.tokens && row.tokens.length) out.tokens = row.tokens.map(compactToken);
  return out;
}

function main() {
  if (!fs.existsSync(input)) {
    console.error("Input file not found: " + input);
    process.exit(1);
  }

  const data = JSON.parse(fs.readFileSync(input, "utf8"));
  fs.mkdirSync(unitsDir, { recursive: true });
  for (const file of fs.readdirSync(unitsDir)) {
    if (/^u\d+\.json$/.test(file)) fs.unlinkSync(path.join(unitsDir, file));
  }

  const index = { format: "split-v1" };
  for (const [key, value] of Object.entries(data)) {
    if (key !== "units") index[key] = value;
  }
  index.units = [];

  let totalBytes = 0;
  (data.units || []).forEach((unit, i) => {
    const blocks = (unit.alignmentBlocks || unit.paragraphs || []).map((block) => ({
      alignmentIndex: block.alignmentIndex,
      rows: (block.rows || []).map(compactRow)
    }));
    const fileName = "units/u" + String(i + 1).padStart(3, "0") + ".json";
    const text = JSON.stringify({ alignmentBlocks: blocks });
    fs.writeFileSync(path.join(output, fileName), text, "utf8");
    totalBytes += Buffer.byteLength(text);

    const meta = {};
    for (const [key, value] of Object.entries(unit)) {
      if (key !== "alignmentBlocks" && key !== "paragraphs") meta[key] = value;
    }
    meta.file = fileName;
    meta.blockCount = blocks.length;
    index.units.push(meta);
  });

  fs.writeFileSync(path.join(output, "index.json"), JSON.stringify(index), "utf8");
  console.log(
    "Wrote " + index.units.length + " unit files (" + (totalBytes / 1e6).toFixed(1) + " MB) and index.json to " + output
  );
}

main();
