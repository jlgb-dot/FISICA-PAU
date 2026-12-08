// Masa y muelle: x = A cos(ωt + φ₀), con barras de energía cinética, potencial y mecánica. Sin librerías;
// con prefers-reduced-motion arranca en pausa. Opciones: m (kg), k (N/m), A (m), phi (rad), editable.
import { h, num } from "../util.js";

const NS = "http://www.w3.org/2000/svg";
const s_ = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
const W = 600, H = 300, EQ = 300, PX = 800;                 // equilibrio en x = 300 px; 800 px por metro
let contador = 0;

export function estado(m, k, A, phi, t) {
  const w = Math.sqrt(k / m), fase = w * t + phi, x = A * Math.cos(fase), v = -A * w * Math.sin(fase);
  return { w, T: 2 * Math.PI / w, x, v, a: -w * w * x, Ec: m * v * v / 2, Ep: k * x * x / 2, Em: k * A * A / 2 };
}

export function montar(cont, op) {
  const id = `mm${++contador}`;
  let m = op.m ?? 0.5, k = op.k ?? 8, A = op.A ?? 0.2, phi = op.phi ?? 0;
  const editable = op.editable !== false;
  const reducir = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let t = 0, corriendo = !reducir, ultimo = null;

  const svg = s_("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-labelledby": `${id}-t ${id}-d` });
  const ti = s_("title", { id: `${id}-t` }); ti.textContent = op.titulo || "Masa y muelle";
  const de = s_("desc", { id: `${id}-d` }); de.textContent = op.descripcion || op.alt || "";
  const defs = s_("defs");
  for (const tipo of ["vel", "acel"]) { const mk = s_("marker", { id: `${id}-${tipo}`, viewBox: "0 0 10 10", refX: "9", refY: "5", markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse" }); mk.append(s_("path", { d: "M0,0 L10,5 L0,10 z", class: `punta punta-${tipo}` })); defs.append(mk); }
  svg.append(ti, de, defs);
  const tx = (x, y, c, cls = "fig-texto fig-pequena", an = "start") => { const e = s_("text", { x, y, class: cls, "text-anchor": an }); e.textContent = c; return e; };
  const fijo = s_("g", { "aria-hidden": "true" });
  fijo.append(s_("rect", { x: 20, y: 50, width: 10, height: 70, class: "fig-obstaculo" }), s_("line", { x1: 30, y1: 112, x2: 580, y2: 112, class: "fig-cota" }),
    s_("line", { x1: EQ, y1: 40, x2: EQ, y2: 130, class: "fig-cota fig-discontinua" }), tx(EQ, 146, "x = 0", "fig-texto fig-pequena", "middle"));
  svg.append(fijo);
  const resorte = s_("polyline", { class: "fig-espira", style: "stroke-width:2" });
  const bloque = s_("rect", { y: 72, width: 44, height: 40, rx: 4, class: "fig-masa" });
  const fv = s_("line", { class: "vec vec-vel", "marker-end": `url(#${id}-vel)` }), fa = s_("line", { class: "vec vec-acel", "marker-end": `url(#${id}-acel)` });
  const ev = tx(0, 0, "v", "fig-texto fig-etq-vel fig-halo"), ea = tx(0, 0, "a", "fig-texto fig-halo");
  svg.append(resorte, bloque, fv, fa, ev, ea);
  const barras = [["c", "fig-bola", 190], ["p", "fig-obstaculo", 225], ["m", "fig-sector", 260]].map(([nombre, cls, y]) => {
    const r = s_("rect", { x: 70, y: y - 12, height: 18, class: cls }), val = tx(0, y + 2, "");
    const etq = tx(60, y + 2, "E", "fig-texto fig-pequena", "end"), sub = s_("tspan", { dy: 4, "font-size": "75%" });
    sub.textContent = nombre; etq.append(sub);
    svg.append(etq, r, val);
    return { r, val };
  });

  const dl = h("dl"), vivo = h("p", { class: "sr-only", "aria-live": "polite" });
  const btn = h("button", { type: "button", class: "btn btn-peq" }, corriendo ? "Pausa" : "Reproducir");
  btn.onclick = () => { corriendo = !corriendo; btn.textContent = corriendo ? "Pausa" : "Reproducir"; ultimo = null; if (corriendo) requestAnimationFrame(bucle); };
  const paso = h("button", { type: "button", class: "btn btn-peq" }, "+ T/8");
  paso.onclick = () => { t += estado(m, k, A, phi, 0).T / 8; dibuja(true); };
  const rango = (etq, min, max, st, val, fmt, set) => {
    const out = h("output", {}, fmt(val)); const r = h("input", { type: "range", min, max, step: st, value: val, "aria-label": etq });
    r.oninput = () => { set(+r.value); out.textContent = fmt(+r.value); dibuja(); }; r.onchange = () => dibuja(true);
    return h("label", { class: "campo" }, h("span", {}, etq, " = ", out), r);
  };
  const sel = h("select", { "aria-label": "Condición inicial" },
    h("option", { value: "0" }, "sale de +A (φ₀ = 0)"), h("option", { value: String(-Math.PI / 2) }, "centro hacia + (−π/2)"),
    h("option", { value: String(Math.PI / 2) }, "centro hacia − (π/2)"), h("option", { value: String(Math.PI) }, "sale de −A (π)"));
  sel.value = String(phi); sel.onchange = () => { phi = +sel.value; t = 0; dibuja(true); };
  const panel = h("div", { class: "panel-valores" }, dl, h("div", { class: "fila" }, btn, paso));
  if (editable) panel.append(h("div", { class: "controles-fig" },
    rango("Masa m", 0.1, 2, 0.1, m, v => `${num(v, 2, false)} kg`, v => m = v),
    rango("Constante k", 2, 40, 1, k, v => `${num(v, 2, false)} N/m`, v => k = v),
    rango("Amplitud A", 0.05, 0.25, 0.01, A, v => `${num(v * 100, 2, false)} cm`, v => A = v),
    h("label", { class: "campo" }, h("span", {}, "En t = 0"), sel)));

  function dibuja(anunciar = false) {
    const e = estado(m, k, A, phi, t), x = EQ + e.x * PX, izq = x - 22;
    const pts = [[30, 92], [40, 92]], n = 24, d = (izq - 50) / n;
    for (let i = 0; i < n; i++) pts.push([40 + d * (i + 0.5), i % 2 ? 103 : 81]);
    pts.push([izq - 10, 92], [izq, 92]);
    resorte.setAttribute("points", pts.map(p => p.map(c => c.toFixed(1)).join(",")).join(" "));
    bloque.setAttribute("x", izq);
    const w = e.w;
    const flecha = (ln, et, y, largo) => {
      for (const [k_, v] of Object.entries({ x1: x, y1: y, x2: x + largo, y2: y })) ln.setAttribute(k_, v);
      const ver = Math.abs(largo) > 5; ln.style.display = et.style.display = ver ? "" : "none";
      et.setAttribute("x", x + largo + (largo > 0 ? 6 : -14)); et.setAttribute("y", y + 5);
    };
    flecha(fv, ev, 56, e.v / (A * w) * 70); flecha(fa, ea, 32, e.a / (A * w * w) * 70);
    const Emax = 0.5 * 40 * 0.25 * 0.25;                      // barra completa: la mayor energía posible
    const escala = Math.max(e.Em, Emax / 25);
    [e.Ec, e.Ep, e.Em].forEach((val, i) => { const largo = 420 * val / escala; barras[i].r.setAttribute("width", Math.max(0, largo).toFixed(1)); barras[i].val.setAttribute("x", 78 + largo); barras[i].val.textContent = `${num(val < 1e-9 ? 0 : val, 3, false)} J`; });
    const fila = (a, b) => [h("dt", {}, a), h("dd", {}, b)];
    const lim = v => Math.abs(v) < 1e-9 ? 0 : v;
    dl.replaceChildren(...fila("ω = √(k/m)", `${num(w, 3, false)} rad/s`), ...fila("T = 2π/ω", `${num(e.T, 3, false)} s`),
      ...fila("x", `${num(lim(e.x) * 100, 3, false)} cm`), ...fila("v", `${num(lim(e.v), 3, false)} m/s`), ...fila("a = −ω²x", `${num(lim(e.a), 3, false)} m/s²`));
    if (anunciar) vivo.textContent = `Periodo ${num(e.T, 3, false)} segundos. Posición ${num(lim(e.x) * 100, 3, false)} centímetros. Energía cinética ${num(lim(e.Ec), 3, false)} julios y potencial ${num(lim(e.Ep), 3, false)} julios.`;
  }
  function bucle(ahora) {
    if (!corriendo || !svg.isConnected) return;
    if (ultimo !== null) t += (ahora - ultimo) / 1000;
    ultimo = ahora; dibuja(); requestAnimationFrame(bucle);
  }
  const marco = h("div", { class: "interactivo" + (editable ? " editable" : "") });
  marco.append(h("div", {}, svg), panel, vivo);
  cont.replaceChildren(marco);
  dibuja(); if (corriendo) requestAnimationFrame(bucle);
}
