// extra.js - families (spread, relations, differences, order changes), search, witnesses, notes.
// The unit page itself (reading, comparison, synopsis, order, relations) lives in unitpage.js.

import {
  wordsOf, versionColor, unitVersionMap, versionOfWitness, canonSiglum, unitSimilarity, combineSimilarity,
  similarityValues, singularReadings, searchUnits, parseVersion, orderStatements, statementFamilies
} from "./compare.js";
import { buildReadings } from "./readings.js";
import {
  ctx as getCtx, setCtx, x, cache, esc, escA, order, unitsAll, unitNow, unitIndexNow, unitLabel, witnessName,
  levelSelect, versionChip, download, csvCell, save, loadSaved, dominantFamily, simColor, noteKey
} from "./common.js";
import { relationsBlock } from "./relviews.js";
import {
  renderUnitPage, onUnitAction, openUnit, stepJump, unitHashParams, applyUnitHash, orderMatrix, u as unitState
} from "./unitpage.js";

export const EXTRA_TABS = ["unit", "families", "search", "witness", "notes"];
// the old code below reads the shared context as an object
const ctx = new Proxy({}, { get: (_, key) => getCtx()[key] });

function applySettings() {
  const body = document.body;
  if (!body || !body.style) return;
  body.style.setProperty("--fs", String(x.settings.fontSize / 100));
  if (document.documentElement && document.documentElement.classList) {
    document.documentElement.classList.toggle("dark", !!x.settings.dark);
  }
}

async function ensureAllLoaded(label) {
  const units = unitsAll();
  const pending = units.filter((u) => u.loaded === false);
  if (!pending.length) return;
  cache.loading = true;
  for (let i = 0; i < pending.length; i++) {
    ctx.container().innerHTML = `<p class="x-loading">${esc(label)} ${i + 1}/${pending.length}...</p>`;
    await ctx.loadUnit(pending[i]);
    await new Promise((r) => setTimeout(r, 0));
  }
  cache.loading = false;
}

function siglaIndex() {
  return new Map(order().map((s, i) => [s, i]));
}

function simParts(level) {
  const units = unitsAll();
  const idx = siglaIndex();
  return units.map((unit, i) => {
    const key = `${level}:${i}`;
    if (!cache.sim.has(key)) cache.sim.set(key, unitSimilarity(unit, idx, level, ctx.isMarker));
    return cache.sim.get(key);
  });
}


function renderFamilies() {
  const sub = x.families.sub;
  const tabs = [
    ["spread", "פיזור הגרסאות"],
    ["relations", "יחסים בין העדים"],
    ["diffs", "הבדלים פר יחידה"],
    ["order", "שינויי סדר"]
  ]
    .map(([id, label]) => `<button type="button" class="seg-btn${sub === id ? " active" : ""}" data-act="fam-sub" data-sub="${id}">${label}</button>`)
    .join("");
  return `<section class="x-view" id="x-families"><div class="sub-tabs">${tabs}</div>${sub === "spread" ? renderSpread() : sub === "relations" ? renderRelations() : sub === "order" ? renderOrderAll() : renderDiffs()}</section>`;
}

function renderSpread() {
  const units = unitsAll();
  const ord = order();
  const rowsSet = new Set();
  units.forEach((u) => (u.witnessesUsed || []).forEach((s) => rowsSet.add(canonSiglum(s))));
  const sigla = [...rowsSet].sort((a, b) => {
    const ia = ord.findIndex((s) => canonSiglum(s) === a);
    const ib = ord.findIndex((s) => canonSiglum(s) === b);
    return (ia < 0 ? 1e6 : ia) - (ib < 0 ? 1e6 : ib) || a.localeCompare(b);
  });
  const maps = units.map((u) => unitVersionMap(u));
  const used = units.map((u) => new Set((u.witnessesUsed || []).map(canonSiglum)));

  const head = units.map((u, i) => `<th class="sp-h" title="${escA(unitLabel(u))}"><button type="button" data-act="open-unit" data-unit="${i}">${esc(ctx.unitBadge(u.unitLabel))}</button></th>`).join("");
  const familyOf = (m) => m.family;
  const body = sigla
    .map((s) => {
      let labelled = 0;
      const fam = new Map();
      let last = null;
      let switches = 0;
      const cells = units
        .map((u, i) => {
          const v = maps[i].get(s);
          const present = used[i].has(s);
          if (!present && !v) return `<td class="sp-c none"></td>`;
          if (v) {
            labelled += 1;
            fam.set(v.family, (fam.get(v.family) || 0) + 1);
            if (last && last !== v.family) switches += 1;
            last = v.family;
          }
          const title = `${s} | ${unitLabel(u)} | ${v ? v.label : "ללא שיוך גרסה"}${present ? "" : " | (ללא טקסט ביחידה)"}`;
          return `<td class="sp-c${present ? "" : " ghost"}" title="${escA(title)}"><button type="button" data-act="open-unit" data-unit="${i}" data-compare="${escA(s)}" style="background:${versionColor(v)}"></button></td>`;
        })
        .join("");
      const total = [...fam.values()].reduce((a, b) => a + b, 0) || 1;
      const bar = [...fam.entries()]
        .sort()
        .map(([f, n]) => `<i style="width:${(n / total) * 100}%;background:${versionColor(parseVersion(`גרסה ${f}`))}" title="גרסה ${f}: ${n}"></i>`)
        .join("");
      return `<tr><th class="sp-r" title="${escA(witnessName(s))}">${esc(s)}</th>${cells}<td class="sp-sum"><div class="mini-bar">${bar}</div><span class="muted small">${labelled}${switches ? ` · ${switches} מעברים` : ""}</span></td></tr>`;
    })
    .join("");

  const perUnit = units
    .map((u, i) => {
      const counts = new Map();
      for (const v of maps[i].values()) counts.set(v.family, (counts.get(v.family) || 0) + 1);
      const total = [...counts.values()].reduce((a, b) => a + b, 0);
      const segs = [...counts.entries()].sort().map(([f, n]) => `<i style="height:${(n / Math.max(total, 1)) * 100}%;background:${versionColor(parseVersion(`גרסה ${f}`))}" title="גרסה ${f}: ${n}"></i>`).join("");
      return `<td class="sp-top" title="${escA(unitLabel(u))}: ${total} עדים משויכים"><div class="stack">${segs}</div></td>`;
    })
    .join("");
  const labelledUnits = maps.filter((m) => m.size).length;

  return `
    <div class="muted">כל שורה היא עד נוסח וכל עמודה יחידה. הצבע הוא הגרסה שהמהדיר שייך אליה את העד ביחידה (כחול = א, כתום = ב, ירוק = ג; גוון בהיר = תת-גרסה). אפור = עד נוכח בלי שיוך, ריבוע חצי שקוף = מוזכר בהערות הגרסאות אך בלי טקסט ביחידה. לחיצה על ריבוע פותחת את היחידה בהשוואה.
    שיוך גרסאות קיים ב-${labelledUnits} מתוך ${units.length} יחידות.</div>
    <div class="legend-row">${["א", "ב", "ג", "ד"].map((f) => `<span>${versionChip(parseVersion(`גרסה ${f}`), `גרסה ${f}`)}</span>`).join("")}<span>${versionChip(null, "ללא שיוך")}</span></div>
    <div class="sp-scroll"><table class="spread"><thead><tr><th></th>${head}<th>סיכום</th></tr><tr><th class="muted small">עדים לגרסה</th>${perUnit}<th></th></tr></thead><tbody>${body}</tbody></table></div>`;
}

// per-unit analysis shared by relations/diffs/witness tabs

function unitStats(level) {
  const key = `stats:${level}`;
  if (cache.stats.has(key)) return cache.stats.get(key);
  const units = unitsAll();
  const parts = simParts(level);
  const ord = order();
  const out = units.map((unit, i) => {
    const part = parts[i];
    const n = part.n;
    const map = unitVersionMap(unit);
    const used = (unit.witnessesUsed || []).map((s) => ord.indexOf(s)).filter((v) => v >= 0);
    let allNum = 0, allDen = 0, inNum = 0, inDen = 0, btNum = 0, btDen = 0;
    for (let a = 0; a < used.length; a++) {
      for (let b = a + 1; b < used.length; b++) {
        const p = used[a] * n + used[b];
        allNum += part.num[p];
        allDen += part.den[p];
        const va = map.get(canonSiglum(ord[used[a]]));
        const vb = map.get(canonSiglum(ord[used[b]]));
        if (va && vb) {
          if (va.family === vb.family) { inNum += part.num[p]; inDen += part.den[p]; }
          else { btNum += part.num[p]; btDen += part.den[p]; }
        }
      }
    }
    let multi = 0, blocksWith = 0, readings = 0;
    (unit.alignmentBlocks || []).forEach((block) => {
      const r = buildReadings(block, { level, isMarker: ctx.isMarker, order: ord, preferredBase: null });
      if (r.groups.length) {
        blocksWith += 1;
        readings += r.groups.length;
        if (r.groups.length > 1) multi += 1;
      }
    });
    return {
      i, unit,
      blocks: (unit.alignmentBlocks || []).length,
      witnesses: used.length,
      sim: allDen ? allNum / allDen : NaN,
      within: inDen ? inNum / inDen : NaN,
      between: btDen ? btNum / btDen : NaN,
      readingsPerBlock: blocksWith ? readings / blocksWith : 0,
      variantShare: blocksWith ? multi / blocksWith : 0,
      singular: singularReadings(unit, { level, isMarker: ctx.isMarker, order: ord })
    };
  });
  cache.stats.set(key, out);
  return out;
}


function renderRelations() {
  const level = x.families.level;
  const units = unitsAll();
  const scopeUnit = x.families.scope === "unit";
  const cur = unitIndexNow();
  const parts = simParts(level);
  const part = scopeUnit ? parts[cur] : combineSimilarity(parts);
  const n = part.n;
  const sim = similarityValues(part);
  const ord = order();
  const minShared = scopeUnit ? 3 : 150;
  const active = [...Array(n).keys()].filter((i) => {
    let s = 0;
    for (let j = 0; j < n; j++) s += part.shared[i * n + j];
    return s >= minShared;
  });
  if (active.length < 3) return `<p class="muted">אין מספיק עדים לחישוב ביחידה זו.</p>`;
  const curUnit = units[cur];
  const versionOf = (i) => (scopeUnit ? versionOfWitness(curUnit, ord[i]) : dominantFamily(ord[i]));
  const rel = relationsBlock(part, active, versionOf);
  const agreement = Number.isNaN(rel.within) || Number.isNaN(rel.between)
    ? "אין מספיק שיוכי גרסה להשוואה."
    : `דמיון ממוצע בתוך אותה גרסה: <strong>${Math.round(rel.within * 100)}%</strong> · בין גרסאות שונות: <strong>${Math.round(rel.between * 100)}%</strong> · פער: ${Math.round((rel.within - rel.between) * 100)} נק'`;

  const pair = x.families.pair;
  let pairHtml = "";
  if (pair) {
    const ia = ord.indexOf(pair.a), ib = ord.indexOf(pair.b);
    const v = sim[ia * n + ib];
    pairHtml = `<div class="pair-box"><strong>${esc(pair.a)}</strong> ↔ <strong>${esc(pair.b)}</strong>: דמיון ${Number.isNaN(v) ? "—" : Math.round(v * 100) + "%"} על פני ${part.shared[ia * n + ib]} בלוקים משותפים.
      <button type="button" data-act="pair-compare" data-a="${escA(pair.a)}" data-b="${escA(pair.b)}">השווה את שני הנוסחים ביחידה הנוכחית</button></div>`;
  }

  return `
    <div class="x-toolbar">
      <label>טווח
        <select data-act="fam-scope"><option value="all"${!scopeUnit ? " selected" : ""}>כל המהדורה</option><option value="unit"${scopeUnit ? " selected" : ""}>היחידה הנוכחית: ${esc(unitLabel(curUnit))}</option></select>
      </label>
      <label>זהות קריאות ${levelSelect("fam-level", level)}</label>
    </div>
    <p class="muted">הדמיון מחושב מהטקסט עצמו (חפיפה ברמת מילה בין פסקאות מקבילות), בלי להסתמך על שיוך המהדיר. הצבע בנקודות הוא הגרסה ${scopeUnit ? "ביחידה" : "השכיחה של העד"}. ${agreement}</p>
    ${pairHtml}
    ${rel.html}`;
}

function renderDiffs() {
  const level = x.families.level;
  const stats = unitStats(level);
  const sortKey = x.families.sort || "unit";
  const rows = [...stats];
  if (sortKey === "sim") rows.sort((a, b) => (a.sim || 2) - (b.sim || 2));
  else if (sortKey === "read") rows.sort((a, b) => b.readingsPerBlock - a.readingsPerBlock);
  else if (sortKey === "gap") rows.sort((a, b) => ((b.within - b.between) || -1) - ((a.within - a.between) || -1));
  const pct = (v) => (Number.isNaN(v) ? "—" : `${Math.round(v * 100)}%`);
  const bar = (v, color) => (Number.isNaN(v) ? "" : `<div class="hbar"><i style="width:${Math.round(v * 100)}%;background:${color}"></i></div>`);
  const body = rows
    .map((s) => `<tr data-act="open-unit" data-unit="${s.i}" data-tab="compare">
      <td>${esc(unitLabel(s.unit))}</td><td>${s.blocks}</td><td>${s.witnesses}</td>
      <td>${pct(s.sim)}${bar(s.sim, "#0e7c86")}</td>
      <td>${pct(s.within)}</td><td>${pct(s.between)}</td>
      <td>${s.readingsPerBlock.toFixed(1)}</td><td>${Math.round(s.variantShare * 100)}%</td><td>${s.singular.length}</td></tr>`)
    .join("");
  return `
    <div class="x-toolbar">
      <label>זהות קריאות ${levelSelect("fam-level", level)}</label>
      <label>מיון <select data-act="fam-sort">
        ${[["unit", "לפי יחידה"], ["sim", "דמיון עולה"], ["read", "קריאות לבלוק"], ["gap", "פער בין-גרסאות"]].map(([v, l]) => `<option value="${v}"${sortKey === v ? " selected" : ""}>${l}</option>`).join("")}
      </select></label>
      <button type="button" data-act="diffs-csv">ייצוא טבלה (CSV)</button>
    </div>
    <p class="muted">לכל יחידה: הדמיון הממוצע בין כל העדים, הדמיון בתוך אותה גרסה לעומת בין גרסאות שונות (לפי שיוך המהדיר), מספר הקריאות השונות בבלוק ומספר הקריאות היחידאיות. לחיצה על שורה פותחת את היחידה בהשוואה.</p>
    <div class="sp-scroll"><table class="data-table"><thead><tr><th>יחידה</th><th>בלוקים</th><th>עדים</th><th>דמיון כללי</th><th>בתוך גרסה</th><th>בין גרסאות</th><th>קריאות לבלוק</th><th>בלוקים עם שוני</th><th>יחידאיות</th></tr></thead><tbody>${body}</tbody></table></div>`;
}

function diffsCsv() {
  const stats = unitStats(x.families.level);
  const rows = [["unit", "title", "blocks", "witnesses", "similarity", "within_version", "between_versions", "readings_per_block", "share_blocks_with_variants", "singular_readings"].join(",")];
  for (const s of stats) rows.push([s.unit.unitLabel, s.unit.title, s.blocks, s.witnesses, s.sim.toFixed(4), s.within.toFixed(4), s.between.toFixed(4), s.readingsPerBlock.toFixed(2), s.variantShare.toFixed(3), s.singular.length].map(csvCell).join(","));
  return "\ufeff" + rows.join("\r\n");
}


function allStatements() {
  const out = [];
  unitsAll().forEach((unit, i) => orderStatements(unit, i).forEach((st) => out.push(st)));
  return out;
}

function renderOrderAll() {
  const units = unitsAll();
  const statements = allStatements();
  if (!statements.length) return `<p class="muted">לא נמצאו הערות מהדיר על שינויי סדר.</p>`;
  const mentions = statements.reduce((a, s) => a + s.witnesses.length, 0);
  const unitSet = new Set(statements.map((s) => s.unitIndex));
  const ord = order();
  const perWit = new Map();
  const famTotals = new Map();
  statements.forEach((st) => {
    st.witnesses.forEach((w) => perWit.set(w.siglum, (perWit.get(w.siglum) || 0) + 1));
    for (const [f, n] of statementFamilies(st, units[st.unitIndex])) famTotals.set(f, (famTotals.get(f) || 0) + n);
  });
  const sigla = [...perWit.keys()].sort((a, b) => ord.indexOf(a) - ord.indexOf(b));
  const matrix = orderMatrix(statements, (st) => units[st.unitIndex], sigla, (st) => `${units[st.unitIndex].unitLabel}: ${st.subject} ${st.relation} ${st.anchor.length > 22 ? st.anchor.slice(0, 22) + "…" : st.anchor}`);
  const famHtml = [...famTotals.entries()].sort().map(([f, n]) => `<span class="fam-count"><i class="ver-dot" style="background:${versionColor(f === "?" ? null : parseVersion(`גרסה ${f}`))}"></i>${f === "?" ? "ללא שיוך" : "גרסה " + f}: ${n}</span>`).join(" ");
  const witHtml = [...perWit.entries()].sort((a, b) => b[1] - a[1]).map(([s, n]) => `<span class="sg-count"><span class="sg" style="--c:${versionColor(dominantFamily(s))}">${esc(s)}</span>×${n}</span>`).join(" ");

  // pairs that share order changes (Jaccard over statements)
  const sets = new Map();
  statements.forEach((st, k) => st.witnesses.forEach((w) => { if (!sets.has(w.siglum)) sets.set(w.siglum, new Set()); sets.get(w.siglum).add(k); }));
  const names = [...sets.keys()].filter((s) => sets.get(s).size >= 3);
  const pairs = [];
  for (let a = 0; a < names.length; a++) for (let b = a + 1; b < names.length; b++) {
    const A = sets.get(names[a]), B = sets.get(names[b]);
    let inter = 0;
    A.forEach((v) => B.has(v) && inter++);
    const uni = A.size + B.size - inter;
    if (inter >= 3) pairs.push([names[a], names[b], inter, inter / uni]);
  }
  pairs.sort((p, q) => q[3] - p[3] || q[2] - p[2]);
  const pairHtml = pairs.slice(0, 12).map(([a, b, inter, j]) => `<li><span class="sg" style="--c:${versionColor(dominantFamily(a))}">${esc(a)}</span> + <span class="sg" style="--c:${versionColor(dominantFamily(b))}">${esc(b)}</span> <span class="muted small">${inter} משותפים · חפיפה ${Math.round(j * 100)}%</span></li>`).join("");

  const byUnit = new Map();
  statements.forEach((st) => { if (!byUnit.has(st.unitIndex)) byUnit.set(st.unitIndex, []); byUnit.get(st.unitIndex).push(st); });
  const list = [...byUnit.entries()].map(([ui, sts]) => `<tr data-act="open-unit" data-unit="${ui}" data-tab="order"><td>${esc(unitLabel(units[ui]))}</td><td>${sts.length}</td><td>${sts.reduce((a, s) => a + s.witnesses.length, 0)}</td><td>${sts.map((s) => esc(s.subject + " " + s.relation + " " + s.anchor)).join(" ; ").slice(0, 120)}</td></tr>`).join("");

  return `
    <p class="muted">שינויי סדר המתועדים בהערות המהדיר ("סעיף X מופיע אחרי סעיף Y"): ${statements.length} שינויים ב-${unitSet.size} יחידות, ${mentions} אזכורים של כתבי יד. כל עמודה כתב יד, כל שורה שינוי סדר, והצבע הוא הגרסה של העד באותה יחידה. כתבי יד שחולקים אותם שינויי סדר נראים כעמודות עם אותו דפוס.</p>
    <div class="order-grid">
      <div><h4>אזכורים לפי גרסה</h4><div>${famHtml}</div><h4>כמה שינויי סדר מציין כל כתב יד</h4><div class="sg-counts">${witHtml}</div></div>
      <div><h4>זוגות כתבי יד עם הכי הרבה שינויי סדר משותפים</h4><ul class="plain">${pairHtml || "<li>—</li>"}</ul></div>
    </div>
    <h4>מטריצה</h4>${matrix}
    <h4>לפי יחידה (לחיצה פותחת את היחידה)</h4>
    <div class="sp-scroll"><table class="data-table"><thead><tr><th>יחידה</th><th>שינויי סדר</th><th>אזכורים</th><th>תיאור</th></tr></thead><tbody>${list}</tbody></table></div>`;
}

// ═════════════════════════════════════════════════════════════════════════════
//  SEARCH
// ═════════════════════════════════════════════════════════════════════════════

function renderSearch() {
  const d = x.search.data;
  let results = "";
  if (d) {
    const units = unitsAll();
    const rows = d.results
      .map((r) => {
        const unit = units[r.unitIndex];
        const hits = r.hits
          .slice(0, 8)
          .map((h) => `<div class="hit"><span class="app-sigla">${esc(h.witness)}</span> ${esc(h.before)} <mark>${esc(h.match)}</mark> ${esc(h.after)}</div>`)
          .join("");
        return `<article class="hit-card"><header><button type="button" data-act="open-block" data-unit="${r.unitIndex}" data-block="${r.blockIndex}">${esc(unitLabel(unit))} · בלוק ${r.blockIndex + 1}</button><span class="muted small">${r.hits.length} עדים</span></header>${hits}${r.hits.length > 8 ? `<div class="muted small">ועוד ${r.hits.length - 8}...</div>` : ""}</article>`;
      })
      .join("");
    results = `<p class="muted">${d.blocks} בלוקים, ${d.hits} מופעים${d.truncated ? " (מוצגים הראשונים בלבד)" : ""}.</p>${rows || "<p>לא נמצאו תוצאות.</p>"}`;
  }
  return `
    <section class="x-view" id="x-search">
      <div class="x-toolbar">
        <input type="search" id="x-search-q" placeholder="ביטוי לחיפוש בכל עדי הנוסח וכל היחידות" value="${escA(x.search.q)}">
        <label>זהות ${levelSelect("search-level", x.search.level)}</label>
        <button type="button" data-act="search-go">חפש</button>
      </div>
      <p class="muted">החיפוש על פני כל המהדורה, ברצף מילים. ברמת "בלי הבדלי כתיב" נמצאים גם כתיבים שונים של אותה מילה.</p>
      ${results}
    </section>`;
}

// ═════════════════════════════════════════════════════════════════════════════
//  WITNESSES
// ═════════════════════════════════════════════════════════════════════════════

function witnessTotals() {
  const ord = order();
  const stats = unitStats(x.families.level);
  const out = new Map(ord.map((s) => [s, { units: 0, blocks: 0, words: 0, gaps: 0, singular: 0 }]));
  stats.forEach((s) => {
    const seen = new Set();
    for (const block of s.unit.alignmentBlocks || []) {
      for (const row of block.rows || []) {
        const t = out.get(row.witness);
        if (!t) continue;
        if (row.isPlaceholder) { t.gaps += 1; continue; }
        const w = wordsOf(block, row.witness, ctx.isMarker);
        if (!w) continue;
        t.blocks += 1;
        t.words += w.length;
        seen.add(row.witness);
      }
    }
    seen.forEach((siglum) => (out.get(siglum).units += 1));
    s.singular.forEach((g) => out.get(g.witness) && (out.get(g.witness).singular += 1));
  });
  return out;
}

function renderWitnessTab() {
  const ord = order();
  const totals = witnessTotals();
  const whole = combineSimilarity(simParts(x.families.level));
  const n = whole.n;
  const sim = similarityValues(whole);
  const meanSim = (i) => {
    let a = 0, b = 0;
    for (let j = 0; j < n; j++) if (j !== i && whole.den[i * n + j] > 0) { a += whole.num[i * n + j]; b += whole.den[i * n + j]; }
    return b ? a / b : NaN;
  };
  const rows = ord
    .map((s, i) => ({ s, i, t: totals.get(s), m: meanSim(i), w: ctx.findWitness(s) }))
    .filter((r) => r.t.blocks > 0)
    .sort((a, b) => b.t.blocks - a.t.blocks);
  const table = rows
    .map((r) => `<tr data-act="witness-pick" data-s="${escA(r.s)}"${r.s === x.witness.siglum ? ' class="sel"' : ""}><td><strong>${esc(r.s)}</strong></td><td>${esc((r.w && r.w.fullName) || "")}</td><td>${esc((r.w && r.w.kind) || "")}</td><td>${r.t.units}</td><td>${r.t.blocks}</td><td>${r.t.words}</td><td>${r.t.gaps}</td><td>${r.t.singular}</td><td>${Number.isNaN(r.m) ? "—" : Math.round(r.m * 100) + "%"}</td></tr>`)
    .join("");

  let profile = "";
  const s = x.witness.siglum;
  if (s && ord.includes(s)) {
    const si = ord.indexOf(s);
    const near = ord
      .map((o, j) => ({ o, v: sim[si * n + j], sh: whole.shared[si * n + j] }))
      .filter((r) => r.o !== s && r.sh >= 50 && !Number.isNaN(r.v))
      .sort((a, b) => b.v - a.v);
    const nearHtml = near.slice(0, 8).map((r) => `<li><button type="button" data-act="witness-pick" data-s="${escA(r.o)}">${esc(r.o)}</button> ${Math.round(r.v * 100)}% <span class="muted small">(${r.sh} בלוקים)</span></li>`).join("");
    const farHtml = near.slice(-4).reverse().map((r) => `<li><button type="button" data-act="witness-pick" data-s="${escA(r.o)}">${esc(r.o)}</button> ${Math.round(r.v * 100)}%</li>`).join("");
    const base = ord.includes(x.witness.base) ? x.witness.base : ord[0];
    const bi = ord.indexOf(base);
    const parts = simParts(x.families.level);
    const stats = unitStats(x.families.level);
    const unitBars = stats
      .map((st, i) => {
        const p = parts[i];
        const den = p.den[si * n + bi];
        const v = den > 0 ? p.num[si * n + bi] / den : NaN;
        const ver = versionOfWitness(st.unit, s);
        return `<div class="ub" title="${escA(unitLabel(st.unit))}: ${Number.isNaN(v) ? "אין בלוקים משותפים" : Math.round(v * 100) + "%"}${ver ? " | " + ver.label : ""}"><button type="button" data-act="open-unit" data-unit="${i}" data-compare="${escA(s)}" data-with="${escA(base)}"><i style="height:${Number.isNaN(v) ? 0 : Math.round(v * 100)}%;background:${versionColor(ver)}"></i></button><span>${esc(ctx.unitBadge(st.unit.unitLabel))}</span></div>`;
      })
      .join("");
    const sing = [];
    stats.forEach((st) => st.singular.filter((g) => g.witness === s).forEach((g) => sing.push({ ...g, unitIndex: st.i })));
    const singHtml = sing
      .slice(0, 40)
      .map((g) => `<li><button type="button" data-act="open-block" data-unit="${g.unitIndex}" data-block="${g.blockIndex}">${esc(ctx.unitBadge(unitsAll()[g.unitIndex].unitLabel))}·${g.blockIndex + 1}</button> ${esc(g.text)} <span class="muted small">(בסיס: ${esc(g.baseText)})</span></li>`)
      .join("");
    const baseOpts = ord.filter((o) => totals.get(o).blocks > 0).map((o) => `<option value="${escA(o)}"${o === base ? " selected" : ""}>${esc(o)}</option>`).join("");
    profile = `
      <div class="profile">
        <h3>${esc(s)} - ${esc(witnessName(s))}</h3>
        <div class="prof-grid">
          <div><h4>הכי קרובים בטקסט</h4><ol>${nearHtml || "<li>—</li>"}</ol><h4>הכי רחוקים</h4><ol>${farHtml}</ol></div>
          <div><h4>דמיון ליחידה-אחר-יחידה מול <select data-act="witness-base">${baseOpts}</select></h4><div class="unit-bars">${unitBars}</div><div class="muted small">גובה העמודה = דמיון; הצבע = הגרסה ביחידה (לחיצה פותחת השוואה).</div></div>
        </div>
        <h4>קריאות יחידאיות (${sing.length})</h4><ul class="sing">${singHtml || "<li>אין</li>"}</ul>${sing.length > 40 ? `<div class="muted small">מוצגות 40 הראשונות.</div>` : ""}
      </div>`;
  }

  return `
    <section class="x-view" id="x-witness">
      <p class="muted">סיכום לכל עד נוסח על פני המהדורה: בכמה יחידות ובלוקים יש לו טקסט, כמה פערים, כמה קריאות יחידאיות (קריאה שרק הוא מחזיק ושונה מהרוב), ודמיון ממוצע לשאר העדים. לחיצה על שורה פותחת פרופיל.</p>
      ${profile}
      <div class="sp-scroll"><table class="data-table"><thead><tr><th>סיגלה</th><th>שם</th><th>סוג</th><th>יחידות</th><th>בלוקים</th><th>מילים</th><th>פערים</th><th>יחידאיות</th><th>דמיון ממוצע</th></tr></thead><tbody>${table}</tbody></table></div>
    </section>`;
}

// ═════════════════════════════════════════════════════════════════════════════
//  NOTES
// ═════════════════════════════════════════════════════════════════════════════

function renderNotes() {
  const units = unitsAll();
  const entries = Object.entries(x.notes)
    .map(([k, v]) => ({ k, unit: Number(k.split(":")[0]), block: Number(k.split(":")[1]), ...v }))
    .filter((e) => units[e.unit])
    .sort((a, b) => a.unit - b.unit || a.block - b.block);
  const rows = entries
    .map((e) => `<article class="note-card"><header><button type="button" data-act="open-block" data-unit="${e.unit}" data-block="${e.block}">${esc(unitLabel(units[e.unit]))} · בלוק ${e.block + 1}</button><button type="button" class="x-del" data-act="note-del" data-key="${escA(e.k)}" title="מחק">×</button></header>${e.text ? `<p>${esc(e.text)}</p>` : `<p class="muted">סימנייה בלבד</p>`}</article>`)
    .join("");
  return `
    <section class="x-view" id="x-notes">
      <div class="x-toolbar">
        <button type="button" data-act="notes-export">ייצוא הערות (JSON)</button>
        <label class="file-btn">ייבוא הערות<input type="file" accept=".json,application/json" data-act="notes-import" hidden></label>
      </div>
      <p class="muted">סימניות והערות נשמרות בדפדפן הזה בלבד. סמנו בלוק בכוכב (☆) בלשונית מהדורה או השוואה.</p>
      ${rows || "<p>עדיין אין הערות או סימניות.</p>"}
    </section>`;
}

function editNote(blockIndex) {
  const key = noteKey(unitIndexNow(), blockIndex);
  const cur = x.notes[key] || { star: false, text: "" };
  const text = window.prompt("הערה לבלוק (השאר ריק לסימנייה בלבד, בטל כדי להסיר):", cur.text || "");
  if (text === null) {
    if (cur.star || cur.text) delete x.notes[key];
    else x.notes[key] = { star: true, text: "" };
  } else {
    x.notes[key] = { star: true, text, ts: Date.now() };
  }
  save();
}

// ═════════════════════════════════════════════════════════════════════════════
//  dispatch
// ═════════════════════════════════════════════════════════════════════════════

export async function renderExtra(tab) {
  const c = getCtx().container();
  try {
    if (tab === "unit") c.innerHTML = renderUnitPage();
    else if (tab === "families") {
      if (x.families.sub !== "spread") {
        await ensureAllLoaded("טוען יחידות");
        if (getCtx().state().mainTab !== "families") return;
        c.innerHTML = `<p class="x-loading">מחשב...</p>`;
        await new Promise((r) => setTimeout(r, 15));
      }
      c.innerHTML = renderFamilies();
    } else if (tab === "search") c.innerHTML = renderSearch();
    else if (tab === "witness") {
      await ensureAllLoaded("טוען יחידות");
      if (getCtx().state().mainTab !== "witness") return;
      c.innerHTML = `<p class="x-loading">מחשב סטטיסטיקה...</p>`;
      await new Promise((r) => setTimeout(r, 15));
      c.innerHTML = renderWitnessTab();
    } else if (tab === "notes") c.innerHTML = renderNotes();
  } catch (error) {
    console.error(error);
    c.innerHTML = `<p>${esc(error.message || String(error))}</p>`;
  }
}

const rerender = () => renderExtra(getCtx().state().mainTab);

export function extraNeedsUnitLoaded(tab) {
  return tab === "unit";
}

async function onAction(target, event) {
  const act = target.dataset.act;
  const val = target.value;
  if (onUnitAction(act, target, val, rerender)) return;
  switch (act) {
    case "print": return window.print();
    case "goto": {
      const el = document.getElementById(target.dataset.target);
      if (el) el.scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }
    case "note": editNote(Number(target.dataset.block)); return rerender();
    case "open-unit": {
      const unit = Number(target.dataset.unit);
      if (target.dataset.compare) {
        const with_ = target.dataset.with;
        return openUnit(unit, with_ ? { mode: "compare", cmp: [with_, target.dataset.compare] } : { mode: "read", read: target.dataset.compare });
      }
      return openUnit(unit, { mode: target.dataset.tab || "read" });
    }
    case "open-block": return openUnit(Number(target.dataset.unit), { mode: "read", block: Number(target.dataset.block) });
    // families
    case "fam-sub": x.families.sub = target.dataset.sub; return rerender();
    case "fam-scope": x.families.scope = val; return rerender();
    case "fam-level": x.families.level = val; return rerender();
    case "fam-sort": x.families.sort = val; return rerender();
    case "pair": x.families.pair = { a: target.dataset.a, b: target.dataset.b }; return rerender();
    case "pair-compare": return openUnit(unitIndexNow(), { mode: "compare", cmp: [target.dataset.a, target.dataset.b] });
    case "diffs-csv": return download("units-differences.csv", diffsCsv(), "text/csv");
    // search
    case "search-go": {
      const input = document.getElementById("x-search-q");
      x.search.q = input ? input.value : x.search.q;
      await ensureAllLoaded("טוען יחידות");
      x.search.data = searchUnits(unitsAll(), x.search.q, { level: x.search.level, isMarker: getCtx().isMarker });
      return rerender();
    }
    case "search-level": x.search.level = val; return;
    // witness
    case "witness-pick": x.witness.siglum = target.dataset.s; return rerender();
    case "witness-base": x.witness.base = val; return rerender();
    // notes
    case "note-del": delete x.notes[target.dataset.key]; save(); return rerender();
    case "notes-export": return download("yovlei-zohar-notes.json", JSON.stringify(x.notes, null, 2), "application/json");
    case "notes-import": {
      const file = target.files && target.files[0];
      if (!file) return;
      const text = await file.text();
      try {
        Object.assign(x.notes, JSON.parse(text));
        save();
      } catch {
        window.alert("קובץ לא תקין");
      }
      return rerender();
    }
    default:
  }
}

function clearHighlights(c) {
  c.querySelectorAll(".hl").forEach((el) => el.classList.remove("hl"));
}

export function initExtra(context) {
  setCtx(context);
  loadSaved();
  applySettings();
  const c = context.container();

  c.addEventListener("click", (event) => {
    const target = event.target.closest ? event.target.closest("[data-act]") : null;
    if (!target) return;
    const tag = (target.tagName || "").toUpperCase();
    if (tag === "SELECT" || (tag === "INPUT" && target.type !== "button")) return; // handled by change
    onAction(target, event);
  });
  c.addEventListener("change", (event) => {
    const target = event.target.closest ? event.target.closest("[data-act]") : null;
    if (target) onAction(target, event);
  });
  c.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && event.target.id === "x-search-q") {
      const btn = c.querySelector('[data-act="search-go"]');
      if (btn) onAction(btn, event);
    }
  });
  // hovering a note number (or a highlighted word) lights up the matching text and note
  c.addEventListener("mouseover", (event) => {
    const t = event.target.closest ? event.target.closest("[data-n]") : null;
    const block = t && t.closest ? t.closest(".rd-block") : null;
    clearHighlights(c);
    if (!t || !block) return;
    const n = t.dataset.n;
    block.querySelectorAll(`[data-n="${n}"]`).forEach((el) => el.classList.add("hl"));
    block.querySelectorAll(".lem").forEach((el) => {
      if ((el.dataset.ns || "").includes(` ${n} `)) el.classList.add("hl");
    });
  });
  document.addEventListener("keydown", (event) => {
    if (event.target && ["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName)) return;
    if (context.state().mainTab !== "unit") return;
    if (event.key === "n") stepJump(1);
    else if (event.key === "p") stepJump(-1);
  });
}

/** called by main.js after the container was filled (scroll to a requested block) */
export function afterRender() {
  if (x.pendingScroll) {
    const el = document.getElementById(x.pendingScroll);
    x.pendingScroll = null;
    if (el) el.scrollIntoView({ block: "start" });
  }
}

export function adjustFont(delta) {
  x.settings.fontSize = Math.max(70, Math.min(200, x.settings.fontSize + delta));
  applySettings();
  save();
}

export function toggleDark() {
  x.settings.dark = !x.settings.dark;
  applySettings();
  save();
}

// permalink support -----------------------------------------------------------

// permalink support -----------------------------------------------------------
export function hashParams() {
  const p = unitHashParams();
  p.set("fs", x.families.sub);
  if (x.witness.siglum) p.set("ws", x.witness.siglum);
  return p;
}

export function applyHash(params) {
  applyUnitHash(params);
  if (["spread", "relations", "diffs", "order"].includes(params.get("fs"))) x.families.sub = params.get("fs");
  if (params.get("ws")) x.witness.siglum = params.get("ws");
}

export const __test = { x, cache, unitState, onAction, renderUnitPage };
