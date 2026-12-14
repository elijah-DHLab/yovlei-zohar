// unitpage.js - the unit page: continuous reading with apparatus (the opening view),
// comparison, full synopsis, documented order changes, and relations between manuscripts and groups.

import {
  wordsOf, rowOf, versionColor, unitVersionMap, canonSiglum, parseVersion, unitFamilyKeys, familyMembers,
  consensusCell, compareUnit, blockApparatus, unitCoverage, rowFootnotes, orderStatements, statementFamilies,
  unitSimilarity, familyRelations, familyBlockStrip
} from "./compare.js";
import { rowItems, buildReadings, diffRows } from "./readings.js";
import {
  ctx, x, cache, esc, escA, order, unitsAll, unitNow, unitIndexNow, unitLabel, witnessName, levelSelect,
  download, csvCell, starHtml, densityStrip, unitWitnessList, simColor, versionChip
} from "./common.js";
import { relationsBlock } from "./relviews.js";

const MODES = [
  ["read", "קריאה"],
  ["compare", "השוואה"],
  ["synopsis", "סינופסיס מלא"],
  ["order", "שינויי סדר"],
  ["relations", "קשרים בין קבוצות"]
];
const HEB = "אבגדהוזחטיכלמנסעפצקרשת";
const STATUS = {
  full: "מלא (90% ומעלה מהבלוקים)",
  partial: "חלקי (30%-90%)",
  fragment: "קטע (פחות מ-30%)",
  listed: "נזכר ביחידה, אך בלי טקסט",
  absent: "נעדר"
};

export const u = {
  forUnit: -1, mode: "read", read: "", sel: [], cmp: [], ref: "", level: "orthographic",
  showApp: true, showFn: true, showPages: true, fill: false, onlyDiff: false, group: true,
  pair: null, diffBlocks: [], diffPrefix: ""
};

let prepareLater = null;
const covCache = new WeakMap();
function coverageOf(unit) {
  if (unit.loaded === false) return new Map(); // text not fetched yet: do not cache an empty answer
  if (!covCache.has(unit)) covCache.set(unit, unitCoverage(unit, order(), ctx().isMarker));
  return covCache.get(unit);
}

const verOf = (unit, s) => unitVersionMap(unit).get(canonSiglum(s)) || null;
const chipSg = (unit, s) => `<span class="sg" style="--c:${versionColor(verOf(unit, s))}" title="${escA(witnessName(s))}">${esc(s)}</span>`;
const chipsSg = (unit, list, max = 9) =>
  list.slice(0, max).map((s) => chipSg(unit, s)).join("") + (list.length > max ? `<span class="muted small"> +${list.length - max}</span>` : "");

// ── per-unit defaults ────────────────────────────────────────────────────────

function availableList(unit) {
  const cov = coverageOf(unit);
  return [...cov.values()].filter((c) => c.text > 0).map((c) => c.siglum);
}

function prepare(unit) {
  const idx = unitIndexNow();
  if (unit.loaded === false || u.forUnit === idx) return;
  u.forUnit = idx;
  const cov = coverageOf(unit);
  const avail = availableList(unit);
  const best = [...avail].sort((a, b) => cov.get(b).coverage - cov.get(a).coverage || order().indexOf(a) - order().indexOf(b));
  u.read = avail.includes("MN") ? "MN" : best[0] || "";
  const strong = avail.filter((s) => cov.get(s).coverage >= 0.3);
  u.sel = strong.length ? strong : avail;
  const picks = u.read ? [u.read] : [];
  const seen = new Set(u.read && verOf(unit, u.read) ? [verOf(unit, u.read).family] : []);
  for (const s of avail) {
    if (picks.length >= 4) break;
    const v = verOf(unit, s);
    if (v && !seen.has(v.family)) { seen.add(v.family); picks.push(s); }
  }
  for (const s of avail) {
    if (picks.length >= 3) break;
    if (!picks.includes(s) && s !== "MR") picks.push(s);
  }
  u.cmp = picks;
  u.ref = u.read;
  u.pair = null;
}

function sanitize(unit) {
  const avail = new Set(availableList(unit));
  if (!avail.has(u.read)) u.read = [...avail][0] || "";
  u.sel = u.sel.filter((s) => avail.has(s));
  u.cmp = u.cmp.filter((s) => avail.has(s) || s.startsWith("fam:"));
  if (u.cmp.length === 0 && u.read) u.cmp = [u.read];
  if (u.ref !== "__majority__" && !u.cmp.includes(u.ref)) u.ref = u.cmp[0] || "";
}

const apparatusSigla = (unit) => [...new Set([...u.sel, u.read].filter(Boolean))];

// ── entities for the comparison (witnesses + version groups) ─────────────────

function entityList(unit) {
  const avail = availableList(unit);
  const witnesses = avail.map((s) => ({ id: s, type: "witness", label: s, members: [s], version: verOf(unit, s) }));
  const keys = unitFamilyKeys(unit);
  const families = [];
  for (const letter of keys.letters) {
    const members = familyMembers(unit, letter, avail);
    if (members.length) families.push({ id: `fam:${letter}`, type: "family", label: `גרסה ${letter} (הכול)`, members, version: parseVersion(`גרסה ${letter}`) });
  }
  for (const sub of keys.subs) {
    const members = familyMembers(unit, sub, avail);
    if (members.length) families.push({ id: `fam:${sub}`, type: "family", label: `גרסה ${sub}`, members, version: parseVersion(`גרסה ${sub}`) });
  }
  return { witnesses, families, all: [...witnesses, ...families] };
}

// ═════════════════════════════════════════════════════════════════════════════
//  availability panel
// ═════════════════════════════════════════════════════════════════════════════

function renderAvailability(unit) {
  const cov = coverageOf(unit);
  const list = [...cov.values()].filter((c) => c.status !== "absent");
  const ord = order();
  list.sort((a, b) => {
    const va = verOf(unit, a.siglum);
    const vb = verOf(unit, b.siglum);
    return (va ? va.family + va.sub : "~").localeCompare(vb ? vb.family + vb.sub : "~") || ord.indexOf(a.siglum) - ord.indexOf(b.siglum);
  });
  const reading = u.mode === "read";
  const selected = new Set(u.mode === "compare" ? u.cmp : u.sel);

  let lastGroup = null;
  const chips = list
    .map((c) => {
      const v = verOf(unit, c.siglum);
      const groupLabel = v ? v.label : "ללא שיוך גרסה";
      const has = c.text > 0;
      const pct = Math.round(c.coverage * 100);
      const tip = `${c.siglum} - ${witnessName(c.siglum)}\n${STATUS[c.status]}${has ? `\nטקסט ב-${c.text} מתוך ${c.blocks} בלוקים (${pct}%), ${c.words} מילים${c.gaps ? `, ${c.gaps} פערים` : ""}` : ""}${v ? `\n${v.label}` : ""}`;
      const body = `<span class="ver-dot" style="background:${versionColor(v)}"></span><span class="av-s">${esc(c.siglum)}</span>${has ? `<span class="av-pct">${pct}%</span><span class="cov-bar"><i style="width:${pct}%"></i></span>` : `<span class="av-pct">אין טקסט</span>`}`;
      if (!has) return { g: groupLabel, v, html: `<span class="av-chip st-${c.status}" title="${escA(tip)}">${body}</span>` };
      if (reading) {
        const isRead = u.read === c.siglum;
        const inApp = u.sel.includes(c.siglum);
        return { g: groupLabel, v, html: `<span class="av-chip st-${c.status}${isRead ? " reading" : ""}${inApp ? " sel" : ""}" title="${escA(tip)}"><button type="button" class="av-main" data-act="av-pick" data-s="${escA(c.siglum)}">${body}</button><button type="button" class="av-box${inApp ? " on" : ""}" data-act="av-toggle" data-s="${escA(c.siglum)}" title="${inApp ? "הסר מהאפרטוס" : "הכנס לאפרטוס"}">${inApp ? "✓" : ""}</button></span>` };
      }
      const on = selected.has(c.siglum);
      return { g: groupLabel, v, html: `<button type="button" class="av-chip st-${c.status}${on ? " sel" : ""}" data-act="av-toggle" data-s="${escA(c.siglum)}" title="${escA(tip)}">${body}<span class="av-box${on ? " on" : ""}">${on ? "✓" : ""}</span></button>` };
    });
  const groups = [];
  for (const item of chips) {
    let g = groups[groups.length - 1];
    if (!g || g.label !== item.g) {
      g = { label: item.g, v: item.v, items: [] };
      groups.push(g);
    }
    g.items.push(item.html);
  }
  const chipsHtml = groups
    .map((g) => `<div class="av-gbox"><div class="av-group"><i class="ver-dot" style="background:${versionColor(g.v)}"></i>${esc(g.label)} <span class="muted small">(${g.items.length})</span></div><div class="av-gchips">${g.items.join("")}</div></div>`)
    .join("");

  const keys = unitFamilyKeys(unit);
  const avail = availableList(unit);
  const famBtns = keys.letters
    .map((l) => {
      const members = familyMembers(unit, l, avail);
      return members.length ? `<button type="button" class="mini" data-act="av-family" data-f="${l}"><i class="ver-dot" style="background:${versionColor(parseVersion(`גרסה ${l}`))}"></i>גרסה ${l} (${members.length})</button>` : "";
    })
    .join("");

  const absent = [...cov.values()].filter((c) => c.status === "absent" && !c.siglum.match(/^\d+[A-Z]+$/)).map((c) => c.siglum);
  const counts = { full: 0, partial: 0, fragment: 0, listed: 0 };
  list.forEach((c) => (counts[c.status] += 1));

  // coverage map: witness x block
  const blocks = unit.alignmentBlocks || [];
  const withText = list.filter((c) => c.text > 0);
  const cw = Math.max(2, Math.min(7, Math.floor(700 / Math.max(blocks.length, 1))));
  const gotoPrefix = u.mode === "read" ? "rd-b-" : u.mode === "synopsis" ? "syn-b-" : "cmp-b-";
  const rowsSvg = withText
    .map((c, r) => {
      // run-length encode: one rect per stretch of blocks in the same state
      const cells = [];
      let start = 0;
      for (let b = 1; b <= blocks.length; b++) {
        if (b < blocks.length && c.perBlock[b] === c.perBlock[start]) continue;
        const st = c.perBlock[start];
        const fill = st === 1 ? versionColor(verOf(unit, c.siglum)) : st === 2 ? "#f1b6a8" : "#f1f4f8";
        const label = st === 1 ? "יש טקסט" : st === 2 ? "פער (מקף)" : "אין";
        cells.push(`<rect data-act="goto" data-target="${gotoPrefix}${start}" x="${70 + start * cw}" y="${r * 12}" width="${(b - start) * cw - (cw > 3 ? 1 : 0)}" height="10" fill="${fill}"><title>${esc(c.siglum)} · בלוקים ${start + 1}-${b}: ${label}</title></rect>`);
        start = b;
      }
      return `<text x="64" y="${r * 12 + 9}" font-size="9" text-anchor="end" fill="#1a2b3c">${esc(c.siglum)}</text>${cells.join("")}`;
    })
    .join("");
  const coverSvg = `<svg viewBox="0 0 ${70 + blocks.length * cw + 4} ${withText.length * 12 + 4}" width="${70 + blocks.length * cw + 4}" height="${withText.length * 12 + 4}" style="direction:ltr">${rowsSvg}</svg>`;

  const buttons = reading
    ? `<span class="muted small">לחיצה על שם = קריאה בכתב היד; התיבה ✓ = כלול באפרטוס.</span>`
    : "";

  return `
    <section class="avail">
      <div class="avail-head">
        <strong>מה יש ביחידה</strong>
        <span class="av-legend"><i class="lg st-full"></i>מלא ${counts.full} <i class="lg st-partial"></i>חלקי ${counts.partial} <i class="lg st-fragment"></i>קטע ${counts.fragment} <i class="lg st-listed"></i>נזכר בלי טקסט ${counts.listed}</span>
        <span class="avail-btns">
          <button type="button" class="mini" data-act="av-all">כל מי שיש לו טקסט</button>
          <button type="button" class="mini" data-act="av-full">רק מלאים וחלקיים</button>
          ${famBtns}
          <button type="button" class="mini" data-act="av-none">נקה</button>
          <button type="button" class="mini" data-act="av-invert">הפוך</button>
        </span>
      </div>
      <div class="av-groups">${chipsHtml}</div>
      ${buttons}
      <details class="cover-map"><summary>מפת כיסוי לפי בלוק (לחיצה על ריבוע קופצת לבלוק)</summary><div class="cover-scroll">${coverSvg}</div><div class="muted small">צבע = יש טקסט (בצבע הגרסה), ורוד = פער, אפור = אין כלל.</div></details>
      ${absent.length ? `<details class="av-absent"><summary>עדי נוסח אחרים במהדורה שאינם ביחידה זו (${absent.length})</summary><div>${absent.map((s) => `<span class="av-chip st-absent" title="${escA(witnessName(s))}"><span class="av-s">${esc(s)}</span></span>`).join("")}</div></details>` : ""}
    </section>`;
}

// ═════════════════════════════════════════════════════════════════════════════
//  READING (the opening view)
// ═════════════════════════════════════════════════════════════════════════════

function noteFor(i) {
  return x.notes[`${unitIndexNow()}:${i}`];
}

function renderReadingText(items, app, fns) {
  const refsAt = new Map();
  const covers = [];
  if (app) {
    for (const e of app.entries) {
      const pos = e.to > e.from ? e.to - 1 : e.from - 1;
      if (!refsAt.has(pos)) refsAt.set(pos, []);
      refsAt.get(pos).push(e.id);
      for (let k = e.from; k < e.to; k++) (covers[k] ||= []).push(e.id);
    }
  }
  const refHtml = (pos) => (refsAt.get(pos) || []).map((id) => `<sup class="app-ref" data-n="${id}">${id}</sup>`).join("");
  let out = refHtml(-1);
  let w = -1;
  for (const it of items) {
    if (it.t === "w") {
      w += 1;
      const cv = covers[w];
      out += cv ? `<span class="wd lem" data-ns=" ${cv.join(" ")} ">${esc(it.text)}</span>` : esc(it.text);
      out += refHtml(w) + " ";
    } else if (it.t === "page") {
      if (u.showPages) out += `<span class="pg">${esc(it.text)}</span> `;
    } else if (it.t === "fn") {
      if (u.showFn && it.text) {
        fns.push(it);
        const label = HEB[(fns.length - 1) % HEB.length] + (fns.length > HEB.length ? "'" : "");
        out += `<sup class="fn-ref" data-fn="${fns.length - 1}" title="${escA(it.text)}">${label}</sup> `;
      }
    } else if (it.t === "del") {
      out += `<del class="mdel" title="נמחק בכתב היד">${esc(it.text)}</del> `;
    } else if (it.t === "ref") {
      out += `<span class="bref">${esc(it.text)}</span> `;
    }
  }
  return out;
}

function renderApparatusBox(unit, app, block) {
  if (!app) return "";
  const rows = app.entries
    .map((e) => {
      const lines = e.readings
        .map((r) => {
          const text = r.type === "omit" ? `<em class="t-omit">חסר</em>` : r.type === "add" ? `<em class="t-add">הוסיף</em> ${esc(r.text)}` : esc(r.text);
          return `<div class="rline"><span class="rtxt t-${r.type}">${text}</span><span class="rwit">${chipsSg(unit, r.sigla)}</span></div>`;
        })
        .join("");
      const where = e.from === 0 ? "בתחילת הפסקה" : e.from >= app.baseWords.length ? "בסוף הפסקה" : `אחרי «${app.baseWords[e.from - 1]}»`;
      const lemma = e.lemma ? `<span class="app-lemma">${esc(shorten(e.lemma))}</span><span class="app-br">]</span>` : `<span class="muted small">${esc(where)}</span>`;
      return `<tr class="app-row" data-n="${e.id}"><td class="app-n">${e.id}</td><td class="app-lm">${lemma}</td><td class="app-rd">${lines}</td></tr>`;
    })
    .join("");
  const other = [];
  for (const s of apparatusSigla(unit)) {
    if (s === app.base) continue;
    for (const f of rowFootnotes(rowOf(block, s))) if (f.text) other.push({ s, text: f.text });
  }
  const sum = `${app.agree.length + app.entries.length ? "" : ""}<span class="agree">${app.agree.length + 1} כמו ${esc(app.base)}</span> · <span class="differ">${diffCountSet(app)} שונים</span>`;
  return `
    <div class="app-box">
      <div class="app-sum">${sum}</div>
      ${rows ? `<table class="app-table"><tbody>${rows}</tbody></table>` : `<div class="muted small">אין שוני בין העדים הנבחרים.</div>`}
      ${app.agree.length ? `<details class="app-same"><summary>זהים לנוסח הנקרא (${app.agree.length})</summary><div>${chipsSg(unit, app.agree, 99)}</div></details>` : ""}
      ${app.absent.length ? `<div class="app-absent">ללא טקסט בבלוק: ${chipsSg(unit, app.absent, 99)}</div>` : ""}
      ${other.length ? `<details class="app-fn-other"><summary>הערות המהדיר על עדים אחרים (${other.length})</summary>${other.map((o) => `<div class="fno">${chipSg(unit, o.s)} ${esc(o.text)}</div>`).join("")}</details>` : ""}
    </div>`;
}

function diffCountSet(app) {
  const set = new Set();
  app.entries.forEach((e) => e.readings.forEach((r) => r.sigla.forEach((s) => set.add(s))));
  return set.size;
}

function shorten(text, n = 6) {
  const w = String(text).split(" ");
  return w.length <= n * 2 ? text : `${w.slice(0, n).join(" ")} … ${w.slice(-n).join(" ")}`;
}

function renderRead(unit) {
  const blocks = unit.alignmentBlocks || [];
  if (!u.read) return `<p class="muted">אין ביחידה כתב יד עם טקסט.</p>`;
  const options = { baseSigla: u.read, sigla: apparatusSigla(unit), level: u.level, isMarker: ctx().isMarker, order: order() };
  const apps = u.showApp ? blocks.map((b) => blockApparatus(b, { ...options, baseSigla: u.read })) : [];
  const density = blocks.map((b, i) => (apps[i] && apps[i].base === u.read ? apps[i].entries.length : 0));
  const cov = coverageOf(unit).get(u.read);

  const body = blocks
    .map((block, i) => {
      const row = rowOf(block, u.read);
      const items = row && !row.isPlaceholder ? rowItems(row, ctx().isMarker) : [];
      const hasText = items.some((it) => it.t === "w");
      const note = noteFor(i);
      const star = starHtml(i);
      const noteHtml = note && note.text ? `<p class="my-note">✎ ${esc(note.text)}</p>` : "";
      if (!hasText) {
        const gapFns = row ? rowFootnotes(row).filter((f) => f.text) : [];
        const fill = u.fill ? consensusCell(block, apparatusSigla(unit), u.level, ctx().isMarker, order()) : null;
        const reason = row && row.isPlaceholder ? "פער בכתב היד (מקף במהדורה)" : "אין טקסט בבלוק זה";
        return `
          <article class="rd-block gap" id="rd-b-${i}">
            <div class="rd-gutter"><span class="ed-n">${i + 1}</span>${star}</div>
            <div class="rd-main">
              <div class="rd-gap">— ${esc(reason)} —</div>
              ${gapFns.map((f) => `<div class="fn-item gapfn"><span class="fn-n">!</span> ${esc(f.text)}</div>`).join("")}
              ${fill ? `<div class="rd-fill" title="מושלם מנוסח אחר"><span class="muted small">מושלם מ-${esc(fill.sigla[0])}: </span>${esc(fill.words.join(" "))}</div>` : ""}
              ${noteHtml}
            </div>
          </article>`;
      }
      const fns = [];
      const text = renderReadingText(items, apps[i], fns);
      const fnHtml = fns.length
        ? `<ol class="fn-list">${fns.map((f, k) => `<li class="fn-item" id="fn-${i}-${k}"><span class="fn-n">${HEB[k % HEB.length]}${k >= HEB.length ? "'" : ""}</span> ${esc(f.text)}</li>`).join("")}</ol>`
        : "";
      const aside = u.showApp ? `<aside class="rd-app">${apps[i] ? renderApparatusBox(unit, apps[i], block) : ""}</aside>` : "";
      return `
        <article class="rd-block${u.showApp ? "" : " no-app"}" id="rd-b-${i}">
          <div class="rd-gutter"><span class="ed-n">${i + 1}</span>${star}</div>
          <div class="rd-main"><div class="rd-text">${text}</div>${fnHtml}${noteHtml}</div>
          ${aside}
        </article>`;
    })
    .join("");

  return `
    <div class="x-toolbar">
      <span class="reader-now"><strong>קורא:</strong> ${chipSg(unit, u.read)} ${esc(witnessName(u.read))} <span class="muted small">· ${cov.text}/${cov.blocks} בלוקים, ${cov.words} מילים</span></span>
      <label class="chk"><input type="checkbox" data-act="rd-app"${u.showApp ? " checked" : ""}> אפרטוס</label>
      <label class="chk"><input type="checkbox" data-act="rd-fn"${u.showFn ? " checked" : ""}> הערות המהדיר</label>
      <label class="chk"><input type="checkbox" data-act="rd-pg"${u.showPages ? " checked" : ""}> מספרי דפים</label>
      <label class="chk"><input type="checkbox" data-act="rd-fill"${u.fill ? " checked" : ""}> השלם פערים מנוסח אחר</label>
      <label>זהות קריאות ${levelSelect("u-level", u.level)}</label>
      <button type="button" data-act="u-csv-app">ייצוא אפרטוס (CSV)</button>
      <button type="button" data-act="print">הדפסה</button>
    </div>
    ${u.showApp ? `<div class="muted small">צפיפות השוני בכל בלוק לעומת ${esc(u.read)} (לחיצה קופצת אליו)</div>${densityStrip(density, "rd-b-")}` : ""}
    <div class="rd-wrap">${body}</div>`;
}

function readingCsv(unit) {
  const rows = [["unit", "block", "base", "lemma_from", "lemma_to", "lemma", "reading", "type", "witnesses"].join(",")];
  (unit.alignmentBlocks || []).forEach((block, i) => {
    const app = blockApparatus(block, { baseSigla: u.read, sigla: apparatusSigla(unit), level: u.level, isMarker: ctx().isMarker, order: order() });
    if (!app) return;
    for (const e of app.entries) for (const r of e.readings) rows.push([unit.unitLabel, i + 1, app.base, e.from + 1, e.to, e.lemma, r.text, r.type, r.sigla.join(" ")].map(csvCell).join(","));
  });
  return "\ufeff" + rows.join("\r\n");
}

// ═════════════════════════════════════════════════════════════════════════════
//  COMPARE (columns, continuous)
// ═════════════════════════════════════════════════════════════════════════════

function cmpModel(unit) {
  const { all } = entityList(unit);
  const byId = new Map(all.map((e) => [e.id, e]));
  const entities = u.cmp.map((id) => byId.get(id)).filter(Boolean);
  const model = compareUnit(unit, entities, u.ref, { level: u.level, isMarker: ctx().isMarker, order: order() });
  return { model, entities, all };
}

function renderCompare(unit) {
  const { model, entities, all } = cmpModel(unit);
  const famChips = all
    .filter((e) => e.type === "family")
    .map((e) => `<button type="button" class="wchip fam${u.cmp.includes(e.id) ? " on" : ""}" data-act="cmp-fam" data-id="${escA(e.id)}" title="קריאת הרוב של ${escA(e.label)}"><i class="ver-dot" style="background:${versionColor(e.version)}"></i>${esc(e.label)} · ${e.members.length}</button>`)
    .join("");
  const refOptions = [`<option value="__majority__"${u.ref === "__majority__" ? " selected" : ""}>קריאת הרוב</option>`]
    .concat(entities.map((e) => `<option value="${escA(e.id)}"${u.ref === e.id ? " selected" : ""}>${esc(e.label)}</option>`))
    .join("");
  const strip = model.blocks.map((b) => (entities.length > 2 ? b.diffCount : b.diffCount ? 1 : 0));
  u.diffBlocks = model.blocks.filter((b) => b.diffCount > 0).map((b) => b.index);
  u.diffPrefix = "cmp-b-";

  const rows = model.blocks
    .filter((b) => !u.onlyDiff || b.diffCount > 0)
    .map((b) => {
      const cells = entities
        .map((e) => {
          const cell = b.cells.get(e.id);
          if (!cell) return `<div class="cmp-cell absent">—</div>`;
          const isRefEntity = e.id === model.refId && !b.refFallback;
          const parts = [];
          for (let k = 0; k <= cell.words.length; k++) {
            if (cell.ghosts && cell.ghosts[k]) parts.push(`<del class="cmp-ghost" title="חסר כאן לעומת נוסח הייחוס">${esc(cell.ghosts[k])}</del>`);
            if (k === cell.words.length) break;
            let cls = "w";
            if (isRefEntity) {
              const c = b.refMarks[k] || 0;
              if (c) cls += ` ref-${Math.min(c, 3)}`;
            } else if (cell.marks && cell.marks[k] === 1) cls += " sub";
            else if (cell.marks && cell.marks[k] === 2) cls += " add";
            parts.push(`<span class="${cls}">${esc(cell.words[k])}</span>`);
          }
          const tag = e.type === "family" && cell.total > 1 ? `<span class="cmp-support" title="עדים שנושאים קריאה זו">${cell.support}/${cell.total}</span>` : "";
          const sim = !isRefEntity && cell.diff ? `<span class="cmp-sim">${Math.round(cell.sim * 100)}%</span>` : "";
          return `<div class="cmp-cell">${parts.join(" ")} ${tag}${sim}</div>`;
        })
        .join("");
      const flag = b.refFallback ? `<span class="warn" title="נוסח הייחוס חסר בבלוק; הושווה לקריאת הרוב">*</span>` : "";
      return `<div class="cmp-row${b.index === u.focus ? " focus" : ""}" id="cmp-b-${b.index}" style="--cols:${entities.length}"><div class="cmp-n">${b.index + 1}${flag}${starHtml(b.index)}</div>${cells}</div>`;
    })
    .join("");
  const header = entities
    .map((e) => `<div class="cmp-h"><i class="ver-dot" style="background:${versionColor(e.version)}"></i>${esc(e.label)}${e.type === "witness" ? `<span class="muted small"> ${esc(witnessName(e.id))}</span>` : ""}<button type="button" class="x-del" data-act="av-toggle" data-s="${escA(e.id)}" title="הסר">×</button></div>`)
    .join("");

  return `
    <div class="x-toolbar">
      <label>נוסח ייחוס <select data-act="u-ref">${refOptions}</select></label>
      <label>זהות קריאות ${levelSelect("u-level", u.level)}</label>
      <label class="chk"><input type="checkbox" data-act="u-only"${u.onlyDiff ? " checked" : ""}> רק בלוקים עם הבדלים (${u.diffBlocks.length}/${model.blocks.length})</label>
      <button type="button" data-act="jump" data-d="-1">◀ הבדל קודם (p)</button>
      <button type="button" data-act="jump" data-d="1">הבדל הבא (n) ▶</button>
      <button type="button" data-act="u-csv-cmp">ייצוא CSV</button>
      <button type="button" data-act="print">הדפסה</button>
    </div>
    ${famChips ? `<div class="chip-row"><strong>הוספת גרסה שלמה (קריאת הרוב):</strong> ${famChips}</div>` : ""}
    <div class="cmp-legend"><span class="w sub">החלפה</span> <span class="w add">תוספת</span> <del class="cmp-ghost">חסר</del> <span class="w ref-1">מילה בייחוס ששונה אצל אחר</span></div>
    ${densityStrip(strip, "cmp-b-", Math.max(1, entities.length - 1))}
    <div class="cmp-scroll">
      <div class="cmp-head" style="--cols:${entities.length}"><div class="cmp-n">#</div>${header}</div>
      ${rows || `<p class="muted">אין בלוקים להצגה.</p>`}
    </div>`;
}

function compareCsv(unit) {
  const { model, entities } = cmpModel(unit);
  const rows = [["unit", "block", ...entities.map((e) => e.label), "differing_texts", "min_similarity"].join(",")];
  for (const b of model.blocks) rows.push([unit.unitLabel, b.index + 1, ...entities.map((e) => (b.cells.get(e.id) ? b.cells.get(e.id).words.join(" ") : "")), b.diffCount, b.minSim.toFixed(3)].map(csvCell).join(","));
  return "\ufeff" + rows.join("\r\n");
}

// ═════════════════════════════════════════════════════════════════════════════
//  SYNOPSIS (every selected manuscript against the reading one, block by block)
// ═════════════════════════════════════════════════════════════════════════════

function renderSynopsis(unit) {
  const blocks = unit.alignmentBlocks || [];
  const sel = new Set(apparatusSigla(unit));
  const body = [];
  const diffBlocks = [];
  blocks.forEach((block, i) => {
    const result = buildReadings(block, { level: u.level, isMarker: ctx().isMarker, witnesses: sel, preferredBase: u.read, order: order() });
    const differs = result.groups.length > 1;
    if (differs) diffBlocks.push(i);
    if (u.onlyDiff && !differs) return;
    if (!result.groups.length) return;

    let units = result.groups.map((g) => ({ g, members: g.members.map((m) => m.witness) }));
    if (!u.group) {
      units = [];
      for (const g of result.groups) for (const m of g.members) units.push({ g, members: [m.witness], row: m.row });
      units.sort((a, b) => Number(b.g.isBase) - Number(a.g.isBase) || order().indexOf(a.members[0]) - order().indexOf(b.members[0]));
    } else units.sort((a, b) => Number(b.g.isBase) - Number(a.g.isBase));

    const rows = units
      .map(({ g, members, row }) => {
        const repRow = row || g.rep;
        let html;
        if (g.isBase || !result.base) {
          html = rowItems(repRow, ctx().isMarker).filter((it) => it.t === "w").map((it) => esc(it.text)).join(" ");
        } else {
          const { words, hunks } = diffRows(result.base.rep, repRow, u.level, ctx().isMarker);
          const baseWords = diffRows(result.base.rep, result.base.rep, u.level, ctx().isMarker).words;
          const flagged = new Map();
          const omit = new Map();
          for (const h of hunks) {
            if (h.type === "omit") omit.set(h.from, baseWords.slice(h.baseFrom, h.baseTo).join(" "));
            else for (let k = h.from; k < h.to; k++) flagged.set(k, h.type);
          }
          const out = [];
          for (let k = 0; k <= words.length; k++) {
            if (omit.has(k)) out.push(`<del class="cmp-ghost">${esc(omit.get(k))}</del>`);
            if (k === words.length) break;
            const f = flagged.get(k);
            out.push(f ? `<span class="w ${f === "sub" ? "sub" : "add"}">${esc(words[k])}</span>` : esc(words[k]));
          }
          html = out.join(" ");
        }
        const fam = verOf(unit, members[0]);
        return `<div class="syn-row${g.isBase ? " base" : ""}" style="--c:${versionColor(fam)}"><div class="syn-wit">${g.isBase ? `<span class="syn-tag">בסיס</span>` : ""}${chipsSg(unit, members, 12)}</div><div class="syn-text">${html}</div></div>`;
      })
      .join("");
    const missing = [...sel].filter((s) => !rowOf(block, s) || rowOf(block, s).isPlaceholder || !wordsOf(block, s, ctx().isMarker));
    body.push(`
      <article class="syn-block" id="syn-b-${i}">
        <header><span class="ed-n">${i + 1}</span>${starHtml(i)}<span class="muted small">${result.groups.length} קריאות · ${result.baseSource === "preferred" ? `בסיס ${esc(u.read)}` : "בסיס: קריאת הרוב"}</span></header>
        ${rows}
        ${missing.length ? `<div class="app-absent">ללא טקסט: ${chipsSg(unit, missing, 99)}</div>` : ""}
      </article>`);
  });
  u.diffBlocks = diffBlocks;
  u.diffPrefix = "syn-b-";
  const strip = blocks.map((b, i) => (diffBlocks.includes(i) ? buildReadings(b, { level: u.level, isMarker: ctx().isMarker, witnesses: sel, preferredBase: u.read, order: order() }).groups.length : 0));

  return `
    <div class="x-toolbar">
      <span class="reader-now"><strong>בסיס להשוואה:</strong> ${u.read ? chipSg(unit, u.read) : ""}</span>
      <label>זהות קריאות ${levelSelect("u-level", u.level)}</label>
      <label class="chk"><input type="checkbox" data-act="u-group"${u.group ? " checked" : ""}> קבץ עדים עם נוסח זהה</label>
      <label class="chk"><input type="checkbox" data-act="u-only"${u.onlyDiff ? " checked" : ""}> רק בלוקים עם הבדלים (${diffBlocks.length}/${blocks.length})</label>
      <button type="button" data-act="print">הדפסה</button>
    </div>
    <div class="cmp-legend"><span class="w sub">החלפה</span> <span class="w add">תוספת</span> <del class="cmp-ghost">חסר</del> <span class="muted small">הצבע בצד כל שורה = הגרסה של העד</span></div>
    ${densityStrip(strip, "syn-b-")}
    <div class="syn-wrap">${body.join("") || `<p class="muted">אין בלוקים להצגה.</p>`}</div>`;
}

// ═════════════════════════════════════════════════════════════════════════════
//  ORDER CHANGES (documented in the editor's footnotes)
// ═════════════════════════════════════════════════════════════════════════════

export function orderMatrix(statements, unitOf, sigla, titleOf) {
  const cell = 15;
  const rowLabelW = 250;
  const head = 40;
  const cols = sigla;
  const rowsSvg = statements
    .map((st, r) => {
      const has = new Set(st.witnesses.map((w) => w.siglum));
      const unit = unitOf(st);
      const cells = cols
        .map((s, c) => {
          const v = verOf(unit, s);
          const on = has.has(s);
          return `<rect x="${rowLabelW + c * cell}" y="${head + r * cell}" width="${cell - 1}" height="${cell - 1}" rx="3" fill="${on ? versionColor(v) : "#f1f4f8"}"><title>${esc(s)}: ${on ? "מציין שינוי סדר זה" : "לא מציין"}</title></rect>`;
        })
        .join("");
      return `<text x="${rowLabelW - 6}" y="${head + r * cell + 11}" font-size="10" text-anchor="end" fill="#1a2b3c">${esc(titleOf(st))}</text>${cells}`;
    })
    .join("");
  const colLabels = cols
    .map((s, c) => `<text transform="translate(${rowLabelW + c * cell + 11},${head - 4}) rotate(-70)" font-size="9" fill="#1a2b3c">${esc(s)}</text>`)
    .join("");
  const W = rowLabelW + cols.length * cell + 10;
  const H = head + statements.length * cell + 6;
  return `<div class="order-scroll"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="direction:ltr">${colLabels}${rowsSvg}</svg></div>`;
}

function renderOrder(unit) {
  const idx = unitIndexNow();
  const statements = orderStatements(unit, idx);
  const avail = availableList(unit);
  if (!statements.length) {
    return `<div class="empty-state"><h4>לא תועדו שינויי סדר ביחידה זו</h4><p class="muted">בהערות המהדיר של יחידה זו אין הערות מהסוג "סעיף X מופיע אחרי סעיף Y". ב"משפחות" > "שינויי סדר" אפשר לראות את כל שינויי הסדר המתועדים במהדורה.</p></div>`;
  }
  const mentioned = new Set(statements.flatMap((s) => s.witnesses.map((w) => w.siglum)));
  const verKey = (s) => (verOf(unit, s) ? verOf(unit, s).family + verOf(unit, s).sub : "~");
  const sigla = avail.filter((s) => mentioned.has(s) || u.sel.includes(s)).sort((a, b) => verKey(a).localeCompare(verKey(b)) || order().indexOf(a) - order().indexOf(b));
  const matrix = orderMatrix(statements, () => unit, sigla, (st) => `${st.subject} ${st.relation} ${shorten(st.anchor, 3)}`);

  const cards = statements
    .map((st) => {
      const fams = [...statementFamilies(st, unit).entries()].sort();
      const famText = fams.map(([f, n]) => `<span class="fam-count"><i class="ver-dot" style="background:${versionColor(f === "?" ? null : parseVersion(`גרסה ${f}`))}"></i>${f === "?" ? "ללא שיוך" : "גרסה " + f}: ${n}</span>`).join("");
      const others = avail.filter((s) => !st.witnesses.some((w) => w.siglum === s));
      return `
        <article class="order-card">
          <header><span class="order-main"><strong>${esc(st.subject)}</strong> מופיע <strong>${esc(st.relation)}</strong> ${esc(st.anchor)}</span>
            <button type="button" class="mini" data-act="goto-block" data-block="${st.blocks[0]}">לבלוק ${st.blocks[0] + 1} בקריאה</button></header>
          <div class="order-wit"><span class="muted small">כתבי יד שמציינים זאת (${st.witnesses.length}):</span> ${chipsSg(unit, st.witnesses.map((w) => w.siglum), 30)}</div>
          <div class="order-fam">${famText}</div>
          ${st.rests.length ? `<div class="order-rest">${st.rests.map(esc).join(" · ")}</div>` : ""}
          ${st.variants.length > 1 ? `<div class="order-var muted small" title="מספרי הסעיפים בהערות שונים בין כתבי היד; הצירוף נקבע לפי האות העברית">נוסחי ההערה בכתבי היד: ${st.variants.map(esc).join(" | ")}</div>` : ""}
          <details class="app-same"><summary>כתבי יד נוכחים ביחידה שאינם מציינים זאת (${others.length})</summary><div>${chipsSg(unit, others, 99)}</div></details>
        </article>`;
    })
    .join("");

  const counts = new Map();
  statements.forEach((st) => st.witnesses.forEach((w) => counts.set(w.siglum, (counts.get(w.siglum) || 0) + 1)));
  const perWit = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([s, n]) => `<span class="sg-count">${chipSg(unit, s)}×${n}</span>`).join(" ");

  // pairs of witnesses that share most order changes
  const pairs = new Map();
  statements.forEach((st) => {
    const ws = st.witnesses.map((w) => w.siglum);
    for (let a = 0; a < ws.length; a++) for (let b = a + 1; b < ws.length; b++) {
      const key = [ws[a], ws[b]].sort().join("|");
      pairs.set(key, (pairs.get(key) || 0) + 1);
    }
  });
  const topPairs = [...pairs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => `<li>${k.split("|").map((s) => chipSg(unit, s)).join(" + ")} <span class="muted small">שותפים ל-${n} שינויי סדר</span></li>`).join("");

  return `
    <p class="muted">שינויי הסדר נלקחים מהערות המהדיר ("סעיף X מופיע אחרי סעיף Y"). כל עמודה היא כתב יד (צבוע לפי גרסה) וכל שורה שינוי סדר אחד. כתבי יד שחולקים אותו שינוי סדר, ובמיוחד בקבוצות, הם ראיה לקרבה ביניהם.</p>
    <h4>מטריצת שינויי סדר</h4>
    ${matrix}
    <div class="order-grid">
      <div><h4>כל שינוי סדר ומי שמציין אותו</h4>${cards}</div>
      <div><h4>כמה שינויי סדר מציין כל כתב יד</h4><div class="sg-counts">${perWit}</div><h4>זוגות שחולקים הכי הרבה שינויי סדר</h4><ul class="plain">${topPairs || "<li>—</li>"}</ul></div>
    </div>`;
}

// ═════════════════════════════════════════════════════════════════════════════
//  RELATIONS between manuscripts and groups
// ═════════════════════════════════════════════════════════════════════════════

function renderRelations(unit) {
  const idx = unitIndexNow();
  const ord = order();
  const siglaIndex = new Map(ord.map((s, i) => [s, i]));
  const key = `${u.level}:${idx}`;
  if (!cache.sim.has(key)) cache.sim.set(key, unitSimilarity(unit, siglaIndex, u.level, ctx().isMarker));
  const part = cache.sim.get(key);
  const n = part.n;
  const chosen = u.sel.filter((s) => siglaIndex.has(s));
  const active = chosen.map((s) => siglaIndex.get(s)).filter((i) => {
    let sh = 0;
    for (let j = 0; j < n; j++) sh += part.shared[i * n + j];
    return sh >= 3;
  });
  if (active.length < 3) return `<p class="muted">נדרשים לפחות שלושה כתבי יד נבחרים עם בלוקים משותפים. בחרו עדים בלוח שלמעלה.</p>`;

  const versionOf = (i) => verOf(unit, ord[i]);
  const rel = relationsBlock(part, active, versionOf, { pairAct: "upair" });
  const sigla = active.map((i) => ord[i]);
  const fr = familyRelations(unit, part, siglaIndex, sigla);
  const pct = (v) => (Number.isNaN(v) ? "—" : `${Math.round(v * 100)}%`);

  // family x family
  const famHead = fr.families.map((f) => `<th><i class="ver-dot" style="background:${versionColor(parseVersion(`גרסה ${f}`))}"></i>${f}</th>`).join("");
  const famRows = fr.families
    .map((a) => `<tr><th><i class="ver-dot" style="background:${versionColor(parseVersion(`גרסה ${a}`))}"></i>גרסה ${a} <span class="muted small">(${fr.byFamily.get(a).length})</span></th>${fr.families.map((b) => {
      const v = fr.familyToFamily.get(`${a}|${b}`);
      return `<td style="background:${simColor(v)}" class="${a === b ? "diag" : ""}">${pct(v)}</td>`;
    }).join("")}</tr>`)
    .join("");

  // witness x family
  const witRows = sigla
    .map((s) => {
      const own = verOf(unit, s);
      const row = fr.witnessToFamily.get(s);
      let best = null;
      for (const [f, v] of row) if (!Number.isNaN(v) && (best === null || v > best.v)) best = { f, v };
      const mismatch = own && best && best.f !== own.family;
      return `<tr><th>${chipSg(unit, s)} <span class="muted small">${own ? own.label : "ללא שיוך"}</span></th>${fr.families.map((f) => {
        const v = row.get(f);
        return `<td style="background:${simColor(v)}" class="${best && best.f === f ? "best" : ""}">${pct(v)}</td>`;
      }).join("")}<td>${best ? `גרסה ${best.f}` : "—"}${mismatch ? ` <span class="warn" title="הטקסט קרוב יותר לגרסה אחרת מזו שהמהדיר שייך">⚠ שונה משיוך המהדיר</span>` : ""}</td></tr>`;
    })
    .join("");

  // block strips between family pairs
  const strips = [];
  for (let a = 0; a < fr.families.length; a++) for (let b = a + 1; b < fr.families.length; b++) {
    const vals = familyBlockStrip(unit, fr.byFamily.get(fr.families[a]), fr.byFamily.get(fr.families[b]), u.level, ctx().isMarker, ord);
    const w = Math.max(1, Math.min(6, Math.floor(700 / Math.max(vals.length, 1))));
    const bars = vals.map((v, i) => `<rect data-act="goto" data-target="syn-b-${i}" x="${i * w}" y="0" width="${Math.max(w - 1, 1)}" height="22" fill="${Number.isNaN(v) ? "#e6eaf0" : simColor(v)}"><title>בלוק ${i + 1}: ${Number.isNaN(v) ? "אין נתון" : Math.round(v * 100) + "% דמיון"}</title></rect>`).join("");
    strips.push(`<div class="strip-row"><span class="strip-lbl"><i class="ver-dot" style="background:${versionColor(parseVersion(`גרסה ${fr.families[a]}`))}"></i>${fr.families[a]} ↔ <i class="ver-dot" style="background:${versionColor(parseVersion(`גרסה ${fr.families[b]}`))}"></i>${fr.families[b]}</span><svg viewBox="0 0 ${vals.length * w} 22" preserveAspectRatio="none" style="width:100%;height:22px">${bars}</svg></div>`);
  }

  const agreement = Number.isNaN(rel.within) || Number.isNaN(rel.between)
    ? "אין מספיק שיוכי גרסה ביחידה זו."
    : `דמיון בתוך אותה גרסה: <strong>${pct(rel.within)}</strong> · בין גרסאות שונות: <strong>${pct(rel.between)}</strong>`;

  let pairHtml = "";
  if (u.pair) {
    const ia = siglaIndex.get(u.pair.a), ib = siglaIndex.get(u.pair.b);
    const den = part.den[ia * n + ib];
    pairHtml = `<div class="pair-box"><strong>${esc(u.pair.a)}</strong> ↔ <strong>${esc(u.pair.b)}</strong>: דמיון ${den ? Math.round((part.num[ia * n + ib] / den) * 100) + "%" : "—"} על פני ${part.shared[ia * n + ib]} בלוקים. <button type="button" data-act="u-pair-compare" data-a="${escA(u.pair.a)}" data-b="${escA(u.pair.b)}">השווה את שני הנוסחים</button></div>`;
  }

  return `
    <div class="x-toolbar"><label>זהות קריאות ${levelSelect("u-level", u.level)}</label></div>
    <p class="muted">הקשרים מחושבים מהטקסט של היחידה, על העדים שנבחרו בלוח. ${agreement}</p>
    ${pairHtml}
    ${rel.html}
    <div class="rel-grid">
      <div class="rel-box"><h4>יחס בין הגרסאות (קבוצות)</h4><table class="mx"><thead><tr><th></th>${famHead}</tr></thead><tbody>${famRows}</tbody></table><div class="muted small">דמיון ממוצע בין חברי הקבוצות. האלכסון = בתוך הקבוצה.</div></div>
      <div class="rel-box"><h4>איפה הגרסאות נבדלות לאורך היחידה</h4>${strips.join("") || "<p class='muted'>דרושות שתי גרסאות לפחות.</p>"}<div class="muted small">כהה = קריאות הרוב של שתי הגרסאות דומות בבלוק; בהיר = שונות. לחיצה קופצת לבלוק בסינופסיס.</div></div>
    </div>
    <div class="rel-box"><h4>כל כתב יד מול כל גרסה</h4><div class="sp-scroll"><table class="mx wide"><thead><tr><th>כתב יד</th>${famHead}<th>הגרסה הקרובה ביותר</th></tr></thead><tbody>${witRows}</tbody></table></div></div>`;
}

// ═════════════════════════════════════════════════════════════════════════════
//  page
// ═════════════════════════════════════════════════════════════════════════════

export function renderUnitPage() {
  const unit = unitNow();
  if (!unit) return `<p>אין יחידה.</p>`;
  applyPending();
  prepare(unit);
  sanitize(unit);
  const cov = coverageOf(unit);
  const used = [...cov.values()].filter((c) => c.text > 0).length;
  const keys = unitFamilyKeys(unit);
  const intro = (unit.introduction || []).map((l) => (l.tokens ? l.tokens.map((t) => t.text || "").join("") : l.text || "")).filter(Boolean);
  const idx = unitIndexNow();
  const total = unitsAll().length;

  const modeBar = MODES.map(([id, label]) => `<button type="button" class="mode-btn${u.mode === id ? " active" : ""}" data-act="mode" data-mode="${id}">${label}</button>`).join("");
  let content = "";
  if (u.mode === "read") content = renderRead(unit);
  else if (u.mode === "compare") content = renderCompare(unit);
  else if (u.mode === "synopsis") content = renderSynopsis(unit);
  else if (u.mode === "order") content = renderOrder(unit);
  else content = renderRelations(unit);

  return `
    <section class="x-view unit-page" id="x-unit">
      <header class="unit-head">
        <button type="button" class="step" data-act="unit-step" data-d="-1"${idx <= 0 ? " disabled" : ""}>▶ הקודמת</button>
        <div class="unit-titles">
          <span class="u-letter">${esc(String(unit.unitLabel || "").replace(/[\[\]]/g, ""))}</span>
          <div><h2>${esc(unit.title || "")}</h2>
            <div class="unit-meta"><span class="pill">${(unit.alignmentBlocks || []).length} בלוקים</span><span class="pill">${used} כתבי יד עם טקסט</span>${keys.letters.length ? `<span class="pill">גרסאות ${keys.letters.map((l) => `<span class="ver-tag" style="background:${versionColor(parseVersion(`גרסה ${l}`))}">${l}</span>`).join("")}</span>` : `<span class="pill muted">ללא שיוך גרסאות</span>`}${unit.titleRange ? `<span class="pill">${esc(unit.titleRange)}</span>` : ""}</div></div>
        </div>
        <button type="button" class="step" data-act="unit-step" data-d="1"${idx >= total - 1 ? " disabled" : ""}>הבאה ◀</button>
      </header>
      ${intro.length ? `<details class="unit-intro"><summary>מבוא ליחידה</summary>${intro.map((t) => `<p>${esc(t)}</p>`).join("")}</details>` : ""}
      <nav class="mode-bar">${modeBar}</nav>
      ${renderAvailability(unit)}
      <div class="mode-content">${content}</div>
    </section>`;
}

// ── actions ──────────────────────────────────────────────────────────────────

export function openUnit(unitIndex, opts = {}) {
  ctx().selectUnit(unitIndex);
  u.forUnit = -1; // recompute defaults once the unit's text is available
  if (opts.mode) u.mode = opts.mode;
  prepareLater = { read: opts.read || null, cmp: opts.cmp || null, idx: unitIndex };
  if (opts.block !== undefined) x.pendingScroll = `${u.mode === "compare" ? "cmp-b-" : u.mode === "synopsis" ? "syn-b-" : "rd-b-"}${opts.block}`;
  ctx().setTab("unit");
}

function jump(direction) {
  const list = u.diffBlocks;
  if (!list || !list.length) return;
  const cur = u.focus;
  const next = direction > 0 ? list.find((i) => i > cur) ?? list[0] : [...list].reverse().find((i) => i < cur) ?? list[list.length - 1];
  u.focus = next;
  const prev = document.querySelector && document.querySelector(".cmp-row.focus");
  if (prev) prev.classList.remove("focus");
  const target = document.getElementById(`${u.diffPrefix}${next}`);
  if (target) {
    if (target.classList) target.classList.add("focus");
    target.scrollIntoView({ block: "center", behavior: "smooth" });
  }
}

export function stepJump(direction) {
  if (ctx().state().mainTab === "unit" && (u.mode === "compare" || u.mode === "synopsis")) jump(direction);
}

/** returns true when the action belongs to the unit page */
export function onUnitAction(act, target, value, rerender) {
  const unit = unitNow();
  const checked = target.checked;
  const s = target.dataset ? target.dataset.s : undefined;
  const toggle = (list, v) => (list.includes(v) ? list.filter((q) => q !== v) : [...list, v]);
  switch (act) {
    case "mode": u.mode = target.dataset.mode; break;
    case "unit-step": ctx().selectUnit(unitIndexNow() + Number(target.dataset.d)); ctx().setTab("unit"); return true;
    case "av-pick": u.read = s; if (!u.sel.includes(s)) u.sel = [...u.sel, s]; break;
    case "av-toggle":
      if (u.mode === "compare") u.cmp = toggle(u.cmp, s);
      else u.sel = toggle(u.sel, s);
      break;
    case "av-all": if (u.mode === "compare") u.cmp = availableList(unit).slice(0, 8); else u.sel = availableList(unit); break;
    case "av-full": {
      const cov = coverageOf(unit);
      const list = availableList(unit).filter((q) => cov.get(q).coverage >= 0.3);
      if (u.mode === "compare") u.cmp = list.slice(0, 8); else u.sel = list;
      break;
    }
    case "av-none": if (u.mode === "compare") u.cmp = u.read ? [u.read] : []; else u.sel = u.read ? [u.read] : []; break;
    case "av-invert": {
      const avail = availableList(unit);
      if (u.mode === "compare") u.cmp = avail.filter((q) => !u.cmp.includes(q)).slice(0, 8);
      else u.sel = avail.filter((q) => !u.sel.includes(q));
      break;
    }
    case "av-family": {
      const members = familyMembers(unit, target.dataset.f, availableList(unit));
      if (u.mode === "compare") u.cmp = members.slice(0, 8); else u.sel = members;
      break;
    }
    case "cmp-fam": u.cmp = toggle(u.cmp, target.dataset.id); break;
    case "rd-app": u.showApp = checked; break;
    case "rd-fn": u.showFn = checked; break;
    case "rd-pg": u.showPages = checked; break;
    case "rd-fill": u.fill = checked; break;
    case "u-level": u.level = value; break;
    case "u-ref": u.ref = value; break;
    case "u-only": u.onlyDiff = checked; break;
    case "u-group": u.group = checked; break;
    case "jump": jump(Number(target.dataset.d)); return true;
    case "u-csv-app": download(`apparatus-${unit.unitLabel}.csv`, readingCsv(unit), "text/csv"); return true;
    case "u-csv-cmp": download(`comparison-${unit.unitLabel}.csv`, compareCsv(unit), "text/csv"); return true;
    case "goto-block": u.mode = "read"; x.pendingScroll = `rd-b-${target.dataset.block}`; break;
    case "upair": u.pair = { a: target.dataset.a, b: target.dataset.b }; break;
    case "u-pair-compare": u.mode = "compare"; u.cmp = [target.dataset.a, target.dataset.b]; u.ref = target.dataset.a; break;
    default: return false;
  }
  rerender();
  return true;
}

// ── permalink ────────────────────────────────────────────────────────────────

export function unitHashParams() {
  const p = new URLSearchParams();
  p.set("um", u.mode);
  if (u.read) p.set("ur", u.read);
  if (u.cmp.length) p.set("uc", u.cmp.join(","));
  p.set("ul", u.level);
  return p;
}

export function applyUnitHash(params) {
  if (MODES.some(([m]) => m === params.get("um"))) u.mode = params.get("um");
  if (["exact", "graphic", "orthographic"].includes(params.get("ul"))) u.level = params.get("ul");
  const idx = ctx().state().selectedUnitIndex;
  if (params.get("ur") || params.get("uc")) {
    u.forUnit = -1;
    prepareLater = { read: params.get("ur"), cmp: params.get("uc") ? params.get("uc").split(",").filter(Boolean) : null, idx };
  }
}

export function applyPending() {
  if (!prepareLater) return;
  const unit = unitNow();
  if (!unit || unit.loaded === false) return;
  prepare(unit);
  if (prepareLater.read) u.read = prepareLater.read;
  if (prepareLater.cmp && prepareLater.cmp.length) {
    u.cmp = prepareLater.cmp;
    u.ref = prepareLater.cmp[0];
  }
  prepareLater = null;
}
