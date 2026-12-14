// common.js - shared context, state and small helpers for extra.js / unitpage.js / relviews.js

import { versionColor, unitVersionMap, canonSiglum, parseVersion } from "./compare.js";

let context = null;
export const setCtx = (c) => (context = c);
export const ctx = () => context;

export const x = {
  families: { sub: "spread", level: "orthographic", scope: "all", pair: null, sort: "unit" },
  search: { q: "", level: "orthographic", data: null },
  witness: { siglum: "", base: "MN" },
  notes: {},
  settings: { fontSize: 100, dark: false },
  pendingScroll: null
};

export const cache = { sim: new Map(), stats: new Map(), loading: false };

export const esc = (v) => context.escapeHtml(v);
export const escA = (v) => context.escapeAttr(v);
export const order = () => (context.data().witnesses || []).map((w) => w.siglum);
export const unitsAll = () => context.data().units || [];
export const unitNow = () => context.currentUnit();
export const unitIndexNow = () => context.state().selectedUnitIndex;
export const unitLabel = (unit) => `${context.unitBadge(unit.unitLabel)} ${unit.title || ""}`.trim();
export const witnessName = (s) => {
  const w = context.findWitness(s);
  return w && w.fullName ? w.fullName : s;
};

export const LEVELS = [
  ["exact", "מדויק"],
  ["graphic", "בלי ניקוד ופיסוק"],
  ["orthographic", "בלי הבדלי כתיב"]
];

export const levelSelect = (act, value) =>
  `<select data-act="${act}">${LEVELS.map(([v, l]) => `<option value="${v}"${v === value ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`;

const STORAGE_KEY = "yz-extra-v1";

export function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ notes: x.notes, settings: x.settings }));
  } catch {
    /* storage may be unavailable */
  }
}

export function loadSaved() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (raw) {
      if (raw.notes) x.notes = raw.notes;
      if (raw.settings) x.settings = { ...x.settings, ...raw.settings };
    }
  } catch {
    /* ignore corrupt storage */
  }
}

export function download(name, text, type) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export const noteKey = (unitIndex, blockIndex) => `${unitIndex}:${blockIndex}`;

export function starHtml(blockIndex) {
  const n = x.notes[noteKey(unitIndexNow(), blockIndex)];
  const on = n && (n.star || n.text);
  return `<button class="star-btn${on ? " on" : ""}" type="button" data-act="note" data-block="${blockIndex}" title="סימנייה / הערה">${on ? "★" : "☆"}</button>`;
}

export function versionChip(version, text) {
  return `<span class="ver-dot" style="background:${versionColor(version)}"></span>${esc(text || (version ? version.label : ""))}`;
}

export function densityStrip(values, prefix, maxValue) {
  const max = maxValue || Math.max(1, ...values);
  const w = Math.max(1, Math.min(6, Math.floor(900 / Math.max(values.length, 1))));
  const bars = values
    .map((v, i) => {
      const h = Math.round((v / max) * 30);
      const color = v === 0 ? "#2f7d4f" : v / max < 0.34 ? "#9ccf9f" : v / max < 0.67 ? "#e6c15a" : "#c2562a";
      return `<rect data-act="goto" data-target="${prefix}${i}" x="${i * w}" y="${32 - Math.max(h, 2)}" width="${Math.max(w - 1, 1)}" height="${Math.max(h, 2)}" fill="${color}"><title>בלוק ${i + 1}: ${v}</title></rect>`;
    })
    .join("");
  return `<svg class="density-strip" viewBox="0 0 ${values.length * w} 34" preserveAspectRatio="none" style="width:100%;height:40px">${bars}</svg>`;
}

/** Witnesses of the unit, in edition order, with their editor version. */
export function unitWitnessList(unit) {
  const map = unitVersionMap(unit);
  const ord = order();
  const sigla = [...new Set((unit.witnessesUsed || []).filter(Boolean))];
  sigla.sort((a, b) => ord.indexOf(a) - ord.indexOf(b));
  return sigla.map((s) => ({ siglum: s, version: map.get(canonSiglum(s)) || null }));
}

export function dominantFamily(siglum) {
  const counts = new Map();
  for (const unit of unitsAll()) {
    const v = unitVersionMap(unit).get(canonSiglum(siglum));
    if (v) counts.set(v.family, (counts.get(v.family) || 0) + 1);
  }
  const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  return best ? parseVersion(`גרסה ${best[0]}`) : null;
}

export function simColor(v) {
  if (Number.isNaN(v)) return "#eef1f5";
  const t = Math.max(0, Math.min(1, (v - 0.35) / 0.65));
  return `rgb(${Math.round(240 - t * 205)},${Math.round(244 - t * 120)},${Math.round(248 - t * 110)})`;
}
