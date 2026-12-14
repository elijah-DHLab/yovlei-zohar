import {sourceParts} from './v4-core.js';
// readings.js - paragraph-level comparison of witnesses.
// Unit of comparison = one alignment block row (= one Word paragraph of one witness).
// No DOM access; main.js supplies the marker predicate and does the rendering.

export const LEVELS = ["exact", "graphic", "orthographic"];

const FINALS = { "ך": "כ", "ם": "מ", "ן": "נ", "ף": "פ", "ץ": "צ" };
// niqqud + cantillation, combining tilde (abbreviation mark), private-use glyph seen in the data
const STRIP_MARKS = /[\u0591-\u05C7\u0303\uFC5F]/g;
const STRIP_PUNCT = /[\u05F3\u05F4\u00A8\u02DC`\-'"\u2019\u201C\u201D\u05BE.,;:!?()[\]]/g;

/** Level 1: ignores niqqud, geresh/gershayim, punctuation and final-letter forms. */
export function normGraphic(word) {
  return word
    .replace(STRIP_MARKS, "")
    .replace(STRIP_PUNCT, "")
    .replace(/[ךםןףץ]/g, (m) => FINALS[m]);
}

/** Level 2: also ignores plene/defective spelling (non-initial ו/י) and final ה/א. */
export function normOrthographic(word) {
  let s = normGraphic(word);
  if (s.length > 2) {
    s = s[0] + s.slice(1).replace(/[וי]/g, "");
  }
  if (s.length > 1) {
    s = s.replace(/ה$/, "א");
  }
  return s;
}

export function normWord(word, level) {
  if (level === "orthographic") return normOrthographic(word);
  if (level === "graphic") return normGraphic(word);
  return word;
}

const itemsCache = new WeakMap();
const wordsCache = new WeakMap();

function cleanToWords(text) {
  return text
    .replace(/[-\u2013\u2014]{2,}/g, " ")
    .replace(/[|/{}<>^]/g, " ")
    .replace(/\u00A0/g, " ")
    .split(/\s+/)
    .filter((w) => /[\u05D0-\u05EA]/.test(normGraphic(w)));
}

/**
 * The reading stream of a row: words plus the things a reader wants to see between them.
 *  {t:"w", text}            a word (these are exactly the words used for comparison)
 *  {t:"page", text}         folio marker of the manuscript, e.g. [מ ג ע"א]
 *  {t:"fn", ref, text}      the editor's footnote attached here
 *  {t:"del", text}          a word deleted in the manuscript
 *  {t:"ref", text}          bracketed reference (biblical citation etc.)
 */
export function rowItems(row, isMarker) {
  if (!row || row.isPlaceholder) return [];
  const cached = itemsCache.get(row);
  if (cached) return cached;

  const items = [];
  if(row.sourceLine!==undefined){let buf='';const flush=()=>{for(const w of cleanToWords(buf))items.push({t:'w',text:w});buf=''};for(const p of sourceParts(row)){if(p.kind==='note'){flush();items.push({t:'fn',ref:p.ref,text:p.note})}else if(p.deleted){flush();items.push({t:'del',text:p.text})}else if(['page','red','reference','editor','filler','padding','sign'].includes(p.kind)){if(p.kind==='sign'||p.kind==='padding'||p.kind==='filler')buf+=' ';else{flush();items.push({t:p.kind==='reference'?'ref':'page',text:p.text})}}else buf+=p.text;}flush();itemsCache.set(row,items);return items;}
  let buf = "";
  let pageBuf = "";
  const flush = () => {
    if (buf) {
      for (const word of cleanToWords(buf)) items.push({ t: "w", text: word });
      buf = "";
    }
  };
  const flushPage = () => {
    const text = pageBuf.trim();
    if (text) items.push({ t: "page", text });
    pageBuf = "";
  };

  for (const token of row.tokens || []) {
    const raw = String(token.text || "");
    const blank = !raw.trim();
    if (pageBuf && blank && !token.footnoteRef) {
      pageBuf += " ";
      continue;
    }
    if (pageBuf && token.textColor !== "FF0000") flushPage();

    if (token.footnoteRef || token.isFootnoteMarker) {
      flush();
      items.push({ t: "fn", ref: token.footnoteRef || "", text: token.footnoteText || "" });
    } else if (token.pageBreak) {
      flush();
      items.push({ t: "page", text: String(token.pageBreak) });
    } else if (token.lineBreak) {
      buf += " ";
    } else if (token.editorialNote) {
      flush();
    } else if (token.deletion) {
      flush();
      if (!blank) items.push({ t: "del", text: raw.trim() });
    } else if (token.textColor === "FF0000") {
      flush();
      pageBuf += raw;
    } else if (!blank && isMarker && isMarker(raw.trim())) {
      flush();
      items.push({ t: "ref", text: raw.trim() });
    } else {
      buf += raw;
    }
  }
  flush();
  flushPage();
  itemsCache.set(row, items);
  return items;
}

/** Words of a row after removing markers, gaps, line-break signs and editor marks. */
export function rowWords(row, isMarker) {
  if (!row || row.isPlaceholder) return [];
  const cached = wordsCache.get(row);
  if (cached) return cached;
  const words = rowItems(row, isMarker)
    .filter((item) => item.t === "w")
    .map((item) => item.text);
  wordsCache.set(row, words);
  return words;
}

export function rowKey(row, level, isMarker) {
  return rowWords(row, isMarker).map((w) => normWord(w, level)).join(" ");
}

/** How far apart two rows are: same | graphic | orthographic | substantive. */
export function variantKind(rowA, rowB, isMarker) {
  if (rowKey(rowA, "exact", isMarker) === rowKey(rowB, "exact", isMarker)) return "same";
  if (rowKey(rowA, "graphic", isMarker) === rowKey(rowB, "graphic", isMarker)) return "graphic";
  if (rowKey(rowA, "orthographic", isMarker) === rowKey(rowB, "orthographic", isMarker)) return "orthographic";
  return "substantive";
}

/**
 * Groups the rows of a block into readings.
 * options: { level, isMarker, witnesses (Set|null), preferredBase, order (array of sigla for tie-breaks) }
 * Returns { groups, base, baseSource, omitted }
 *  - groups: [{ key, members:[{witness,row}], rep, kind, isBase, spellings }]
 *    kind is relative to the base group ("base" for the base itself)
 *  - omitted: witnesses whose row is a gap or has no words
 *  - baseSource: "preferred" | "majority" | "none"
 */
export function buildReadings(block, options = {}) {
  const level = LEVELS.includes(options.level) ? options.level : "orthographic";
  const isMarker = options.isMarker || null;
  const allowed = options.witnesses || null;
  const order = options.order || [];

  const byKey = new Map();
  const omitted = [];

  for (const row of block?.rows || []) {
    if (allowed && !allowed.has(row.witness)) continue;
    const key = rowKey(row, level, isMarker);
    if (row.isPlaceholder || !key) {
      omitted.push(row.witness);
      continue;
    }
    if (!byKey.has(key)) byKey.set(key, { key, members: [], rep: row, spellings: new Map() });
    const group = byKey.get(key);
    group.members.push({ witness: row.witness, row });
    const raw = rowKey(row, "exact", isMarker);
    group.spellings.set(raw, (group.spellings.get(raw) || 0) + 1);
  }

  const groups = [...byKey.values()];
  const rank = (siglum) => {
    const i = order.indexOf(siglum);
    return i < 0 ? 1e6 : i;
  };

  for (const group of groups) {
    // representative = most frequent exact spelling inside the group
    const [bestRaw] = [...group.spellings.entries()].sort((a, b) => b[1] - a[1])[0];
    group.rep = group.members.find((m) => rowKey(m.row, "exact", isMarker) === bestRaw).row;
    group.members.sort((a, b) => rank(a.witness) - rank(b.witness));
  }

  groups.sort((a, b) => b.members.length - a.members.length || rank(a.members[0].witness) - rank(b.members[0].witness));

  let base = null;
  let baseSource = "none";
  if (options.preferredBase) {
    base = groups.find((g) => g.members.some((m) => m.witness === options.preferredBase)) || null;
    if (base) baseSource = "preferred";
  }
  if (!base && groups.length) {
    base = groups[0]; // majority reading
    baseSource = "majority";
  }

  for (const group of groups) {
    group.isBase = group === base;
    group.kind = group.isBase ? "base" : variantKind(group.rep, base.rep, isMarker);
    group.hasSpellingVariants = group.spellings.size > 1;
  }

  return { groups, base, baseSource, omitted };
}

/** Number of distinct readings in a block (for density markers in the block timeline). */
export function readingCount(block, options = {}) {
  return buildReadings(block, { ...options, level: "orthographic" }).groups.length;
}

// ── Word-level comparison (computed on demand for the displayed block only) ──

export function lcsHunks(a, b) {
  const n = a.length;
  const m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const hunks = [];
  let i = 0;
  let j = 0;
  let open = null;
  const close = () => {
    if (open) {
      open.type = open.baseTo > open.baseFrom && open.to > open.from ? "sub" : open.baseTo > open.baseFrom ? "omit" : "add";
      hunks.push(open);
      open = null;
    }
  };

  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) {
      close();
      i++;
      j++;
      continue;
    }
    if (!open) open = { baseFrom: i, baseTo: i, from: j, to: j };
    if (j >= m || (i < n && dp[i + 1][j] >= dp[i][j + 1])) {
      i++;
      open.baseTo = i;
    } else {
      j++;
      open.to = j;
    }
  }
  close();
  return hunks;
}

/** Word-level differences of one row against the base row, at the given level. */
export function diffRows(baseRow, row, level, isMarker) {
  const baseWords = rowWords(baseRow, isMarker);
  const words = rowWords(row, isMarker);
  const hunks = lcsHunks(
    baseWords.map((w) => normWord(w, level)),
    words.map((w) => normWord(w, level))
  );
  return { baseWords, words, hunks };
}

/**
 * Critical apparatus for a block: the base reading with numbered notes and,
 * for each note, the competing readings with their witnesses.
 * `result` is the object returned by buildReadings.
 */
export function buildApparatus(result, options = {}) {
  const level = LEVELS.includes(options.level) ? options.level : "orthographic";
  const isMarker = options.isMarker || null;
  const rank = (siglum) => {
    const i = (options.order || []).indexOf(siglum);
    return i < 0 ? 1e6 : i;
  };
  if (!result.base) return { baseWords: [], baseSigla: [], entries: [] };

  const baseWords = rowWords(result.base.rep, isMarker);
  const bySpan = new Map();

  for (const group of result.groups) {
    if (group.isBase) continue;
    const { words, hunks } = diffRows(result.base.rep, group.rep, level, isMarker);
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
      if (!entry.readings.has(readingKey)) {
        entry.readings.set(readingKey, { text, type: hunk.type, sigla: [] });
      }
      entry.readings.get(readingKey).sigla.push(...group.members.map((m) => m.witness));
    }
  }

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

  return { baseWords, baseSigla: result.base.members.map((m) => m.witness), entries };
}
