// relviews.js - similarity heat-map with dendrogram, 2-D projection and version agreement.

import { clusterUPGMA, mds2d, similarityValues, versionColor, parseVersion } from "./compare.js";
import { esc, escA, order, simColor, versionChip, witnessName } from "./common.js";

/**
 * part: similarity part (unitSimilarity or combined). active: indices into the siglum order.
 * versionOf(index) -> version|null.  Returns { html, within, between, clusterOrder }.
 */
export function relationsBlock(part, active, versionOf, options = {}) {
  const n = part.n;
  const ord = order();
  const sim = similarityValues(part);
  const dist = new Float64Array(n * n);
  for (let i = 0; i < dist.length; i++) dist[i] = Number.isNaN(sim[i]) ? NaN : 1 - sim[i];
  const cl = clusterUPGMA(dist, n, active);
  const coords = mds2d(dist, n, active);

  const cell = 11;
  const labelW = 46;
  const treeW = 90;
  const m = cl.order.length;
  const pos = new Map(cl.order.map((idx, k) => [idx, k]));
  const maxH = Math.max(0.0001, cl.root.height || 0.0001);
  const lines = [];
  const place = (node) => {
    if (node.leaf !== undefined) return { y: pos.get(node.leaf) * cell + cell / 2, x: treeW };
    const a = place(node.left);
    const b = place(node.right);
    const px = treeW - (node.height / maxH) * (treeW - 6);
    lines.push(`<path d="M${a.x},${a.y} H${px} V${b.y} H${b.x}" fill="none" stroke="#7b8fa6" stroke-width="1"/>`);
    return { y: (a.y + b.y) / 2, x: px };
  };
  place(cl.root);
  const labels = cl.order
    .map((idx, k) => `<text x="${treeW + 4}" y="${k * cell + cell - 2}" font-size="9" fill="#1a2b3c"><tspan fill="${versionColor(versionOf(idx))}">●</tspan> ${esc(ord[idx])}</text>`)
    .join("");
  const rects = [];
  const x0 = treeW + labelW;
  cl.order.forEach((ia, r) =>
    cl.order.forEach((ib, c) => {
      const v = ia === ib ? 1 : sim[ia * n + ib];
      rects.push(`<rect data-act="${options.pairAct || 'pair'}" data-a="${escA(ord[ia])}" data-b="${escA(ord[ib])}" x="${x0 + c * cell}" y="${r * cell}" width="${cell}" height="${cell}" fill="${simColor(v)}"><title>${esc(ord[ia])} ~ ${esc(ord[ib])}: ${Number.isNaN(v) ? "אין בלוקים משותפים" : Math.round(v * 100) + "%"}</title></rect>`);
    })
  );
  const colLabels = cl.order
    .map((idx, c) => `<text transform="translate(${x0 + c * cell + cell - 2},${m * cell + 4}) rotate(90)" font-size="8" fill="#1a2b3c">${esc(ord[idx])}</text>`)
    .join("");
  const heatW = x0 + m * cell + 6;
  const heatH = m * cell + 40;

  const xs = coords.map((c) => c[0]);
  const ys = coords.map((c) => c[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const W = 460, H = 380, pad = 30;
  const sx = (v) => pad + ((v - minX) / (maxX - minX || 1)) * (W - 2 * pad);
  const sy = (v) => pad + ((v - minY) / (maxY - minY || 1)) * (H - 2 * pad);
  const dots = active
    .map((idx, k) => {
      const v = versionOf(idx);
      return `<g><circle cx="${sx(coords[k][0]).toFixed(1)}" cy="${sy(coords[k][1]).toFixed(1)}" r="6" fill="${versionColor(v)}" stroke="#fff" stroke-width="1.2"><title>${esc(ord[idx])} - ${esc(witnessName(ord[idx]))}${v ? " | " + v.label : ""}</title></circle><text x="${(sx(coords[k][0]) + 8).toFixed(1)}" y="${(sy(coords[k][1]) + 3).toFixed(1)}" font-size="9" fill="#33475b">${esc(ord[idx])}</text></g>`;
    })
    .join("");

  let inN = 0, inD = 0, btN = 0, btD = 0;
  for (let a = 0; a < active.length; a++) {
    for (let b = a + 1; b < active.length; b++) {
      const va = versionOf(active[a]);
      const vb = versionOf(active[b]);
      if (!va || !vb) continue;
      const p = active[a] * n + active[b];
      if (va.family === vb.family) { inN += part.num[p]; inD += part.den[p]; } else { btN += part.num[p]; btD += part.den[p]; }
    }
  }
  const within = inD ? inN / inD : NaN;
  const between = btD ? btN / btD : NaN;

  const html = `
    <div class="rel-grid">
      <div class="rel-box"><h4>מפת דמיון עם אשכול היררכי</h4><div class="rel-scroll"><svg viewBox="0 0 ${heatW} ${heatH}" width="${heatW}" height="${heatH}" style="direction:ltr">${lines.join("")}${labels}${rects.join("")}${colLabels}</svg></div><div class="muted small">כהה = דומה יותר. לחיצה על ריבוע מציגה את הזוג.</div></div>
      <div class="rel-box"><h4>מרחק בין הנוסחים (מיפוי דו-ממדי)</h4><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="direction:ltr;background:#fbfdff;border:1px solid #d3deea;border-radius:10px">${dots}</svg><div class="legend-row">${["א", "ב", "ג", "ד"].map((f) => `<span>${versionChip(parseVersion(`גרסה ${f}`), `גרסה ${f}`)}</span>`).join("")}<span>${versionChip(null, "ללא שיוך")}</span></div></div>
    </div>`;
  return { html, within, between, clusterOrder: cl.order };
}
