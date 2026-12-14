#!/usr/bin/env node

const fs = require("node:fs/promises");
const path = require("node:path");
const JSZip = require("jszip");
const minimist = require("minimist");
const { XMLParser } = require("fast-xml-parser");

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "",
  removeNSPrefix: true,
  textNodeName: "#text"
});

const highlightToHex = {
  yellow: "FFF59D",
  cyan: "BFEFFF",
  lightGray: "E2E2E2",
  magenta: "EAC8FF",
  darkYellow: "E7D176",
  green: "CDE8A5"
};

const args = minimist(process.argv.slice(2), {
  string: ["input", "output"],
  default: {
    input: "../converted-docx",
    output: "data/shemot.synoptic.json"
  }
});

async function main() {
  const inputDir = path.resolve(process.cwd(), args.input);
  const outputPath = path.resolve(process.cwd(), args.output);

  const files = await fs.readdir(inputDir);
  const docxFiles = files
    .filter((file) => file.toLowerCase().endsWith(".docx"))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));

  if (!docxFiles.length) {
    throw new Error(`No DOCX files found in: ${inputDir}`);
  }

  const dataset = {
    edition: {
      title: "Yovlei Zohar",
      parasha: "Shemot",
      mode: "synoptic-online",
      baseOrder: "Mantua print",
      methodology: {
        alignmentUnit: "alignment-block",
        note: "Blocks are inferred from witness cycles and textual continuity."
      },
      bibliographicSections: [
        { id: "A", paragraphRange: { start: 1, end: 45 } },
        { id: "B", paragraphRange: { start: 67, end: 95 } },
        { id: "C", paragraphRange: { start: 96, end: 174 } },
        { id: "D", paragraphRange: { start: 175, end: 256 } },
        { id: "I" },
        { id: "II" },
        { id: "III" },
        { id: "IV" },
        { id: "V" }
      ],
      implementedFeatures: [
        "unit-introductions",
        "footnotes",
        "witness-tooltip-metadata",
        "source-color-preservation",
        "continuous-reading-mode",
        "in-unit-search",
        "witness-selection-controls",
        "tei-xml-export",
        "horizontal-block-navigation",
        "automatic-block-detection",
        "base-witness-compare",
        "edition-map-tab",
        "deep-link-state"
      ],
      researchReferences: [
        "TEI P5 Critical Apparatus chapter",
        "TEI Publisher scholarly edition patterns",
        "Codex Sinaiticus-style witness-oriented navigation"
      ]
    },
    witnesses: [],
    units: [],
    diagnostics: [],
    notes: [
      "Auto-generated from DOCX imports.",
      "Introductions and version notes are separated before synoptic rows begin."
    ]
  };

  // Manual catalog overrides for witnesses whose DOCX catalog lines are in an old
  // two-cell table format (siglum and description in separate cells) or that lack
  // a dedicated catalog entry. Based on DOCX source data analysis.
  const MANUAL_WITNESS_CATALOG = {
    CT:  { city: "קיימברידג' טריניטי קולג'",        fullName: "קיימברידג' טריניטי קולג'" },
    N:   { city: "ניו יורק ביה\"ל",                 fullName: "ניו יורק ביה\"ל" },
    N41: { city: "ניו יורק ביה\"ל 1930",            fullName: "ניו יורק ביה\"ל 1930" },
    N45: { city: "ניו יורק ביה\"ל 2064",            fullName: "ניו יורק ביה\"ל 2064" },
    N47: { city: "ניו יורק ביה\"ל 2076",            fullName: "ניו יורק ביה\"ל 2076" },
    N56: { city: "ניו יורק ביה\"ל 5537",            fullName: "ניו יורק ביה\"ל 5537" },
    O:   { city: "אוקספורד בודלי 2514",             fullName: "אוקספורד בודלי 2514" },
    O3:  { city: "אוקספורד בודלי 1884",             fullName: "אוקספורד בודלי 1884" },
    O17: { city: "אוקספורד בודלי 2514",             fullName: "אוקספורד בודלי 2514" },
    R:   { city: "מינכן 219",                       fullName: "מינכן 219" },
    V16: { city: "וטיקן ניאופיטי 23",               fullName: "וטיקן ניאופיטי 23" },
    Z:   { city: "מוסקבה",                          fullName: "מוסקבה" },
  };

  const witnessCatalog = new Map();
  // Seed manual entries first so they can be overridden by richer DOCX data if found
  for (const [siglum, data] of Object.entries(MANUAL_WITNESS_CATALOG)) {
    witnessCatalog.set(siglum, { siglum, kind: "manuscript", shelfmark: "", family: "unclassified", ...data });
  }

  let fallbackUnitId = 1;

  for (const fileName of docxFiles) {
    const fullPath = path.join(inputDir, fileName);
    const { entries, footnotes } = await readDocxDocument(fullPath);

    seedWitnessCatalog(entries, witnessCatalog);

    const parseResult = parseSynopticEntries(entries, {
      fileName,
      startUnitId: fallbackUnitId,
      witnessCatalog,
      footnotes
    });

    for (const witness of parseResult.discoveredWitnesses) {
      upsertWitness(witnessCatalog, witness);
    }

    dataset.units.push(...parseResult.units);
    fallbackUnitId = parseResult.nextUnitId;

    dataset.diagnostics.push(
      `${fileName}: ${parseResult.units.length} units, ${parseResult.rowCount} witness rows, ${parseResult.alignmentBlockCount} blocks, ${parseResult.introLineCount} intro lines.`
    );
  }

  dataset.units = mergeDuplicateUnits(dataset.units);

  const usedWitnesses = collectUsedWitnesses(dataset.units);
  dataset.witnesses = Array.from(witnessCatalog.values())
    .filter((witness) => usedWitnesses.has(witness.siglum))
    .sort((a, b) => {
      // Letter-prefix sigla first (scholarly convention), digit-prefix sigla last
      const aDigit = /^\d/.test(a.siglum);
      const bDigit = /^\d/.test(b.siglum);
      if (aDigit !== bDigit) return aDigit ? 1 : -1;
      return a.siglum.localeCompare(b.siglum, undefined, { numeric: true, sensitivity: "base" });
    });

  dataset.units = dataset.units
    .filter((unit) => (unit.alignmentBlocks || []).length > 0 || (unit.introduction || []).length > 0)
    .sort((a, b) => {
      const nA = Number(a.id) || Number.MAX_SAFE_INTEGER;
      const nB = Number(b.id) || Number.MAX_SAFE_INTEGER;
      if (nA !== nB) {
        return nA - nB;
      }
      return String(a.segmentLabel || "").localeCompare(String(b.segmentLabel || ""), "he");
    });

  dataset.diagnostics.push(`Imported ${docxFiles.length} DOCX files.`);
  dataset.diagnostics.push(`Generated ${dataset.units.length} units.`);
  dataset.diagnostics.push(`Catalogued ${dataset.witnesses.length} witnesses.`);

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, JSON.stringify(dataset, null, 2), "utf8");

  console.log(`Wrote synoptic dataset to: ${outputPath}`);
}

async function readDocxDocument(docxPath) {
  const buffer = await fs.readFile(docxPath);
  const zip = await JSZip.loadAsync(buffer);

  const documentXml = await readZipText(zip, "word/document.xml");
  if (!documentXml) {
    return { entries: [], footnotes: new Map() };
  }

  const footnotes = await readFootnotes(zip);
  const doc = parser.parse(documentXml);
  const body = doc?.document?.body;
  const rawParagraphs = toArray(body?.p);

  const entries = rawParagraphs.map((paragraph, index) => {
    const paragraphBg = extractParagraphBg(paragraph);
    const tokens = extractParagraphTokens(paragraph, footnotes, paragraphBg);
    const text = collapseTokenText(tokens);
    const style = paragraph?.pPr?.pStyle?.val || "";

    return {
      index,
      text,
      style,
      paragraphBg,
      tokens
    };
  });

  return { entries, footnotes };
}

async function readFootnotes(zip) {
  const footnoteXml = await readZipText(zip, "word/footnotes.xml");
  const map = new Map();

  if (!footnoteXml) {
    return map;
  }

  const footDoc = parser.parse(footnoteXml);
  const rawFootnotes = toArray(footDoc?.footnotes?.footnote);

  for (const footnote of rawFootnotes) {
    const id = String(footnote?.id || "");
    const type = String(footnote?.type || "");
    if (!id || type) {
      continue;
    }

    const paragraphs = toArray(footnote?.p);
    const text = paragraphs
      .map((paragraph) => collapseTokenText(extractParagraphTokens(paragraph, new Map(), "")))
      .filter(Boolean)
      .join("\n");

    if (text) {
      map.set(id, text);
    }
  }

  return map;
}

async function readZipText(zip, entryPath) {
  const entry = zip.file(entryPath);
  if (!entry) {
    return "";
  }

  return entry.async("text");
}

function parseSynopticEntries(entries, context) {
  const units = [];
  const discoveredWitnesses = [];
  const knownSigla = new Set(context.witnessCatalog.keys());

  let fallbackUnitId = context.startUnitId;
  let rowCount = 0;
  let alignmentBlockCount = 0;
  let introLineCount = 0;

  let inWitnessLegend = false;
  let currentUnit = null;
  let currentBlock = null;
  let previousWasRow = false;

  const ensureUnit = () => {
    if (currentUnit) {
      return currentUnit;
    }

    currentUnit = buildUnit({
      id: fallbackUnitId,
      unitLabel: String(fallbackUnitId),
      title: deriveUnitTitle(context.fileName, fallbackUnitId),
      segmentLabel: "",
      sourceFile: context.fileName
    });
    fallbackUnitId += 1;
    return currentUnit;
  };

  const addWitness = (witness) => {
    if (!knownSigla.has(witness.siglum)) {
      knownSigla.add(witness.siglum);
      discoveredWitnesses.push(witness);
    }
  };

  const nextAlignmentIndex = () => {
    const unit = ensureUnit();
    return (unit.alignmentBlocks?.length || 0) + 1;
  };

  const closeBlock = () => {
    if (!currentBlock || !currentBlock.rows.length) {
      currentBlock = null;
      return;
    }

    currentBlock.rows = currentBlock.rows
      .map((row) => ({ ...row, tokens: compactTokenSpaces(row.tokens || []) }))
      .filter((row) => row.tokens.length > 0);

    if (currentBlock.rows.length) {
      ensureUnit().alignmentBlocks.push({
        alignmentIndex: currentBlock.alignmentIndex,
        rows: currentBlock.rows
      });
      alignmentBlockCount += 1;
    }

    currentBlock = null;
  };

  const closeUnit = () => {
    closeBlock();
    if (!currentUnit) {
      return;
    }

    currentUnit.witnessLegend = dedupeWitnessLegend(currentUnit.witnessLegend);

    const used = new Set();
    for (const block of currentUnit.alignmentBlocks || []) {
      for (const row of block.rows || []) {
        if (row.witness) {
          used.add(row.witness);
        }
      }
    }
    for (const witness of currentUnit.witnessLegend || []) {
      if (witness.siglum) {
        used.add(witness.siglum);
      }
    }

    currentUnit.witnessesUsed = Array.from(used);
    delete currentUnit._introSet;
    delete currentUnit._versionSet;

    if (currentUnit.alignmentBlocks.length || currentUnit.introduction.length) {
      units.push(currentUnit);
    }

    currentUnit = null;
  };

  for (const entry of entries) {
    const line = normalizeLine(entry.text);

    if (!line) {
      if (previousWasRow) {
        closeBlock();
      }
      previousWasRow = false;
      inWitnessLegend = false;
      continue;
    }

    const headingInfo = parseHeading(line, entry.style);
    if (headingInfo.isUnitStart) {
      closeUnit();

      let resolvedId = headingInfo.unitNumber;
      if (!Number.isFinite(resolvedId) || resolvedId <= 0) {
        resolvedId = fallbackUnitId;
        fallbackUnitId += 1;
      } else {
        fallbackUnitId = Math.max(fallbackUnitId, resolvedId + 1);
      }

      currentUnit = buildUnit({
        id: resolvedId,
        unitLabel: headingInfo.unitLabel || String(resolvedId),
        title: headingInfo.title || deriveUnitTitle(context.fileName, resolvedId),
        segmentLabel: headingInfo.segmentLabel || "",
        titleMarkers: headingInfo.markers,
        sourceFile: context.fileName
      });

      previousWasRow = false;
      inWitnessLegend = false;
      continue;
    }

    const rangeTitle = parseRangeTitle(line);
    if (rangeTitle) {
      const unit = ensureUnit();
      unit.title = rangeTitle.title;
      unit.titleRange = rangeTitle.range;
      previousWasRow = false;
      inWitnessLegend = false;
      continue;
    }

    if (/עדי\s*הנוסח/.test(line)) {
      inWitnessLegend = true;
      previousWasRow = false;
      continue;
    }

    if (inWitnessLegend) {
      const witness = parseWitnessLegendLine(line);
      if (witness) {
        ensureUnit().witnessLegend.push(witness);
        addWitness(witness);
        previousWasRow = false;
        continue;
      }

      if (/^[\[A-Za-z]/.test(line)) {
        inWitnessLegend = false;
      } else {
        continue;
      }
    }

    const witnessSiglum = detectWitnessSiglum(line, knownSigla);
    if (witnessSiglum) {
      addWitness(buildUnknownWitness(witnessSiglum));
      ensureUnit().hasSynopticRows = true;

      if (!currentBlock) {
        currentBlock = {
          alignmentIndex: nextAlignmentIndex(),
          firstWitness: witnessSiglum,
          rows: []
        };
      }

      const rowTokens = stripLeadingSiglumFromTokens(entry.tokens, witnessSiglum);
      if (!rowTokens.length) {
        previousWasRow = true;
        continue;
      }

      const existingIndex = currentBlock.rows.findIndex((row) => row.witness === witnessSiglum);
      if (existingIndex !== -1) {
        const expectedWitnesses = Math.max(currentUnit?.witnessLegend?.length || 0, currentBlock.rows.length, 3);
        const minRowsForNewBlock = Math.max(3, Math.floor(expectedWitnesses * 0.55));
        const lastWitness = currentBlock.rows[currentBlock.rows.length - 1]?.witness || "";

        if (witnessSiglum === currentBlock.firstWitness && currentBlock.rows.length >= minRowsForNewBlock) {
          closeBlock();
          currentBlock = {
            alignmentIndex: nextAlignmentIndex(),
            firstWitness: witnessSiglum,
            rows: []
          };

          currentBlock.rows.push(buildRow(witnessSiglum, rowTokens, entry));
          rowCount += 1;
        } else {
          const existingRow = currentBlock.rows[existingIndex];
          if (lastWitness === witnessSiglum) {
            existingRow.tokens.push(...rowTokens);
          } else {
            existingRow.tokens.push({ text: " ", lang: "unknown" }, ...rowTokens);
          }
        }
      } else {
        currentBlock.rows.push(buildRow(witnessSiglum, rowTokens, entry));
        rowCount += 1;
      }

      previousWasRow = true;
      continue;
    }

    if (previousWasRow) {
      closeBlock();
    }
    previousWasRow = false;

    const activeUnit = currentUnit;
    if (activeUnit && !activeUnit.hasSynopticRows && shouldCaptureIntroductionLine(line) && !isLikelyWitnessRow(line)) {
      const versionNote = parseVersionNote(line);
      if (versionNote) {
        if (!activeUnit._versionSet.has(versionNote)) {
          activeUnit._versionSet.add(versionNote);
          activeUnit.versionNotes.push(versionNote);
        }
        continue;
      }

      if (!activeUnit._introSet.has(line)) {
        activeUnit._introSet.add(line);
        activeUnit.introduction.push({
          text: line,
          style: entry.style,
          backgroundColor: entry.paragraphBg || "",
          tokens: entry.tokens,
          footnotes: collectFootnotes(entry.tokens, context.footnotes)
        });
        introLineCount += 1;
      }
    }
  }

  closeUnit();

  return {
    units,
    discoveredWitnesses,
    rowCount,
    alignmentBlockCount,
    introLineCount,
    nextUnitId: fallbackUnitId
  };
}

function buildUnit({ id, unitLabel, title, segmentLabel, titleMarkers, sourceFile }) {
  return {
    id,
    unitLabel: unitLabel || String(id),
    title: title || "",
    segmentLabel: segmentLabel || "",
    titleMarkers: titleMarkers || { asterisks: 0, flowers: 0 },
    introduction: [],
    versionNotes: [],
    witnessLegend: [],
    alignmentBlocks: [],
    hasSynopticRows: false,
    sourceFile,
    _introSet: new Set(),
    _versionSet: new Set()
  };
}

function buildRow(witnessSiglum, rowTokens, entry) {
  return {
    witness: witnessSiglum,
    language: inferParagraphLanguage(rowTokens),
    isPlaceholder: false,
    gapReason: "",
    rowStyle: {
      backgroundColor: pickRowBackgroundColor(entry, rowTokens)
    },
    tokens: rowTokens
  };
}

function normalizeUnitBlocks(unit) {
  const witnessSeed = [
    ...(unit.witnessLegend || []),
    ...(unit.witnessesUsed || []).map((siglum) => ({ siglum }))
  ];

  for (const rawBlock of unit.alignmentBlocks || []) {
    for (const row of rawBlock.rows || []) {
      if (row?.witness) {
        witnessSeed.push({ siglum: row.witness });
      }
    }
  }

  const witnessOrder = dedupeWitnessLegend(witnessSeed).map((witness) => witness.siglum);

  const output = [];
  let index = 1;

  for (const rawBlock of unit.alignmentBlocks || []) {
    const rowMap = new Map();

    for (const row of rawBlock.rows || []) {
      const rowKey = row.witness;
      if (!rowKey) {
        continue;
      }

      if (!rowMap.has(rowKey)) {
        rowMap.set(rowKey, {
          witness: row.witness,
          language: row.language || "unknown",
          rowStyle: row.rowStyle || {},
          tokens: [],
          isPlaceholder: false,
          gapReason: ""
        });
      }

      const target = rowMap.get(rowKey);
      target.tokens.push(...(row.tokens || []));
      if (row.rowStyle?.backgroundColor && !target.rowStyle?.backgroundColor) {
        target.rowStyle.backgroundColor = row.rowStyle.backgroundColor;
      }
    }

    for (const siglum of witnessOrder) {
      if (!rowMap.has(siglum)) {
        rowMap.set(siglum, {
          witness: siglum,
          language: "unknown",
          rowStyle: {},
          tokens: [],
          isPlaceholder: true,
          gapReason: "no-aligned-text"
        });
      }
    }

    const rows = [];
    for (const siglum of witnessOrder) {
      const row = rowMap.get(siglum);
      const placeholder = isPlaceholderRowTokens(row.tokens);
      if (placeholder.isPlaceholder) {
        row.isPlaceholder = true;
        row.gapReason = row.gapReason || "placeholder-dash";
        row.tokens = placeholder.markerTokens;
      }
      row.tokens = compactTokenSpaces(row.tokens || []);
      rows.push(row);
    }

    output.push({ alignmentIndex: index++, rows });
  }

  const normalized = shouldCoalesceUnitPairs(output) ? coalesceUnitBlockPairs(output) : output;

  return normalized.map((block, idx) => ({
    ...block,
    alignmentIndex: idx + 1
  }));
}

function shouldCoalesceUnitPairs(blocks) {
  if (!Array.isArray(blocks) || blocks.length < 6) {
    return false;
  }

  let inspected = 0;
  let candidatePairs = 0;

  for (let i = 0; i < blocks.length - 1; i++) {
    const firstSet = getNonPlaceholderWitnessSet(blocks[i]);
    const secondSet = getNonPlaceholderWitnessSet(blocks[i + 1]);

    if (!firstSet.size && !secondSet.size) {
      continue;
    }

    inspected += 1;
    if (isPairMergeCandidate(blocks[i], blocks[i + 1])) {
      candidatePairs += 1;
    }
  }

  return inspected >= 4 && candidatePairs / inspected >= 0.45;
}

function getNonPlaceholderWitnessSet(block) {
  const set = new Set();

  for (const row of block?.rows || []) {
    if (!row?.witness || row.isPlaceholder) {
      continue;
    }

    const text = collapseTokenText(row.tokens || []).replace(/\s+/g, "").trim();
    if (text) {
      set.add(row.witness);
    }
  }

  return set;
}

function isPairMergeCandidate(first, second) {
  if (!first || !second) {
    return false;
  }

  const firstSet = getNonPlaceholderWitnessSet(first);
  const secondSet = getNonPlaceholderWitnessSet(second);

  if (!firstSet.size || !secondSet.size) {
    return true;
  }

  let overlap = 0;
  for (const siglum of firstSet) {
    if (secondSet.has(siglum)) {
      overlap += 1;
    }
  }

  const minSize = Math.min(firstSet.size, secondSet.size);
  const overlapLimit = Math.max(1, Math.floor(minSize * 0.2));
  if (overlap > overlapLimit) {
    return false;
  }

  const combinedSize = new Set([...firstSet, ...secondSet]).size;
  return combinedSize > Math.max(firstSet.size, secondSet.size);
}

function coalesceUnitBlockPairs(blocks) {
  const output = [];

  for (let i = 0; i < blocks.length;) {
    const first = blocks[i];
    const second = blocks[i + 1];

    if (second && isPairMergeCandidate(first, second)) {
      output.push(mergeBlockPair(first, second));
      i += 2;
      continue;
    }

    output.push(cloneBlock(first));
    i += 1;
  }

  return output;
}

function mergeBlockPair(first, second) {
  const secondRows = new Map((second?.rows || []).map((row) => [row.witness, row]));
  const rows = [];
  const seen = new Set();

  for (const row of first?.rows || []) {
    const witness = row?.witness;
    const merged = mergeWitnessRows(row, witness ? secondRows.get(witness) : null);
    if (merged?.witness) {
      rows.push(merged);
      seen.add(merged.witness);
    }
  }

  for (const row of second?.rows || []) {
    if (!row?.witness || seen.has(row.witness)) {
      continue;
    }
    rows.push(cloneRow(row));
  }

  return {
    alignmentIndex: Number(first?.alignmentIndex || 1),
    rows
  };
}

function mergeWitnessRows(firstRow, secondRow) {
  const left = cloneRow(firstRow);
  if (!secondRow) {
    return left;
  }

  const right = cloneRow(secondRow);

  if (left.isPlaceholder && !right.isPlaceholder) {
    return right;
  }
  if (!left.isPlaceholder && right.isPlaceholder) {
    return left;
  }

  if (left.isPlaceholder && right.isPlaceholder) {
    return {
      ...left,
      tokens: compactTokenSpaces([...(left.tokens || []), ...(right.tokens || [])]),
      gapReason: left.gapReason || right.gapReason || "no-aligned-text"
    };
  }

  const mergedTokens = [...(left.tokens || [])];
  const rightTokens = right.tokens || [];
  if (mergedTokens.length && rightTokens.length && needsJoinSpace(mergedTokens[mergedTokens.length - 1], rightTokens[0])) {
    mergedTokens.push({ text: " ", lang: "unknown" });
  }
  mergedTokens.push(...rightTokens);

  return {
    ...left,
    isPlaceholder: false,
    gapReason: "",
    rowStyle: {
      ...(left.rowStyle || {}),
      ...(right.rowStyle || {})
    },
    tokens: compactTokenSpaces(mergedTokens)
  };
}

function needsJoinSpace(leftToken, rightToken) {
  if (!leftToken || !rightToken) {
    return false;
  }

  if (leftToken.lineBreak || leftToken.pageBreak || leftToken.footnoteRef) {
    return false;
  }
  if (rightToken.lineBreak || rightToken.pageBreak || rightToken.footnoteRef) {
    return false;
  }

  const leftText = String(leftToken.text || "");
  const rightText = String(rightToken.text || "");
  if (!leftText || !rightText) {
    return false;
  }

  if (/\s$/.test(leftText) || /^\s/.test(rightText)) {
    return false;
  }

  return true;
}

function cloneBlock(block) {
  return {
    alignmentIndex: Number(block?.alignmentIndex || 0),
    rows: (block?.rows || []).map((row) => cloneRow(row))
  };
}

function cloneRow(row) {
  return {
    ...row,
    rowStyle: { ...(row?.rowStyle || {}) },
    tokens: (row?.tokens || []).map((token) => ({ ...token }))
  };
}

function isPlaceholderRowTokens(tokens) {
  const markerTokens = [];
  const pieces = [];

  for (const token of tokens || []) {
    const text = String(token.text || "");
    if (!text) {
      continue;
    }

    const trimmed = text.trim();
    if (/^\[[^\]]+\]$/.test(trimmed) || token.pageBreak || token.footnoteRef) {
      markerTokens.push(token);
    }

    pieces.push(trimmed);
  }

  const joined = pieces.join(" ");
  const stripped = joined
    .replace(/\[[^\]]*\]/g, "")
    .replace(/[\-|–—_\s\|]+/g, "")
    .trim();

  const hasLetters = /[\u0590-\u05FFA-Za-z0-9]/.test(stripped);
  const hasDash = /[-–—_]{3,}/.test(joined) || /^[-–—_\s\|]+$/.test(joined);
  return {
    isPlaceholder: !hasLetters && hasDash,
    markerTokens
  };
}

function mergeDuplicateUnits(units) {
  const merged = [];
  const byKey = new Map();

  for (const unit of units || []) {
    const key = `${unit.id}::${unit.unitLabel || ""}`;
    if (!byKey.has(key)) {
      byKey.set(key, {
        ...unit,
        introduction: [...(unit.introduction || [])],
        versionNotes: [...(unit.versionNotes || [])],
        witnessLegend: [...(unit.witnessLegend || [])],
        alignmentBlocks: [...(unit.alignmentBlocks || [])],
        witnessesUsed: [...(unit.witnessesUsed || [])]
      });
      merged.push(byKey.get(key));
      continue;
    }

    const target = byKey.get(key);
    target.introduction.push(...(unit.introduction || []));
    target.versionNotes.push(...(unit.versionNotes || []));
    target.witnessLegend.push(...(unit.witnessLegend || []));
    target.alignmentBlocks.push(...(unit.alignmentBlocks || []));
    target.witnessesUsed.push(...(unit.witnessesUsed || []));

    if (!target.titleRange && unit.titleRange) {
      target.titleRange = unit.titleRange;
    }
    if (target.title && unit.title && target.title !== unit.title) {
      target.title = target.title.length >= unit.title.length ? target.title : unit.title;
    }
  }

  for (const unit of merged) {
    unit.witnessLegend = dedupeWitnessLegend(unit.witnessLegend);
    unit.witnessesUsed = Array.from(new Set(unit.witnessesUsed || []));
    unit.versionNotes = dedupeStrings(unit.versionNotes || []);
    unit.introduction = dedupeIntroLines(unit.introduction || []);
    unit.alignmentBlocks = normalizeUnitBlocks(unit);

    const normalizedUsed = [];
    for (const block of unit.alignmentBlocks || []) {
      for (const row of block.rows || []) {
        if (row?.witness && !normalizedUsed.includes(row.witness)) {
          normalizedUsed.push(row.witness);
        }
      }
    }
    unit.witnessesUsed = normalizedUsed;
    unit.witnessLegend = dedupeWitnessLegend([
      ...(unit.witnessLegend || []),
      ...normalizedUsed.map((siglum) => ({ siglum }))
    ]);

    // Build structured version entries for rich display in the UI
    const knownSigla = new Set(unit.witnessesUsed.map((s) => s.toUpperCase()));
    unit.versionEntries = unit.versionNotes
      .map((note) => parseOneVersionNote(note, knownSigla))
      .filter(Boolean);
  }

  return merged.sort((a, b) => Number(a.id) - Number(b.id));
}

function dedupeIntroLines(lines) {
  const seen = new Set();
  const output = [];
  for (const line of lines || []) {
    const text = normalizeLine(line?.text || "");
    if (!text || seen.has(text)) {
      continue;
    }
    seen.add(text);
    output.push(line);
  }
  return output;
}

function dedupeStrings(values) {
  const seen = new Set();
  const out = [];
  for (const value of values || []) {
    const key = normalizeLine(value || "");
    if (!key || seen.has(key)) {
      continue;
    }
    seen.add(key);
    out.push(value);
  }
  return out;
}
function extractParagraphTokens(paragraph, footnotes, paragraphBg) {
  const runs = [...toArray(paragraph?.r), ...toArray(paragraph?.hyperlink).flatMap((h) => toArray(h?.r))];
  const tokens = [];

  for (const run of runs) {
    const rPr = run.rPr || {};
    const textColor = normalizeColor(rPr.color?.val);
    const highlight = normalizeHighlight(rPr.highlight?.val);
    const runShading = normalizeColor(rPr?.shd?.fill || "");
    const tokenBg = normalizeColor(highlightToHex[highlight] || runShading || paragraphBg || "");

    for (const textNode of toArray(run.t)) {
      const text = toText(textNode);
      if (!text) {
        continue;
      }

      tokens.push({
        text,
        lang: inferTokenLanguage(text, textColor),
        editorialNote: highlight === "yellow" || containsEditorialHint(text),
        deletion: false,
        supplied: /\[[^\]]+\]/.test(text),
        unclear: /\{[^\}]*\}/.test(text),
        textColor: textColor || undefined,
        backgroundColor: tokenBg || undefined,
        sourceHighlight: highlight || undefined
      });
    }

    for (const deletedNode of toArray(run.delText)) {
      const text = toText(deletedNode);
      if (!text) {
        continue;
      }

      tokens.push({
        text,
        lang: inferTokenLanguage(text, textColor),
        editorialNote: highlight === "yellow" || containsEditorialHint(text),
        deletion: true,
        supplied: /\[[^\]]+\]/.test(text),
        unclear: /\{[^\}]*\}/.test(text),
        textColor: textColor || undefined,
        backgroundColor: tokenBg || undefined,
        sourceHighlight: highlight || undefined
      });
    }

    for (const marker of toArray(run.footnoteReference)) {
      const id = String(marker?.id || "");
      if (!id) {
        continue;
      }

      tokens.push({
        text: `[fn:${id}]`,
        lang: "unknown",
        footnoteRef: id,
        footnoteText: footnotes.get(id) || "",
        isFootnoteMarker: true,
        textColor: textColor || undefined,
        backgroundColor: tokenBg || undefined
      });
    }

    if (run.tab !== undefined) {
      tokens.push({ text: " ", lang: "unknown" });
    }

    if (run.br) {
      for (const br of toArray(run.br)) {
        if (br?.type === "page") {
          tokens.push({ text: "[pb]", lang: "unknown", pageBreak: "detected" });
        } else {
          tokens.push({ text: "|", lang: "unknown", lineBreak: true });
        }
      }
    }

    if (run.lastRenderedPageBreak !== undefined) {
      tokens.push({ text: "[pb]", lang: "unknown", pageBreak: "detected" });
    }
  }

  return tokens;
}

function shouldCaptureIntroductionLine(line) {
  if (isDashedLine(line)) {
    return false;
  }
  if (/^\[;/.test(line)) {
    return false;
  }
  if (/^עדי\s*הנוסח/.test(line)) {
    return false;
  }
  if (/^מבנה\s+סכמאטי/.test(line)) {
    return false;
  }
  return line.length > 1;
}

function parseVersionNote(line) {
  if (!/גרסה|פתיחתו|כאןמצטרפת/.test(line)) {
    return "";
  }
  return line;
}

function isLikelyWitnessRow(line) {
  return /^\s*[A-Za-z]{1,3}\d{0,2}[\[\-\u0590-\u05FF|]/.test(line);
}

function parseHeading(line, style) {
  const isHeadingStyle = /Heading1/i.test(style || "");
  const unitMatch = line.match(/^\s*יחידה\s*([^\s–-]+)\s*[–-]?\s*(.*)$/);
  if (!isHeadingStyle || !unitMatch) {
    return { isUnitStart: false, markers: { asterisks: 0, flowers: 0 } };
  }

  const rawLabel = String(unitMatch[1] || "").replace(/[^0-9א-ת]/g, "");
  const segmentText = String(unitMatch[2] || "").trim();
  const cleanSegment = segmentText.replace(/\*+/g, "").trim();

  const markers = {
    asterisks: (line.match(/\*/g) || []).length,
    flowers: (line.match(/[\u273F\u2740\u2698]/g) || []).length
  };

  return {
    isUnitStart: true,
    title: cleanSegment || line.trim(),
    segmentLabel: cleanSegment,
    unitLabel: rawLabel || "",
    unitNumber: parseUnitNumber(rawLabel),
    markers
  };
}

function parseRangeTitle(line) {
  const match = line.match(/^\s*§\s*([0-9]*\s*[–-]\s*[0-9]+|[0-9]+)\s*;\s*(.+)$/);
  if (!match) {
    return null;
  }

  return {
    range: match[1].replace(/\s+/g, ""),
    title: match[2].trim()
  };
}

function parseUnitNumber(label) {
  if (!label) {
    return NaN;
  }

  const digits = label.match(/\d+/);
  if (digits) {
    return Number(digits[0]);
  }

  const clean = label.replace(/["'׳״]/g, "");
  const values = {
    א: 1,
    ב: 2,
    ג: 3,
    ד: 4,
    ה: 5,
    ו: 6,
    ז: 7,
    ח: 8,
    ט: 9,
    י: 10,
    כ: 20,
    ך: 20,
    ל: 30,
    מ: 40,
    ם: 40,
    נ: 50,
    ן: 50,
    ס: 60,
    ע: 70,
    פ: 80,
    ף: 80,
    צ: 90,
    ץ: 90,
    ק: 100,
    ר: 200,
    ש: 300,
    ת: 400
  };

  let sum = 0;
  for (const ch of clean) {
    sum += values[ch] || 0;
  }

  return sum > 0 ? sum : NaN;
}

function collectFootnotes(tokens, footnoteMap) {
  const seen = new Set();
  const notes = [];

  for (const token of tokens || []) {
    const id = token.footnoteRef;
    if (!id || seen.has(id)) {
      continue;
    }

    seen.add(id);
    const text = token.footnoteText || footnoteMap.get(id) || "";
    if (text) {
      notes.push({ id, text });
    }
  }

  return notes;
}

function collectUsedWitnesses(units) {
  const used = new Set();
  for (const unit of units || []) {
    for (const block of unit.alignmentBlocks || []) {
      for (const row of block.rows || []) {
        if (row.witness) {
          used.add(row.witness);
        }
      }
    }
  }
  return used;
}

function stripLeadingSiglumFromTokens(tokens, siglum) {
  const cloned = (tokens || []).map((token) => ({ ...token }));
  let consume = siglum.length;

  while (consume > 0 && cloned.length) {
    const first = cloned[0];
    const value = String(first.text || "").replace(/[\u200E\u200F]/g, "");

    if (value.length <= consume) {
      consume -= value.length;
      cloned.shift();
      continue;
    }

    first.text = value.slice(consume);
    consume = 0;
  }

  if (cloned.length) {
    cloned[0].text = String(cloned[0].text || "").replace(/^\s+/, "");
  }

  return cloned.filter((token) => (token.text || "").length > 0 || token.lineBreak || token.pageBreak || token.footnoteRef);
}

function compactTokenSpaces(tokens) {
  const output = [];
  for (const token of tokens || []) {
    if (!output.length) {
      output.push(token);
      continue;
    }

    const prev = output[output.length - 1];
    if (!prev.lineBreak && !prev.pageBreak && !token.lineBreak && !token.pageBreak && !prev.footnoteRef && !token.footnoteRef) {
      const prevText = String(prev.text || "");
      const curText = String(token.text || "");
      if (/^\s+$/.test(prevText) && /^\s+$/.test(curText)) {
        continue;
      }
    }

    output.push(token);
  }
  return output;
}

function seedWitnessCatalog(entries, witnessCatalog) {
  for (const entry of entries) {
    const line = normalizeLine(entry.text);
    if (!line) {
      continue;
    }

    const witness = parseWitnessLegendLine(line);
    if (witness) {
      upsertWitness(witnessCatalog, witness);
    }
  }
}

function parseWitnessLegendLine(line) {
  if (!line.includes(",")) {
    return null;
  }

  const parts = line.split(",").map((part) => part.trim()).filter(Boolean);
  if (parts.length < 2) {
    return null;
  }

  // Try siglum at position 1 (old format: "descriptor, siglum, pages")
  // then position 2 (new format: "city, shelfmark, siglum, pages" with optional "גרסה X:" prefix)
  let sigIdx = -1;
  let siglum = null;
  for (let i = 1; i <= 2; i++) {
    if (!parts[i]) continue;
    const candidate = normalizeSiglum(parts[i]);
    if (isPlausibleSiglum(candidate)) {
      sigIdx = i;
      siglum = candidate;
      break;
    }
  }
  if (sigIdx === -1) {
    return null;
  }

  // Combine all descriptor fields before the siglum
  const rawDescriptor = parts.slice(0, sigIdx).join(", ");

  // Strip version prefix like "גרסה א:", "גרסה ב2:", "גרסהא:" etc.
  const cleanDescriptor = rawDescriptor.replace(/^גרסה[א-ת\dA-Za-z\s]*[:;]?\s*/u, "").trim();

  // Pages (parts[sigIdx+1+]) are unit-specific, so we do NOT put them in the global shelfmark/fullName.
  // Only the manuscript identity goes into the global catalog.
  return {
    siglum,
    kind: cleanDescriptor.includes("דפוס") ? "print" : "manuscript",
    city: cleanDescriptor,
    shelfmark: "",
    fullName: cleanDescriptor || siglum,
    family: "unclassified"
  };
}

// Parse a single version note line into structured data for per-unit display.
// Returns { version, siglum, manuscript, pages } or null if unstructured.
function parseOneVersionNote(line, knownSigla) {
  // Match: "גרסה" + optional space + exactly ONE Hebrew letter + optional ASCII digits
  // (stops before any description text that immediately follows without a separator)
  const vMatch = line.match(/^(גרסה\s*[א-ת]\d*)\s*[:;؛]?\s*(.+)$/u);
  if (!vMatch) return null;

  // Normalize: ensure a space between "גרסה" and the version letter ("גרסהא" → "גרסה א")
  const version = vMatch[1].trim().replace(/^(גרסה)([א-ת])/, "$1 $2");
  const rest = vMatch[2].trim();
  const segments = rest.split(",").map((s) => s.trim()).filter(Boolean);

  // Try to find the siglum: prefer matching a known siglum, fallback to plausible-looking token
  let sigIdx = -1;
  for (let i = 0; i < segments.length; i++) {
    const candidate = segments[i].replace(/\s/g, "").toUpperCase();
    if (knownSigla && knownSigla.has(candidate)) {
      sigIdx = i;
      break;
    }
  }
  if (sigIdx === -1) {
    for (let i = 0; i < segments.length; i++) {
      const candidate = segments[i].replace(/\s/g, "");
      if (isPlausibleSiglum(normalizeSiglum(candidate))) {
        sigIdx = i;
        break;
      }
    }
  }

  if (sigIdx === -1) return { version, text: rest, isStructured: false };

  const siglum = segments[sigIdx].replace(/\s/g, "").toUpperCase();
  const manuscript = segments.slice(0, sigIdx).join(", ");
  const pages = segments.slice(sigIdx + 1).join(", ");

  return { version, siglum, manuscript, pages, isStructured: true };
}

function dedupeWitnessLegend(list) {
  const seen = new Set();
  const output = [];

  for (const witness of list || []) {
    if (!witness?.siglum || seen.has(witness.siglum)) {
      continue;
    }
    seen.add(witness.siglum);
    output.push(witness);
  }

  return output;
}

function detectWitnessSiglum(line, knownSigla) {
  const candidates = Array.from(knownSigla).sort((a, b) => b.length - a.length);
  for (const siglum of candidates) {
    if (startsWithSiglum(line, siglum)) {
      return siglum;
    }
  }

  const fallback = line.match(/^\s*([A-Za-z]{1,3}\d{0,2})(?=[\[\-\u0590-\u05FF|])/);
  if (!fallback) {
    return "";
  }

  const candidate = normalizeSiglum(fallback[1]);
  return isPlausibleSiglum(candidate) ? candidate : "";
}

function startsWithSiglum(line, siglum) {
  const source = line.slice(0, siglum.length);
  if (source.toUpperCase() !== siglum.toUpperCase()) {
    return false;
  }

  const nextChar = line.charAt(siglum.length);
  return !nextChar || /[\[\-\s\u0590-\u05FF|]/.test(nextChar);
}

function upsertWitness(catalog, witness) {
  const existing = catalog.get(witness.siglum);
  if (!existing) {
    catalog.set(witness.siglum, witness);
    return;
  }

  // Prefer richer data: update if existing entry has no real name info
  const existingIsUnknown = existing.city === "Unknown" || existing.fullName === existing.siglum;
  const incomingHasInfo = witness.city && witness.city !== "Unknown" && witness.city !== witness.siglum;

  catalog.set(witness.siglum, {
    ...existing,
    city: existingIsUnknown && incomingHasInfo ? witness.city : existing.city,
    shelfmark: existing.shelfmark || witness.shelfmark || "",
    fullName: (existingIsUnknown && incomingHasInfo) ? (witness.fullName || witness.city) : (existing.fullName || witness.fullName)
  });
}

function buildUnknownWitness(siglum) {
  return {
    siglum,
    kind: "manuscript",
    city: "Unknown",
    shelfmark: "",
    fullName: siglum,
    family: "unclassified"
  };
}

function inferParagraphLanguage(tokens) {
  let hebrew = 0;
  let aramaic = 0;

  for (const token of tokens || []) {
    if (token.lang === "hebrew") {
      hebrew += 1;
    } else if (token.lang === "aramaic") {
      aramaic += 1;
    }
  }

  if (hebrew > 0 && aramaic > 0) {
    return "mixed";
  }
  if (hebrew > 0) {
    return "hebrew";
  }
  if (aramaic > 0) {
    return "aramaic";
  }
  return "unknown";
}

function inferTokenLanguage(text, color) {
  if (isBlue(color)) {
    return "hebrew";
  }
  if (/[\u0590-\u05FF]/.test(text)) {
    return "aramaic";
  }
  return "unknown";
}

function deriveUnitTitle(fileName, fallbackId) {
  const stem = fileName.replace(/\.docx$/i, "").replace(/[_-]+/g, " ").trim();
  return stem || `Unit ${fallbackId}`;
}

function extractParagraphBg(paragraph) {
  return normalizeColor(paragraph?.pPr?.shd?.fill || "");
}

function pickRowBackgroundColor(entry, tokens) {
  if (entry.paragraphBg) {
    return entry.paragraphBg;
  }
  return (tokens || []).find((token) => token.backgroundColor)?.backgroundColor || "";
}

function collapseTokenText(tokens) {
  return (tokens || [])
    .map((token) => token.text || "")
    .join("")
    .replace(/[\u200E\u200F]/g, "");
}

function normalizeLine(value) {
  return String(value || "").replace(/[\u200E\u200F]/g, "").replace(/\s+/g, " ").trim();
}

function isDashedLine(line) {
  return /^[-|\s–—]+$/.test(line);
}

function normalizeSiglum(value) {
  let cleaned = String(value || "").replace(/\s+/g, "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  if (!cleaned) {
    return "";
  }

  if (/^\d[A-Z]{1,3}$/.test(cleaned)) {
    cleaned = `${cleaned.slice(1)}${cleaned.slice(0, 1)}`;
  }

  return cleaned;
}

function isPlausibleSiglum(siglum) {
  if (!siglum || siglum.length > 6) {
    return false;
  }
  if (!/[A-Z]/.test(siglum)) {
    return false;
  }
  return /^[0-9]{0,2}[A-Z]{1,3}[0-9]{0,2}$/.test(siglum);
}

function normalizeColor(value) {
  if (!value) {
    return "";
  }

  const normalized = String(value).trim().replace(/^#/, "").toUpperCase();
  if (!normalized || normalized === "AUTO" || normalized === "00000000") {
    return "";
  }
  return normalized;
}

function normalizeHighlight(value) {
  if (!value) {
    return "";
  }
  return String(value).trim().toLowerCase();
}

function containsEditorialHint(text) {
  return /(חסר|עד כאן|השמטה|הגהה)/.test(text);
}

function isBlue(color) {
  return ["0000FF", "1F4E79", "2F5496", "0070C0"].includes((color || "").toUpperCase());
}

function toText(node) {
  if (typeof node === "string") {
    return node;
  }
  if (!node || typeof node !== "object") {
    return "";
  }
  return node["#text"] || "";
}

function toArray(value) {
  if (!value) {
    return [];
  }
  return Array.isArray(value) ? value : [value];
}

main().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});
