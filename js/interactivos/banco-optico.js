// Banco óptico: lente delgada o espejo con un objeto que se mueve. Trazado de rayos exacto (paraxial) con criterio DIN.
// Opciones: tipo ("conv" | "div" | "concavo" | "convexo" | "plano"), s (cm, negativo), f (|f| en cm), editable.
import { h, num } from "../util.js";

const NS = "http://www.w3.org/2000/svg";
const s_ = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
const W = 600, H = 330, X0 = 380, CY = 175, EX = 5.4, EY = 13, Y_OBJ = 3;   // px por cm (horizontal) y por cm de altura
const CAJA = [6, 6, W - 6, H - 6];
const NOMBRES = { conv: "Lente convergente", div: "Lente divergente", concavo: "Espejo cóncavo", convexo: "Espejo convexo", plano: "Espejo plano" };
let contador = 0;

// f con signo DIN: f' en lentes (+ convergente) y f = R/2 en espejos (− cóncavo, + convexo)
export function focal(tipo, fabs) { return { conv: fabs, div: -fabs, concavo: -fabs, convexo: fabs, plano: Infinity }[tipo]; }
export function imagen(tipo, s, f) {
  const lente = tipo === "conv" || tipo === "div";
  if (tipo === "plano") return { sp: -s, A: 1, real: false };
  const inv = lente ? 1 / f + 1 / s : 1 / f - 1 / s;
  if (Math.abs(inv) < 1e-9) return { sp: Infinity, A: Infinity, real: null };
  const sp = 1 / inv, A = lente ? sp / s : -sp / s;
  return { sp, A, real: lente ? sp > 0 : sp < 0 };
}

function recorta(x1, y1, x2, y2) {
  const [xmin, ymin, xmax, ymax] = CAJA; const dx = x2 - x1, dy = y2 - y1; let t0 = 0, t1 = 1;
  for (const [p, q] of [[-dx, x1 - xmin], [dx, xmax - x1], [-dy, y1 - ymin], [dy, ymax - y1]]) {
    if (p === 0) { if (q < 0) return null; continue; }
    const r = q / p; if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r); if (t0 > t1) return null;
  }
  return [x1 + t0 * dx, y1 + t0 * dy, x1 + t1 * dx, y1 + t1 * dy];
}

export function montar(cont, op) {
  const id = `bo${++contador}`;
  let tipo = op.tipo ?? "conv", s = op.s ?? -30, fabs = op.f ?? 12;
  const editable = op.editable !== false;
  const X = u => X0 + u * EX, Y = v => CY - v * EY;

  const svg = s_("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-labelledby": `${id}-t ${id}-d` });
  const t = s_("title", { id: `${id}-t` }); t.textContent = op.titulo || "Banco óptico";
  const d = s_("desc", { id: `${id}-d` }); d.textContent = op.descripcion || op.alt || "";
  const defs = s_("defs");
  const mk = s_("marker", { id: `${id}-obj`, viewBox: "0 0 10 10", refX: "9", refY: "5", markerWidth: "6", markerHeight: "6", orient: "auto-start-reverse" });
  mk.append(s_("path", { d: "M0,0 L10,5 L0,10 z", class: "punta punta-obj" })); defs.append(mk);
  svg.append(t, d, defs);
  const capa = s_("g", { "aria-hidden": "true" }); svg.append(capa);
  const texto = (x, y, cad, cls = "fig-texto fig-pequena fig-halo", anchor = "start") => { const e = s_("text", { x, y, class: cls, "text-anchor": anchor }); e.textContent = cad; return e; };
  const linea = (a, b, c, d2, cls) => s_("line", { x1: a, y1: b, x2: c, y2: d2, class: cls });
  const rayo = (x1, y1, x2, y2, virtual = false, extender = false) => {
    if (extender) { const L = 4000 / Math.max(1e-9, Math.hypot(x2 - x1, y2 - y1)); x2 = x1 + (x2 - x1) * L; y2 = y1 + (y2 - y1) * L; }
    const r = recorta(x1, y1, x2, y2); if (!r) return;
    capa.append(linea(...r, virtual ? "fig-rayo-virtual" : "fig-rayo"));
    if (!virtual && Math.hypot(r[2] - r[0], r[3] - r[1]) > 40) {
      const f = extender ? Math.min(0.5, 80 / Math.hypot(r[2] - r[0], r[3] - r[1])) : 0.5;
      const xm = r[0] + (r[2] - r[0]) * f, ym = r[1] + (r[3] - r[1]) * f, a = Math.atan2(r[3] - r[1], r[2] - r[0]);
      const p = (da) => `${xm + 9 * Math.cos(a + da)},${ym + 9 * Math.sin(a + da)}`;
      capa.append(s_("path", { d: `M${xm},${ym} L${p(2.618)} L${p(-2.618)} z`, class: "punta-rayo" }));
    }
  };
  const flecha = (x, y0, y1, cls) => {
    if (Math.abs(y1 - y0) < 3) return capa.append(s_("circle", { cx: x, cy: y0, r: 3, class: "fig-punto" }));
    const r = recorta(x, y0, x, y1); if (!r) return;
    capa.append(s_("line", { x1: r[0], y1: r[1], x2: r[2], y2: r[3], class: cls, "marker-end": `url(#${id}-obj)` }));
  };

  const dl = h("dl"), vivo = h("p", { class: "sr-only", "aria-live": "polite" });
  const caract = h("p", { style: "margin:.25rem 0 0" });
  const panel = h("div", { class: "panel-valores" }, dl, caract);
  const sel = h("select", { "aria-label": "Sistema óptico" }, ...Object.entries(NOMBRES).map(([k, v]) => h("option", { value: k }, v)));
  const rS = h("input", { type: "range", min: "-60", max: "-2", step: "1", value: s, "aria-label": "Posición del objeto s en centímetros" });
  const rF = h("input", { type: "range", min: "5", max: "30", step: "1", value: fabs, "aria-label": "Valor absoluto de la distancia focal en centímetros" });
  const oS = h("output"), oF = h("output");
  const preset = (txt, f) => h("button", { type: "button", class: "btn btn-peq", onclick: () => { f(); sinc(); dibuja(true); } }, txt);
  const sinc = () => { sel.value = tipo; rS.value = s; rF.value = fabs; rF.disabled = tipo === "plano"; };
  sel.onchange = () => { tipo = sel.value; sinc(); dibuja(true); };
  rS.oninput = () => { s = +rS.value; dibuja(); }; rS.onchange = () => dibuja(true);
  rF.oninput = () => { fabs = +rF.value; dibuja(); }; rF.onchange = () => dibuja(true);
  if (editable) panel.append(h("div", { class: "controles-fig" },
    h("label", { class: "campo" }, h("span", {}, "Sistema"), sel),
    h("label", { class: "campo" }, h("span", {}, "Objeto: s = ", oS), rS),
    h("label", { class: "campo" }, h("span", {}, "Focal: |f| = ", oF), rF),
    h("div", { class: "fila" },
      preset("Lupa", () => { tipo = "conv"; s = -6; fabs = 12; }),
      preset("Proyector", () => { tipo = "conv"; s = -16; fabs = 12; }),
      preset("Modelo 26-27", () => { tipo = "div"; s = -60; fabs = 30; }),
      preset("Retrovisor", () => { tipo = "convexo"; s = -40; fabs = 15; }))));

  function dibuja(anunciar = false) {
    capa.replaceChildren();
    const lente = tipo === "conv" || tipo === "div";
    const f = focal(tipo, fabs);
    oS.textContent = `${num(s, 2, false)} cm`; oF.textContent = tipo === "plano" ? "∞" : `${fabs} cm`;
    capa.append(linea(6, CY, W - 6, CY, "fig-eje"));
    const hl = 105;
    if (lente) {
      const dd = 9, conv = tipo === "conv";
      capa.append(linea(X0, CY - hl, X0, CY + hl, "fig-lente"),
        s_("path", { class: "fig-lente", d: conv ? `M${X0 - dd},${CY - hl + dd} L${X0},${CY - hl} L${X0 + dd},${CY - hl + dd} M${X0 - dd},${CY + hl - dd} L${X0},${CY + hl} L${X0 + dd},${CY + hl - dd}`
          : `M${X0 - dd},${CY - hl - dd} L${X0},${CY - hl} L${X0 + dd},${CY - hl - dd} M${X0 - dd},${CY + hl + dd} L${X0},${CY + hl} L${X0 + dd},${CY + hl + dd}` }));
    } else {
      const k = { concavo: -7, convexo: 7, plano: 0 }[tipo];
      capa.append(s_("path", { class: "fig-espejo", d: k ? `M${X0 + k},${CY - hl} Q${X0 - k},${CY} ${X0 + k},${CY + hl}` : `M${X0},${CY - hl} L${X0},${CY + hl}` }));
      for (let yy = CY - hl + 12; yy <= CY + hl; yy += 16) { const xx = X0 + k * ((yy - CY) / hl) ** 2; capa.append(linea(xx + 2, yy, xx + 12, yy - 10, "fig-espejo-dorso")); }
    }
    const puntos = lente ? [[-f, "F"], [f, "F′"]] : tipo === "plano" ? [] : [[f, "F"], [2 * f, "C"]];
    for (const [u, n] of puntos) if (X(u) > 10 && X(u) < W - 10) capa.append(s_("circle", { cx: X(u), cy: CY, r: 4, class: "fig-punto" }), texto(X(u), CY + 20, n, "fig-texto fig-halo", "middle"));
    capa.append(texto(X0 + 6, CY + 18, "O"), texto(12, 22, "Criterio DIN: luz →; origen en O; + a la derecha y hacia arriba", "fig-nota fig-halo"));

    const im = imagen(tipo, s, f);
    const xo = X(s), yo = Y(Y_OBJ);
    if (im.real === null) {             // objeto en el foco: rayos paralelos, sin imagen
      // tras el elemento, todos los rayos salen paralelos al que pasa por el centro óptico (o al reflejado en el vértice)
      const dx = lente ? X0 - xo : xo - X0, dy = CY - yo;
      for (const hh of [Y_OBJ, 0]) { const xa = X0, ya = Y(hh); rayo(xo, yo, xa, ya); rayo(xa, ya, xa + dx, ya + dy, false, true); }
      flecha(xo, CY, yo, "fig-objeto");
      dl.replaceChildren(...fila("s", `${num(s, 2, false)} cm`), ...fila(lente ? "f′" : "f", `${num(f, 3, false)} cm`), ...fila("s′", "∞"));
      caract.textContent = "El objeto está en el foco: los rayos salen paralelos y no se forma imagen (se forma en el infinito).";
      if (anunciar) vivo.textContent = caract.textContent;
      return;
    }
    const yp = im.A * Y_OBJ, xi = X(im.sp), yi = Y(yp);
    const alturas = [Y_OBJ];
    if (lente || tipo === "plano") alturas.push(0); else if (Math.abs(s - 2 * f) > 1e-9) alturas.push(Y_OBJ * (-2 * f) / (s - 2 * f));
    if (tipo !== "plano") { const xf = lente ? -f : f; if (Math.abs(s - xf) > 1e-9) { const hh = Y_OBJ * (-xf) / (s - xf); if (Math.abs(hh) * EY < 170) alturas.push(hh); } }
    for (const hh of alturas) {
      const xa = X0, ya = Y(hh); rayo(xo, yo, xa, ya);
      if (im.real) rayo(xa, ya, xi, yi, false, true);
      else { rayo(xa, ya, 2 * xa - xi, 2 * ya - yi, false, true); rayo(xa, ya, xi, yi, true); }
    }
    flecha(xo, CY, yo, "fig-objeto");
    flecha(xi, CY, yi, "fig-imagen" + (im.real ? "" : " fig-imagen-virtual"));
    if (xi > 8 && xi < W - 8) capa.append(texto(xi, yp > 0 ? CY + 38 : CY - 14, "imagen", "fig-texto fig-pequena fig-halo", "middle"));
    capa.append(texto(xo, CY + 38, "objeto", "fig-texto fig-pequena fig-halo", "middle"));
    const A = im.A, fuera = xi < 8 || xi > W - 8 || yi < 8 || yi > H - 8;
    const nat = im.real ? "real" : "virtual", ori = A > 0 ? "derecha" : "invertida";
    const tam = Math.abs(Math.abs(A) - 1) < 0.005 ? "del mismo tamaño" : Math.abs(A) > 1 ? "mayor" : "menor";
    dl.replaceChildren(...fila("s", `${num(s, 2, false)} cm`), ...fila(lente ? "f′" : "f", tipo === "plano" ? "∞" : `${num(f, 3, false)} cm`),
      ...fila("s′", `${num(im.sp, 3, false)} cm${fuera ? " (fuera de la figura)" : ""}`), ...fila("A", num(A, 3, false)),
      ...fila("Ecuación", lente ? "1/s′ − 1/s = 1/f′ · A = s′/s" : "1/s′ + 1/s = 1/f · A = −s′/s"));
    caract.innerHTML = `<strong>Imagen ${nat}, ${ori} y ${tam}.</strong> ${im.real ? "Se cortan los rayos (se podría recoger en una pantalla)." : "Se cortan sus prolongaciones (discontinuas): solo se ve a través del sistema."}`;
    if (anunciar) vivo.textContent = `${NOMBRES[tipo]}. Objeto en s = ${num(s, 2, false)} centímetros. Imagen en s prima = ${num(im.sp, 3, false)} centímetros, aumento ${num(A, 3, false)}: ${nat}, ${ori} y ${tam}.`;
  }
  const fila = (a, b) => [h("dt", {}, a), h("dd", {}, b)];

  const marco = h("div", { class: "interactivo" + (editable ? " editable" : "") });
  marco.append(h("div", {}, svg), panel, vivo);
  cont.replaceChildren(marco);
  sinc(); dibuja();
}
