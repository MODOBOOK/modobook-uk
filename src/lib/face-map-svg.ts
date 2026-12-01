// Standalone SVG/HTML rendering of saved face maps for the clinic export.
const COLORS: Record<string, string> = {
  "anti-wrinkle": "#2563eb", "dermal-fillers": "#db2777", "bio-stimulators": "#ea580c",
  "skin-boosters": "#0d9488", "polynucleotides": "#7c3aed", "fat-dissolving": "#ca8a04",
  "chemical-peels": "#be185d", "microneedling": "#4f46e5", "prp-prf": "#b91c1c", "threads": "#166534",
};
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

type Pin = { x: number; y: number; category?: string; product?: string; amount?: string; label?: string };
type Stroke = { points: { x: number; y: number }[]; color: string };

export function normalizeFaceMap(v: any): { pins: Pin[]; strokes: Stroke[] } {
  if (!v) return { pins: [], strokes: [] };
  if (Array.isArray(v)) return { pins: v, strokes: [] };
  return { pins: Array.isArray(v.pins) ? v.pins : [], strokes: Array.isArray(v.strokes) ? v.strokes : [] };
}

export function hasMarks(v: any) {
  const m = normalizeFaceMap(v);
  return m.pins.length > 0 || m.strokes.length > 0;
}

const pinColor = (p: Pin) => (p.category && COLORS[p.category]) || "#dc2626";

export function faceMapSummary(v: any) {
  const groups = new Map<string, { color: string; product: string; amount: string; count: number }>();
  for (const p of normalizeFaceMap(v).pins) {
    const product = p.product ?? p.label ?? (p.category ? p.category.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase()) : "Injection site");
    const key = `${p.category ?? ""}|${product}|${p.amount ?? ""}`;
    const g = groups.get(key);
    if (g) g.count++;
    else groups.set(key, { color: pinColor(p), product, amount: p.amount ?? "", count: 1 });
  }
  return [...groups.values()];
}

const FALLBACK_FACE = `<g><ellipse cx="100" cy="120" rx="70" ry="95" fill="#fce7d6" stroke="#c08868" stroke-width="1.5"/><ellipse cx="72" cy="105" rx="9" ry="5" fill="#fff" stroke="#444"/><ellipse cx="128" cy="105" rx="9" ry="5" fill="#fff" stroke="#444"/><circle cx="72" cy="105" r="2.5" fill="#333"/><circle cx="128" cy="105" r="2.5" fill="#333"/><path d="M60 92 Q72 86 84 92" fill="none" stroke="#5a3a2a" stroke-width="2"/><path d="M116 92 Q128 86 140 92" fill="none" stroke="#5a3a2a" stroke-width="2"/><path d="M100 110 L94 140 Q100 145 106 140 Z" fill="none" stroke="#a76" stroke-width="1.5"/><path d="M82 170 Q100 162 118 170 Q100 180 82 170 Z" fill="#e89a8a" stroke="#a55"/></g>`;

/** Standalone SVG; bgDataUrl should be an embedded data: URL so the file works offline. */
export function faceMapSvg(v: any, bgDataUrl?: string | null): string {
  const m = normalizeFaceMap(v);
  const bg = bgDataUrl
    ? `<image href="${esc(bgDataUrl)}" x="0" y="0" width="200" height="260" preserveAspectRatio="xMidYMid slice"/>`
    : FALLBACK_FACE;
  const strokes = m.strokes.filter((s) => Array.isArray(s?.points)).map((s) =>
    `<polyline points="${s.points.map((p) => `${Number(p.x)},${Number(p.y)}`).join(" ")}" fill="none" stroke="${esc(s.color || "#dc2626")}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`).join("");
  const pins = m.pins.map((p) =>
    `<circle cx="${Number(p.x)}" cy="${Number(p.y)}" r="2.5" fill="${pinColor(p)}" stroke="#fff" stroke-width="0.8"/>` +
    (p.amount ? `<text x="${Number(p.x) + 3.5}" y="${Number(p.y) + 1.8}" font-size="4.5" font-family="Arial, sans-serif" fill="#111" stroke="#fff" stroke-width="1.2" paint-order="stroke">${esc(p.amount)}</text>` : "")).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 260" width="600" height="780"><rect width="200" height="260" fill="#f5f5f4"/>${bg}${strokes}${pins}</svg>`;
}

export function faceMapsHtml(patient: string, items: { date: string; note?: string | null; svg: string; map: any }[]): string {
  const sections = items.map((it) => {
    const rows = faceMapSummary(it.map).map((g) =>
      `<tr><td><span class="dot" style="background:${g.color}"></span>${esc(g.product)}</td><td>${esc(g.amount || "—")}</td><td>${g.count}</td></tr>`).join("");
    return `<section><h2>${esc(new Date(it.date).toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short" }))}</h2><div class="row"><div class="map">${it.svg}</div><div class="info">${it.note ? `<p class="note">${esc(it.note)}</p>` : ""}${rows ? `<table><thead><tr><th>Product</th><th>Amount</th><th>Sites</th></tr></thead><tbody>${rows}</tbody></table>` : ""}</div></div></section>`;
  }).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Treatment diagrams – ${esc(patient)}</title><style>body{font-family:Arial,sans-serif;color:#111;max-width:900px;margin:24px auto;padding:0 16px}h1{font-size:22px}h2{font-size:15px;border-bottom:1px solid #ddd;padding-bottom:4px}section{page-break-inside:avoid;margin-bottom:28px}.row{display:flex;gap:20px;flex-wrap:wrap}.map svg{width:300px;height:auto;border:1px solid #ddd;border-radius:8px}.info{flex:1;min-width:240px}.note{white-space:pre-wrap}table{border-collapse:collapse;width:100%;font-size:13px}th,td{border:1px solid #ddd;padding:5px 8px;text-align:left}.dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px}</style></head><body><h1>Treatment diagrams – ${esc(patient)}</h1>${sections}</body></html>`;
}
