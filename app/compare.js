// compare.js - multi-witness comparison engine (no DOM).
// Everything works on the alignment blocks that main.js already loads.

import { rowWords, normWord, lcsHunks, buildReadings } from "./readings.js";

// ── row helpers (cached) ─────────────────────────────────────────────────────

const keyCache = new WeakMap();
const rowIndexCache = new WeakMap();

export function rowOf(block, siglum) {
  let map = rowIndexCache.get(block);
  if (!map) {
    map = new Map((block.rows || []).map((row) => [row.witness, row]));
    rowIndexCache.set(block, map);
  }
  return map.get(siglum) || null;
}

export function rowKeys(row, level, isMarker) {
  let perRow = keyCache.get(row);
  if (!perRow) {
    perRow = {};
    keyCache.set(row, perRow);
  }
  if (!perRow[level]) {
    perRow[level] = rowWords(row, isMarker).map((word) => normWord(word, level));
  }
  return perRow[level];
}

/** Raw words of a witness in a block, or null when absent / gap / no text. */
export function wordsOf(block, siglum, isMarker) {
  const row = rowOf(block, siglum);
  if (!row || row.isPlaceholder) return null;
  const words = rowWords(row, isMarker);
  return words.length ? words : null;
}

// ── versions (editor-defined families) ───────────────────────────────────────

export function parseVersion(raw) {
  const match = String(raw || "").trim().match(/^(גרסה)\s*([א-ת])(\d*)/u);
  if (!match) return null;
  return { label: `גרסה ${match[2]}${match[3]}`, family: match[2], sub: match[3] };
}

/**
 * The version notes were extracted from right-to-left text, so some sigla come out with the
 * number first ("5V" for V5, "3LY" for LY3). Canonical form = letters first.
 */
export function canonSiglum(siglum) {
  const s = String(siglum || "").replace(/\s/g, "").toUpperCase();
  const m = s.match(/^(\d+)([A-Z]+)$/);
  return m ? m[2] + m[1] : s;
}

const versionMapCache = new WeakMap();

/** canonical siglum -> {label, family, sub} for one unit (from the structured version entries). */
export function unitVersionMap(unit) {
  if (!unit) return new Map();
  if (versionMapCache.has(unit)) return versionMapCache.get(unit);
  const map = new Map();
  for (const entry of unit.versionEntries || []) {
    if (!entry.isStructured || !entry.siglum || !entry.version) continue;
    const version = parseVersion(entry.version);
    if (!version) continue;
    const key = canonSiglum(entry.siglum);
    // a witness may be listed under several versions; keep the first (the main one)
    if (!map.has(key)) map.set(key, version);
  }
  versionMapCache.set(unit, map);
  return map;
}

export function versionOfWitness(unit, siglum) {
  return unitVersionMap(unit).get(canonSiglum(siglum)) || null;
}

const FAMILY_HUE = { "א": 212, "ב": 18, "ג": 142, "ד": 275, "ה": 48, "ו": 330 };

export function versionColor(version) {
  if (!version) return "#cbd5e0";
  const hue = FAMILY_HUE[version.family] ?? 200;
  const sub = Number(version.sub || 0);
  const light = Math.min(72, 40 + sub * 9);
  return `hsl(${hue} 62% ${light}%)`;
}

/** Members of a family key: "א" (every א-version) or "ב1" (exactly that sub-version). */
export function familyMembers(unit, key, siglaInUnit) {
  const map = unitVersionMap(unit);
  const letter = key[0];
  const sub = key.slice(1);
  const out = [];
  for (const siglum of siglaInUnit) {
    const v = map.get(canonSiglum(siglum));
    if (v && v.family === letter && (!sub || v.sub === sub)) out.push(siglum);
  }
  return out;
}

export function unitFamilyKeys(unit) {
  const labels = new Set();
  const letters = new Set();
  const subs = new Set();
  for (const v of unitVersionMap(unit).values()) {
    letters.add(v.family);
    if (v.sub) subs.add(v.family + v.sub);
    labels.add(v.family + v.sub);
  }
  return { letters: [...letters].sort(), subs: [...subs].sort(), all: [...labels].sort() };
}

// ── consensus ────────────────────────────────────────────────────────────────

/** Majority reading among `members` in a block: { words, support, total } or null. */
export function consensusCell(block, members, level, isMarker, order = []) {
  const groups = new Map();
  let total = 0;
  const rank = (s) => {
    const i = order.indexOf(s);
    return i < 0 ? 1e6 : i;
  };
  for (const siglum of members) {
    const row = rowOf(block, siglum);
    if (!row || row.isPlaceholder) continue;
    const words = rowWords(row, isMarker);
    if (!words.length) continue;
    total += 1;
    const key = rowKeys(row, level, isMarker).join(" ");
    if (!groups.has(key)) groups.set(key, { words, sigla: [] });
    groups.get(key).sigla.push(siglum);
  }
  if (!groups.size) return null;
  const best = [...groups.values()].sort(
    (a, b) => b.sigla.length - a.sigla.length || Math.min(...a.sigla.map(rank)) - Math.min(...b.sigla.map(rank))
  )[0];
  return { words: best.words, support: best.sigla.length, total, sigla: best.sigla };
}

// ── multi-text comparison of a unit ──────────────────────────────────────────

/**
 * entities: [{id, label, type:"witness"|"family", members:[sigla]}]
 * refId: an entity id, or "__majority__" (consensus of everybody selected)
 * Returns per block: cells (id -> {words, marks, ghosts, sim, support,total}), refWords, refMarks.
 *  marks: 0 same, 1 substituted, 2 extra vs reference.  refMarks: how many other texts differ at that word.
 */
export function compareUnit(unit, entities, refId, options = {}) {
  const level = options.level || "orthographic";
  const isMarker = options.isMarker || null;
  const order = options.order || [];
  const allMembers = [...new Set(entities.flatMap((e) => e.members))];
  const blocks = [];

  (unit.alignmentBlocks || []).forEach((block, blockIndex) => {
    const cells = new Map();
    for (const entity of entities) {
      if (entity.type === "witness") {
        const words = wordsOf(block, entity.members[0], isMarker);
        cells.set(entity.id, words ? { words, support: 1, total: 1 } : null);
      } else {
        const cell = consensusCell(block, entity.members, level, isMarker, order);
        cells.set(entity.id, cell ? { words: cell.words, support: cell.support, total: cell.total } : null);
      }
    }

    let ref = refId === "__majority__" ? null : cells.get(refId) || null;
    let refFallback = false;
    if (!ref) {
      ref = consensusCell(block, allMembers, level, isMarker, order);
      refFallback = refId !== "__majority__" && !!ref;
    }
    const refWords = ref ? ref.words : null;
    const refKeys = refWords ? refWords.map((w) => normWord(w, level)) : [];
    const refMarks = refWords ? new Array(refWords.length).fill(0) : [];

    let diffCount = 0;
    let minSim = 1;

    for (const entity of entities) {
      const cell = cells.get(entity.id);
      if (!cell) continue;
      cell.marks = new Array(cell.words.length).fill(0);
      cell.ghosts = {};
      cell.sim = 1;
      cell.diff = false;
      if (!refWords) continue;

      const isRef = entity.id === refId && !refFallback;
      if (isRef) continue;

      const keys = cell.words.map((w) => normWord(w, level));
      const hunks = lcsHunks(refKeys, keys);
      let matched = refKeys.length;
      for (const hunk of hunks) {
        matched -= hunk.baseTo - hunk.baseFrom;
        if (hunk.type === "omit") {
          const text = refWords.slice(hunk.baseFrom, hunk.baseTo).join(" ");
          cell.ghosts[hunk.from] = cell.ghosts[hunk.from] ? `${cell.ghosts[hunk.from]} ${text}` : text;
        } else {
          for (let k = hunk.from; k < hunk.to; k++) cell.marks[k] = hunk.type === "sub" ? 1 : 2;
        }
        for (let k = hunk.baseFrom; k < hunk.baseTo; k++) refMarks[k] += 1;
      }
      cell.diff = hunks.length > 0;
      cell.sim = matched / Math.max(refKeys.length, keys.length, 1);
      if (cell.diff) diffCount += 1;
      minSim = Math.min(minSim, cell.sim);
    }

    blocks.push({
      index: blockIndex,
      alignmentIndex: block.alignmentIndex,
      cells,
      refWords,
      refMarks,
      refFallback,
      diffCount,
      minSim
    });
  });

  return { blocks, entities, refId };
}

// ── critical apparatus ───────────────────────────────────────────────────────

/**
 * Apparatus of one block against a base witness.
 * Returns { base, baseMissing, baseWords, agree, absent, entries }, or null when nobody has text.
 */
export function blockApparatus(block, options) {
  const { baseSigla, sigla, level = "orthographic", isMarker = null, order = [] } = options;
  const present = [];
  const absent = [];
  for (const siglum of sigla) {
    const row = rowOf(block, siglum);
    if (!row) continue;
    if (row.isPlaceholder || !rowWords(row, isMarker).length) absent.push(siglum);
    else present.push(siglum);
  }
  if (!present.length) return null;

  let base = baseSigla;
  let baseMissing = false;
  if (!present.includes(base)) {
    baseMissing = true;
    const cell = consensusCell(block, present, level, isMarker, order);
    base = cell.sigla[0];
  }

  const baseWords = rowWords(rowOf(block, base), isMarker);
  const baseKeys = rowKeys(rowOf(block, base), level, isMarker);
  const agree = [];
  const bySpan = new Map();

  for (const siglum of present) {
    if (siglum === base) continue;
    const row = rowOf(block, siglum);
    const keys = rowKeys(row, level, isMarker);
    const hunks = lcsHunks(baseKeys, keys);
    if (!hunks.length) {
      agree.push(siglum);
      continue;
    }
    const words = rowWords(row, isMarker);
    for (const hunk of hunks) {
      const spanKey = `${hunk.baseFrom}-${hunk.baseTo}`;
      if (!bySpan.has(spanKey)) {
        bySpan.set(spanKey, {
          from: hunk.baseFrom,
          to: hunk.baseTo,
          lemma: baseWords.slice(hunk.baseFrom, hunk.baseTo).join(" "),
          readings: new Map()
        });
      }
      const entry = bySpan.get(spanKey);
      const text = words.slice(hunk.from, hunk.to).join(" ");
      const readingKey = hunk.type === "omit" ? "\u0000omit" : text;
      if (!entry.readings.has(readingKey)) entry.readings.set(readingKey, { text, type: hunk.type, sigla: [] });
      entry.readings.get(readingKey).sigla.push(siglum);
    }
  }

  const rank = (s) => {
    const i = order.indexOf(s);
    return i < 0 ? 1e6 : i;
  };
  const entries = [...bySpan.values()]
    .sort((a, b) => a.from - b.from || a.to - b.to)
    .map((entry, index) => ({
      id: index + 1,
      from: entry.from,
      to: entry.to,
      lemma: entry.lemma,
      readings: [...entry.readings.values()]
        .map((r) => ({ ...r, sigla: [...new Set(r.sigla)].sort((x, y) => rank(x) - rank(y)) }))
        .sort((a, b) => b.sigla.length - a.sigla.length)
    }));

  return {
    base,
    baseMissing,
    baseWords,
    agree: agree.sort((x, y) => rank(x) - rank(y)),
    absent,
    entries
  };
}

// ── similarity, clustering, projection ───────────────────────────────────────

function lcsLen(a, b) {
  const n = a.length;
  const m = b.length;
  if (!n || !m) return 0;
  let prev = new Uint16Array(m + 1);
  let cur = new Uint16Array(m + 1);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      cur[j + 1] = a[i] === b[j] ? prev[j] + 1 : Math.max(prev[j + 1], cur[j]);
    }
    [prev, cur] = [cur, prev];
  }
  return prev[m];
}

/** Pairwise agreement inside one unit: sums of LCS length and of the longer length. */
export function unitSimilarity(unit, siglaIndex, level, isMarker) {
  const n = siglaIndex.size;
  const num = new Float64Array(n * n);
  const den = new Float64Array(n * n);
  const shared = new Int32Array(n * n);

  for (const block of unit.alignmentBlocks || []) {
    const rows = [];
    for (const row of block.rows || []) {
      if (row.isPlaceholder) continue;
      const idx = siglaIndex.get(row.witness);
      if (idx === undefined) continue;
      const keys = rowKeys(row, level, isMarker);
      if (!keys.length) continue;
      rows.push({ idx, keys, sig: keys.join(" ") });
    }
    for (let i = 0; i < rows.length; i++) {
      for (let j = i + 1; j < rows.length; j++) {
        const a = rows[i];
        const b = rows[j];
        const longest = Math.max(a.keys.length, b.keys.length);
        const common = a.sig === b.sig ? a.keys.length : lcsLen(a.keys, b.keys);
        const p = a.idx * n + b.idx;
        const q = b.idx * n + a.idx;
        num[p] += common;
        num[q] += common;
        den[p] += longest;
        den[q] += longest;
        shared[p] += 1;
        shared[q] += 1;
      }
    }
  }
  return { n, num, den, shared };
}

export function combineSimilarity(parts) {
  const n = parts[0].n;
  const num = new Float64Array(n * n);
  const den = new Float64Array(n * n);
  const shared = new Int32Array(n * n);
  for (const part of parts) {
    for (let i = 0; i < n * n; i++) {
      num[i] += part.num[i];
      den[i] += part.den[i];
      shared[i] += part.shared[i];
    }
  }
  return { n, num, den, shared };
}

/** sim[i*n+j] in 0..1, NaN where two witnesses never share a block. */
export function similarityValues(part) {
  const sim = new Float64Array(part.n * part.n);
  for (let i = 0; i < sim.length; i++) sim[i] = part.den[i] > 0 ? part.num[i] / part.den[i] : NaN;
  return sim;
}

/** Average-linkage clustering. dist: Float64Array n*n (NaN = unknown, treated as 1). */
export function clusterUPGMA(dist, n, activeIdx) {
  const get = (i, j) => {
    const value = dist[i * n + j];
    return Number.isNaN(value) ? 1 : value;
  };
  let nodes = activeIdx.map((idx) => ({ leaf: idx, size: 1, height: 0 }));
  const dm = new Map();
  const key = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  nodes.forEach((a, i) => nodes.forEach((b, j) => i < j && dm.set(key(i, j), get(a.leaf, b.leaf))));

  const ids = nodes.map((_, i) => i);
  let nextId = nodes.length;
  const all = new Map(nodes.map((node, i) => [i, node]));

  let active = [...ids];
  while (active.length > 1) {
    let best = null;
    for (let x = 0; x < active.length; x++) {
      for (let y = x + 1; y < active.length; y++) {
        const d = dm.get(key(active[x], active[y]));
        if (best === null || d < best.d) best = { a: active[x], b: active[y], d };
      }
    }
    const A = all.get(best.a);
    const B = all.get(best.b);
    const merged = { left: A, right: B, size: A.size + B.size, height: best.d / 2 };
    const id = nextId++;
    all.set(id, merged);
    for (const other of active) {
      if (other === best.a || other === best.b) continue;
      const da = dm.get(key(other, best.a));
      const db = dm.get(key(other, best.b));
      dm.set(key(other, id), (da * A.size + db * B.size) / (A.size + B.size));
    }
    active = active.filter((v) => v !== best.a && v !== best.b);
    active.push(id);
  }

  const root = all.get(active[0]);
  const order = [];
  const walk = (node) => {
    if (node.leaf !== undefined) order.push(node.leaf);
    else {
      walk(node.left);
      walk(node.right);
    }
  };
  if (root) walk(root);
  return { root, order };
}

/** Classical multidimensional scaling to 2-D. dist: Float64Array n*n over activeIdx. */
export function mds2d(dist, n, activeIdx) {
  const m = activeIdx.length;
  const D2 = Array.from({ length: m }, (_, i) =>
    Array.from({ length: m }, (_, j) => {
      const value = dist[activeIdx[i] * n + activeIdx[j]];
      const d = Number.isNaN(value) ? 1 : value;
      return d * d;
    })
  );
  const rowMean = D2.map((row) => row.reduce((a, b) => a + b, 0) / m);
  const total = rowMean.reduce((a, b) => a + b, 0) / m;
  let B = D2.map((row, i) => row.map((v, j) => -0.5 * (v - rowMean[i] - rowMean[j] + total)));

  const coords = Array.from({ length: m }, () => [0, 0]);
  for (let axis = 0; axis < 2; axis++) {
    // shift so every eigenvalue is positive: the power method then finds the largest algebraic one
    const shift = Math.max(...B.map((row) => row.reduce((sum, value) => sum + Math.abs(value), 0)));
    let v = Array.from({ length: m }, (_, i) => Math.sin(i * 1.7 + axis * 2.3 + 1));
    for (let iter = 0; iter < 400; iter++) {
      const w = B.map((row, i) => row.reduce((sum, value, j) => sum + value * v[j], 0) + shift * v[i]);
      const norm = Math.sqrt(w.reduce((a, b) => a + b * b, 0)) || 1;
      v = w.map((value) => value / norm);
    }
    const Bv = B.map((row) => row.reduce((sum, value, j) => sum + value * v[j], 0));
    const lambda = Bv.reduce((a, b, i) => a + b * v[i], 0);
    const scale = Math.sqrt(Math.max(lambda, 0));
    v.forEach((value, i) => (coords[i][axis] = value * scale));
    B = B.map((row, i) => row.map((value, j) => value - lambda * v[i] * v[j]));
  }
  return coords;
}

// ── singular readings, search ────────────────────────────────────────────────

/** Readings held by exactly one witness that differ substantively from the majority. */
export function singularReadings(unit, options = {}) {
  const { level = "orthographic", isMarker = null, order = [], sigla = null } = options;
  const allowed = sigla ? new Set(sigla) : null;
  const out = [];
  (unit.alignmentBlocks || []).forEach((block, blockIndex) => {
    const result = buildReadings(block, { level, isMarker, order, witnesses: allowed, preferredBase: null });
    if (result.groups.length < 3) return; // with two readings neither is "singular"
    for (const group of result.groups) {
      if (group.isBase || group.members.length !== 1 || group.kind !== "substantive") continue;
      out.push({
        blockIndex,
        witness: group.members[0].witness,
        text: rowWords(group.rep, isMarker).join(" "),
        baseText: result.base ? rowWords(result.base.rep, isMarker).join(" ") : ""
      });
    }
  });
  return out;
}

/** Phrase search over every loaded unit (normalised words, contiguous). */
export function searchUnits(units, query, options = {}) {
  const { level = "orthographic", isMarker = null, limit = 300 } = options;
  const qkeys = String(query || "")
    .split(/\s+/)
    .map((w) => normWord(w, level))
    .filter(Boolean);
  if (!qkeys.length) return { results: [], truncated: false, blocks: 0, hits: 0 };

  const results = [];
  let hits = 0;
  let truncated = false;

  outer: for (let unitIndex = 0; unitIndex < units.length; unitIndex++) {
    const unit = units[unitIndex];
    if (unit.loaded === false) continue;
    for (let blockIndex = 0; blockIndex < (unit.alignmentBlocks || []).length; blockIndex++) {
      const block = unit.alignmentBlocks[blockIndex];
      const found = [];
      for (const row of block.rows || []) {
        if (row.isPlaceholder) continue;
        const keys = rowKeys(row, level, isMarker);
        for (let i = 0; i + qkeys.length <= keys.length; i++) {
          let ok = true;
          for (let k = 0; k < qkeys.length; k++) {
            if (keys[i + k] !== qkeys[k]) {
              ok = false;
              break;
            }
          }
          if (ok) {
            const words = rowWords(row, isMarker);
            found.push({
              witness: row.witness,
              before: words.slice(Math.max(0, i - 4), i).join(" "),
              match: words.slice(i, i + qkeys.length).join(" "),
              after: words.slice(i + qkeys.length, i + qkeys.length + 4).join(" ")
            });
            hits += 1;
            break; // one hit per witness per block
          }
        }
      }
      if (found.length) {
        results.push({ unitIndex, blockIndex, alignmentIndex: block.alignmentIndex, hits: found });
        if (results.length >= limit) {
          truncated = true;
          break outer;
        }
      }
    }
  }
  return { results, truncated, blocks: results.length, hits };
}

// ── coverage: what a unit has and what it lacks ──────────────────────────────

/**
 * Per witness: how much of the unit it carries.
 * status: full (>=90% of blocks) | partial (30-90%) | fragment (<30%) | listed (named in the unit's notes but no text) | absent
 */
export function unitCoverage(unit, allSigla, isMarker) {
  const blocks = unit.alignmentBlocks || [];
  const listed = new Set([
    ...(unit.witnessesUsed || []),
    ...(unit.witnessLegend || []).map((w) => w.siglum).filter(Boolean),
    ...[...unitVersionMap(unit).keys()]
  ].map(canonSiglum));
  const out = new Map();
  for (const siglum of allSigla) {
    const perBlock = new Uint8Array(blocks.length); // 0 none, 1 text, 2 gap
    let text = 0;
    let gaps = 0;
    let words = 0;
    blocks.forEach((block, i) => {
      const row = rowOf(block, siglum);
      if (!row) return;
      if (row.isPlaceholder) {
        perBlock[i] = 2;
        gaps += 1;
        return;
      }
      const w = wordsOf(block, siglum, isMarker);
      if (w) {
        perBlock[i] = 1;
        text += 1;
        words += w.length;
      }
    });
    const coverage = blocks.length ? text / blocks.length : 0;
    let status = "absent";
    if (text > 0) status = coverage >= 0.9 ? "full" : coverage >= 0.3 ? "partial" : "fragment";
    else if (listed.has(canonSiglum(siglum))) status = "listed";
    out.set(siglum, { siglum, blocks: blocks.length, text, gaps, words, coverage, status, perBlock });
  }
  return out;
}

// ── editor's footnotes and documented order changes ──────────────────────────

/** Footnotes attached to a row (gap rows carry them too). */
export function rowFootnotes(row) {
  const out = [];
  const seen = new Set();
  for (const token of row?.tokens || []) {
    if (!token.footnoteRef || seen.has(token.footnoteRef)) continue;
    seen.add(token.footnoteRef);
    out.push({ ref: token.footnoteRef, text: token.footnoteText || "" });
  }
  return out;
}

/** Parses "סעיף [24;כא] מופיע אחרי סעיף [12;יח]" style footnotes; null when it is not an order note. */
export function parseOrderNote(text) {
  const t = String(text || "").trim();
  if (!/סעיף|סעיפים/.test(t) || !/מופיע/.test(t)) return null;
  const m = t.match(/^(.*?)\s*(מופיע(?:ים|ות)?)\s+(אחרי|לפני)\s+/su);
  if (!m || !/סעיף|סעיפים/.test(m[1] + " " + t.slice(m[0].length))) return null;
  const tail = t.slice(m[0].length);
  // the statement ends at the first "." or ";" that is not inside [...]
  let depth = 0;
  let cut = tail.length;
  for (let i = 0; i < tail.length; i++) {
    const ch = tail[i];
    if (ch === "[") depth += 1;
    else if (ch === "]") depth -= 1;
    else if ((ch === "." || ch === ";") && depth <= 0) {
      cut = i;
      break;
    }
  }
  return {
    subject: m[1].replace(/\s+/g, " ").trim(),
    relation: m[3],
    anchor: tail.slice(0, cut).replace(/\s+/g, " ").trim(),
    rest: tail.slice(cut + 1).trim()
  };
}

/**
 * Stable key of a section reference: the part after ";" (the Hebrew numeral) of every [...] in it.
 * The numbers before ";" differ between footnotes of the same change (typos), the numeral does not.
 */
function sectionKey(text) {
  const refs = [...String(text).matchAll(/\[([^\]]*)\]/g)].map((m) => (m[1].includes(";") ? m[1].split(";")[1] : m[1]).replace(/\s+/g, ""));
  return refs.length ? refs.join("+") : String(text).replace(/\s+/g, " ").trim();
}

/**
 * Order changes documented in the editor's footnotes of one unit, grouped so that
 * witnesses sharing the same change appear together (same moved section, relation and anchor).
 */
export function orderStatements(unit, unitIndex = 0) {
  const groups = new Map();
  (unit.alignmentBlocks || []).forEach((block, blockIndex) => {
    for (const row of block.rows || []) {
      for (const fn of rowFootnotes(row)) {
        const note = parseOrderNote(fn.text);
        if (!note) continue;
        const here = /^סעיף זה$/.test(note.subject);
        const subject = here ? `סעיף זה (בלוק ${blockIndex + 1})` : note.subject;
        const key = `${here ? "זה@" + blockIndex : sectionKey(note.subject)}|${note.relation}|${sectionKey(note.anchor)}`;
        if (!groups.has(key)) groups.set(key, { key, unitIndex, relation: note.relation, rests: new Set(), witnesses: [], blocks: new Set(), raw: new Map() });
        const group = groups.get(key);
        if (!group.witnesses.some((w) => w.siglum === row.witness)) group.witnesses.push({ siglum: row.witness, block: blockIndex, ref: fn.ref, subject, anchor: note.anchor });
        group.blocks.add(blockIndex);
        if (note.rest) group.rests.add(note.rest);
        const rawKey = `${subject} ${note.relation} ${note.anchor}`;
        group.raw.set(rawKey, (group.raw.get(rawKey) || 0) + 1);
      }
    }
  });
  return [...groups.values()]
    .map((g) => {
      const variants = [...g.raw.entries()].sort((a, b) => b[1] - a[1]);
      const first = g.witnesses.find((w) => `${w.subject} ${g.relation} ${w.anchor}` === variants[0][0]) || g.witnesses[0];
      return {
        key: g.key,
        unitIndex: g.unitIndex,
        subject: first.subject,
        relation: g.relation,
        anchor: first.anchor,
        variants: variants.map(([text]) => text),
        rests: [...g.rests],
        witnesses: g.witnesses,
        blocks: [...g.blocks].sort((a, b) => a - b)
      };
    })
    .sort((a, b) => a.blocks[0] - b.blocks[0] || b.witnesses.length - a.witnesses.length);
}

/** Share of a statement's witnesses that belong to each editor version (letter). */
export function statementFamilies(statement, unit) {
  const map = unitVersionMap(unit);
  const counts = new Map();
  for (const w of statement.witnesses) {
    const v = map.get(canonSiglum(w.siglum));
    const key = v ? v.family : "?";
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return counts;
}

// ── relation of witnesses to version groups (inside one unit) ────────────────

/**
 * part: result of unitSimilarity for this unit. sigla: witnesses to include.
 * Returns { families:[letters], witnessToFamily: Map(siglum -> Map(letter -> mean similarity)), familyToFamily: Map("א|ב" -> value) }
 */
export function familyRelations(unit, part, siglaIndex, sigla) {
  const n = part.n;
  const map = unitVersionMap(unit);
  const byFamily = new Map();
  for (const s of sigla) {
    const v = map.get(canonSiglum(s));
    if (!v) continue;
    if (!byFamily.has(v.family)) byFamily.set(v.family, []);
    byFamily.get(v.family).push(s);
  }
  const families = [...byFamily.keys()].sort();
  const pair = (a, b) => {
    const i = siglaIndex.get(a);
    const j = siglaIndex.get(b);
    if (i === undefined || j === undefined || i === j) return null;
    const d = part.den[i * n + j];
    return d > 0 ? { num: part.num[i * n + j], den: d } : null;
  };
  const meanOf = (aList, bList) => {
    let num = 0;
    let den = 0;
    for (const a of aList) for (const b of bList) {
      if (a === b) continue;
      const p = pair(a, b);
      if (p) { num += p.num; den += p.den; }
    }
    return den ? num / den : NaN;
  };
  const witnessToFamily = new Map();
  for (const s of sigla) {
    const row = new Map();
    for (const f of families) row.set(f, meanOf([s], byFamily.get(f)));
    witnessToFamily.set(s, row);
  }
  const familyToFamily = new Map();
  for (const a of families) for (const b of families) familyToFamily.set(`${a}|${b}`, meanOf(byFamily.get(a), byFamily.get(b)));
  return { families, byFamily, witnessToFamily, familyToFamily };
}

/** Similarity of two version groups block by block (consensus vs consensus): array of 0..1 or NaN. */
export function familyBlockStrip(unit, membersA, membersB, level, isMarker, order = []) {
  return (unit.alignmentBlocks || []).map((block) => {
    const a = consensusCell(block, membersA, level, isMarker, order);
    const b = consensusCell(block, membersB, level, isMarker, order);
    if (!a || !b) return NaN;
    const ka = a.words.map((w) => normWord(w, level));
    const kb = b.words.map((w) => normWord(w, level));
    return lcsLen(ka, kb) / Math.max(ka.length, kb.length, 1);
  });
}
