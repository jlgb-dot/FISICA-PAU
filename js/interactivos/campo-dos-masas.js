// Campo y potencial de dos masas puntuales en un punto P (SVG interactivo, sin librerías).
// Opciones: m1, m2 (kg), A, B, P ([x, y] en m), editable, etiquetaP.
// Con ajustar: true (esquemas fijos de problemas), el encuadre se adapta a los puntos y puntos: [{ p: [x, y], et }] añade puntos marcados.
import { h, num, anunciar } from "../util.js";

const G = 6.67e-11;
const ANCHO = 560, ALTO = 400;            // por defecto, 50 px por metro y origen en (230, 200)
const NS = "http://www.w3.org/2000/svg";
const s = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
let contador = 0;

export function calcular(m1, m2, A, B, P) {
  const parte = (m, F) => {
    const dx = P[0] - F[0], dy = P[1] - F[1], r = Math.hypot(dx, dy);
    const g = G * m / (r * r);
    return { r, g, gx: -g * dx / r, gy: -g * dy / r, V: -G * m / r };
  };
  const c1 = parte(m1, A), c2 = parte(m2, B);
  let gx = c1.gx + c2.gx, gy = c1.gy + c2.gy;
  const esc_ = Math.max(c1.g, c2.g);
  if (Math.abs(gx) < 1e-9 * esc_) gx = 0; if (Math.abs(gy) < 1e-9 * esc_) gy = 0;
  return { c1, c2, gx, gy, g: Math.hypot(gx, gy), V: c1.V + c2.V };
}

export function montar(cont, op) {
  const id = `cdm${++contador}`;
  let m1 = op.m1 ?? 3, m2 = op.m2 ?? 3;
  const A = op.A ?? [0, 2], B = op.B ?? [0, -2];
  let P = [...(op.P ?? [3, 0])];
  const editable = op.editable !== false;
  const etP = op.etiquetaP || "P";
  const ajustar = !!op.ajustar && !editable;
  const extras = op.puntos || [];
  let ESC = 50, OX = 230, OY = 200, U = 1;   // U: paso de la rejilla en metros (0,1 m en problemas de decímetros)
  if (ajustar) {
    const pts = [A, B, P, [0, 0], ...extras.map(q => q.p)];
    const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
    if (Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) < 1.5) U = 0.1;
    const x0 = Math.min(...xs) - 1.3 * U * (U < 1 ? 2 : 1), x1 = Math.max(...xs) + 1.3 * U * (U < 1 ? 2 : 1), y0 = Math.min(...ys) - 1.1 * U * (U < 1 ? 2 : 1), y1 = Math.max(...ys) + 1.1 * U * (U < 1 ? 2 : 1);
    ESC = Math.min(ANCHO / (x1 - x0), ALTO / (y1 - y0), 70 / U);
    OX = ANCHO / 2 - ESC * (x0 + x1) / 2; OY = ALTO / 2 + ESC * (y0 + y1) / 2;
  }
  const aPx = ([x, y]) => [OX + x * ESC, OY - y * ESC];
  const aM = (px, py) => [(px - OX) / ESC, (OY - py) / ESC];

  const svg = s("svg", { viewBox: `0 0 ${ANCHO} ${ALTO}`, role: "img", "aria-labelledby": `${id}-t ${id}-d` });
  const t = s("title", { id: `${id}-t` }); t.textContent = op.titulo || "Campo de dos masas";
  const d = s("desc", { id: `${id}-d` }); d.textContent = op.descripcion || op.alt || "";
  const defs = s("defs");
  for (const k of ["campo", "eje"]) {
    const mk = s("marker", { id: `${id}-${k}`, viewBox: "0 0 10 10", refX: "9", refY: "5", markerWidth: k === "eje" ? "7" : "6", markerHeight: k === "eje" ? "7" : "6", orient: "auto-start-reverse" });
    mk.append(s("path", { d: "M0,0 L10,5 L0,10 z", class: `punta punta-${k}` })); defs.append(mk);
  }
  svg.append(t, d, defs);

  // Rejilla y ejes
  const rej = s("g", { "aria-hidden": "true" });
  const xr = [Math.ceil(-OX / ESC / U), Math.floor((ANCHO - OX) / ESC / U)], yr = [Math.ceil((OY - ALTO) / ESC / U), Math.floor(OY / ESC / U)];
  for (let x = xr[0]; x <= xr[1]; x++) { const [px] = aPx([x * U, 0]); rej.append(s("line", { x1: px, y1: 0, x2: px, y2: ALTO, class: "fig-rejilla" })); }
  for (let y = yr[0]; y <= yr[1]; y++) { const [, py] = aPx([0, y * U]); rej.append(s("line", { x1: 0, y1: py, x2: ANCHO, y2: py, class: "fig-rejilla" })); }
  rej.append(s("line", { x1: 10, y1: OY, x2: ANCHO - 8, y2: OY, class: "fig-eje", "marker-end": `url(#${id}-eje)` }));
  rej.append(s("line", { x1: OX, y1: ALTO - 8, x2: OX, y2: 8, class: "fig-eje", "marker-end": `url(#${id}-eje)` }));
  const tx = (x, y, texto, cls = "fig-texto fig-pequena", anchor = "start") => { const e = s("text", { x, y, class: cls, "text-anchor": anchor }); e.textContent = texto; return e; };
  rej.append(tx(ANCHO - 14, OY - 8, "x (m)", "fig-texto fig-pequena", "end"), tx(OX + 8, 20, "y (m)"));
  const paso = ESC * U < 36 ? 2 : 1, marcaX = ajustar ? [] : [-2, 2, 4, 6], marcaY = [];
  if (ajustar) {
    for (let x = xr[0]; x <= xr[1]; x++) if (x && x % paso === 0 && aPx([x * U, 0])[0] < ANCHO - 40) marcaX.push(x * U);
    for (let y = yr[0]; y <= yr[1]; y++) if (y && y % paso === 0 && aPx([0, y * U])[1] > 30) marcaY.push(y * U);
  }
  const marca = v => (U < 1 ? v.toFixed(1).replace(".", ",") : String(v)).replace("-", "−");
  for (const x of marcaX) rej.append(tx(aPx([x, 0])[0], OY + 16, marca(x), "fig-texto fig-pequena", "middle"));
  for (const y of marcaY) rej.append(tx(OX - 6, aPx([0, y])[1] + 4, marca(y), "fig-texto fig-pequena", "end"));
  svg.append(rej);

  const capaVec = s("g");
  const masa = (pos, nombre) => {
    const g = s("g", { "aria-hidden": "true" }); const [px, py] = aPx(pos);
    const c = s("circle", { cx: px, cy: py, r: 12, class: "fig-masa" });
    const et = tx(px + 16, py - 10, "", "fig-texto");
    g.append(c, et); return { g, c, et, nombre, pos };
  };
  const M1 = masa(A, "A"), M2 = masa(B, "B");
  const capaExtra = s("g", { "aria-hidden": "true" });
  for (const q of extras) {
    const [qx, qy] = aPx(q.p);
    capaExtra.append(s("circle", { cx: qx, cy: qy, r: 4, class: "fig-punto" }), tx(qx + 7, qy + 16, q.et || "", "fig-texto"));
  }
  const pg = s("g", { class: "punto-p", tabindex: editable ? "0" : "-1", role: editable ? "slider" : "presentation",
    "aria-label": editable ? `Punto ${etP}. Muévelo con las flechas; con Mayúsculas, de metro en metro.` : "" });
  const zonaToque = s("circle", { r: 22, fill: "transparent" });
  const anillo = s("circle", { r: 8, class: "anillo" });
  const etqP = tx(0, 0, etP, "fig-texto");
  pg.append(zonaToque, anillo, etqP);
  svg.append(capaExtra, capaVec, M1.g, M2.g, pg);

  // Etiqueta de vector: letra + subíndice y una flechita dibujada encima (no depende de la fuente).
  const etqVec = (x, y, letra, sub, cls) => {
    const g = s("g", { class: cls });
    const t = s("text", { x, y, class: "fig-texto " + cls }); t.textContent = letra;
    if (sub) { const ts = s("tspan", { "baseline-shift": "sub", "font-size": "70%" }); ts.textContent = sub; t.append(ts); }
    g.append(t, s("path", { d: `M${x},${y - 15} h9 m-3,-3 l3,3 l-3,3`, class: "fig-flechita" }));
    return g;
  };
  const flecha = (x1, y1, x2, y2, cls, mk = "campo") => s("line", { x1, y1, x2, y2, class: cls, "marker-end": `url(#${id}-${mk})` });

  // Panel y controles
  const dl = h("dl");
  const panel = h("div", { class: "panel-valores" }, dl,
    h("div", { class: "leyenda-fig", "aria-hidden": "true" }, h("span", {}, "campo de cada masa"), h("span", { class: "l-total" }, "campo total"), h("span", { class: "l-comp" }, "paralelogramo")),
    h("p", { class: "fig-nota", style: "margin:.5rem 0 0" }, "Flechas a escala común entre sí (no a escala real)."));
  const vivo = h("p", { class: "sr-only", "aria-live": "polite" });

  const controles = h("div", { class: "controles-fig" });
  const rango = (etq, val, f) => {
    const out = h("output", {}, `${val} kg`);
    const r = h("input", { type: "range", min: "1", max: "12", step: "1", value: val, "aria-label": etq });
    r.oninput = () => { out.textContent = `${r.value} kg`; f(+r.value); dibuja(); };
    return h("label", { class: "campo" }, h("span", {}, etq, " = ", out), r);
  };
  const nx = h("input", { type: "number", step: "0.1", min: "-4", max: "6", value: P[0], "aria-label": `Coordenada x de ${etP} en metros` });
  const ny = h("input", { type: "number", step: "0.1", min: "-3.8", max: "3.8", value: P[1], "aria-label": `Coordenada y de ${etP} en metros` });
  nx.onchange = ny.onchange = () => { mueve([+nx.value, +ny.value]); };
  const preset = (txt, f) => h("button", { type: "button", class: "btn btn-peq", onclick: () => { f(); sincroniza(); dibuja(true); } }, txt);
  if (editable) {
    controles.append(rango("m₁ (en A)", m1, v => m1 = v), rango("m₂ (en B)", m2, v => m2 = v),
      h("div", { class: "par" }, h("label", { class: "campo" }, `x de ${etP} (m)`, nx), h("label", { class: "campo" }, `y de ${etP} (m)`, ny)),
      h("div", { class: "fila" },
        preset("Problema 2026 (C)", () => { m1 = 3; m2 = 3; P = [3, 0]; }),
        preset("Punto medio", () => { P = [0, 0]; }),
        preset("m y 4m", () => { m1 = 2; m2 = 8; P = [1.5, 0]; })));
    panel.append(controles);
  }
  const sincroniza = () => {
    nx.value = P[0]; ny.value = P[1];
    controles.querySelectorAll("input[type=range]").forEach((r, i) => { r.value = i ? m2 : m1; r.previousElementSibling.querySelector("output").textContent = `${r.value} kg`; });
  };

  function mueve(p, anunciarlo = true) {
    let [x, y] = p.map(v => Math.round(v * 10) / 10);
    x = Math.min(6, Math.max(-4, x)); y = Math.min(3.8, Math.max(-3.8, y));
    for (const F of [A, B]) if (Math.hypot(x - F[0], y - F[1]) < 0.4) return;      // no encima de una masa
    P = [x, y]; nx.value = x; ny.value = y; dibuja(anunciarlo);
  }

  function dibuja(anunciarlo = false) {
    const c = calcular(m1, m2, A, B, P);
    const [px, py] = aPx(P);
    pg.setAttribute("transform", `translate(${px},${py})`);
    etqP.setAttribute("x", 12); etqP.setAttribute("y", 22);
    const radio = m => ajustar ? Math.min(7 + 2.2 * Math.sqrt(m), 17) : 7 + 1.4 * Math.sqrt(m) * 2;
    M1.c.setAttribute("r", radio(m1)); M2.c.setAttribute("r", radio(m2));
    const coord = q => q.map(v => num(v, 3, false).replace(/(,\d*?)0+$/, "$1").replace(/,$/, "")).join(q.every(Number.isInteger) ? ", " : "; ");
    for (const [M, mm, nom] of [[M1, m1, "A"], [M2, m2, "B"]]) {
      M.et.textContent = `${op.etiquetas?.[nom] ?? (nom === "A" ? "m₁" : "m₂")} = ${mm} kg  ${nom}(${coord(M.pos)})`;
      const [mx, my] = aPx(M.pos);
      if (!ajustar) { M.et.setAttribute("x", mx + 16); continue; }
      // En los esquemas fijos, la etiqueta va al otro lado de la masa visto desde P (así no la tapan las flechas).
      const [qx, qy] = aPx(P), dl = Math.hypot(mx - qx, my - qy) || 1, ux = (mx - qx) / dl, uy = (my - qy) / dl, rr = radio(mm) + 10;
      const largo = 8.5 * M.et.textContent.length;
      let anc = ux > 0.35 ? "start" : ux < -0.35 ? "end" : "middle", lx = mx + ux * rr, ly = my + uy * rr + (anc === "middle" ? (uy > 0 ? 14 : -4) : 5);
      if (anc === "end" && lx - largo < 4) { anc = "start"; lx = Math.max(4, mx - 20); ly = my + (uy >= 0 ? 1 : -1) * (rr + 14); }
      if (anc === "start" && lx + largo > ANCHO - 4) { anc = "end"; lx = Math.min(ANCHO - 4, mx + 20); ly = my + (uy >= 0 ? 1 : -1) * (rr + 14); }
      // Masas y P en la misma horizontal: etiquetas encima (A) y debajo (B) de la masa; al lado taparían el eje, P y las flechas.
      if (Math.abs(A[1] - P[1]) < 1e-9 && Math.abs(B[1] - P[1]) < 1e-9) { anc = "middle"; lx = mx; ly = nom === "A" ? my - rr - 2 : my + rr + 16; }
      if (anc === "middle") lx = Math.min(Math.max(lx, largo / 2 + 4), ANCHO - largo / 2 - 4);
      M.et.setAttribute("x", lx); M.et.setAttribute("y", ly); M.et.setAttribute("text-anchor", anc);
      M.caja = { anc, lx, ly, largo, mx };
    }
    // Si las dos etiquetas se pisan (masas cercanas a la misma altura), se separan: la izquierda acaba en su masa y la derecha empieza en la suya.
    if (ajustar) {
      const tramo = c => c.anc === "middle" ? [c.lx - c.largo / 2, c.lx + c.largo / 2] : c.anc === "start" ? [c.lx, c.lx + c.largo] : [c.lx - c.largo, c.lx];
      const [i1, i2] = [tramo(M1.caja), tramo(M2.caja)];
      if (Math.abs(M1.caja.ly - M2.caja.ly) < 16 && i1[0] < i2[1] && i2[0] < i1[1]) {
        const [Mi, Md] = M1.caja.mx <= M2.caja.mx ? [M1, M2] : [M2, M1];
        Mi.et.setAttribute("text-anchor", "end"); Mi.et.setAttribute("x", Mi.caja.mx + 6);
        Md.et.setAttribute("text-anchor", "start"); Md.et.setAttribute("x", Md.caja.mx - 6);
      }
    }
    // Escala común: la mayor flecha mide como mucho 170 px
    const maxg = Math.max(c.c1.g, c.c2.g, c.g);
    const k = ajustar ? Math.min(140, 0.9 * Math.min(c.c1.r, c.c2.r) * ESC) / maxg : Math.min(75 / (G * 3 / 13), 170 / maxg);
    const e1 = [px + c.c1.gx * k, py - c.c1.gy * k], e2 = [px + c.c2.gx * k, py - c.c2.gy * k], eT = [px + c.gx * k, py - c.gy * k];
    capaVec.replaceChildren(
      s("line", { x1: e1[0], y1: e1[1], x2: eT[0], y2: eT[1], class: "fig-auxiliar" }),
      s("line", { x1: e2[0], y1: e2[1], x2: eT[0], y2: eT[1], class: "fig-auxiliar" }),
      flecha(px, py, e1[0], e1[1], "vec vec-campo"), flecha(px, py, e2[0], e2[1], "vec vec-campo"),
      ...(c.g * k > 6 ? [flecha(px, py, eT[0], eT[1], "vec vec-campo vec-resultante")] : []));
    const lab = (e, sub, dx = 6, dy = -6) => capaVec.append(etqVec(e[0] + dx, e[1] + dy, "g", sub, "fig-etq-campo"));
    lab(e1, "1"); lab(e2, "2", 6, 20);
    if (c.g * k > 6) lab(eT, "T", -26, -10);
    const fila = (t, v) => [h("dt", { html: t }), h("dd", {}, v)];
    const DES = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-" };
    const L = x => num(x).replace("−", "-").replace(",", "{,}").replace(/·10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/, (_, e) => "\\cdot10^{" + [...e].map(ch => DES[ch]).join("") + "}");
    const K = l => window.katex ? window.katex.renderToString(l, { throwOnError: false, output: "htmlAndMathml" }) : l;
    dl.replaceChildren(...fila(etP, `(${num(P[0], 2, false)}, ${num(P[1], 2, false)}) m`),
      ...fila(K("r_1,\\ r_2"), `${num(c.c1.r, 3, false)} m · ${num(c.c2.r, 3, false)} m`),
      ...fila(K("\\vec g_T"), h("span", { html: K(`${L(c.gx)}\\,\\vec i ${c.gy < 0 ? "-" : "+"} ${L(Math.abs(c.gy))}\\,\\vec j\\ \\text{N kg}^{-1}`) })),
      ...fila(K("|\\vec g_T|"), `${num(c.g)} N kg⁻¹`),
      ...fila(K("V_T"), `${num(c.V)} J kg⁻¹`));
    pg.setAttribute("aria-valuetext", `${etP} en (${num(P[0], 2, false)}, ${num(P[1], 2, false)}) metros`);
    if (anunciarlo) vivo.textContent = `${etP} en (${num(P[0], 2, false)}, ${num(P[1], 2, false)}). Campo total ${num(c.g)} newton por kilo. Potencial ${num(c.V)} julios por kilo.`;
  }

  if (editable) {
    let arrastrando = false;
    const pt = e => { const m = svg.getScreenCTM().inverse(); const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return aM(q.x, q.y); };
    pg.addEventListener("pointerdown", e => { arrastrando = true; svg.setPointerCapture(e.pointerId); e.preventDefault(); });
    svg.addEventListener("pointermove", e => { if (arrastrando) mueve(pt(e), false); });
    svg.addEventListener("pointerup", e => { if (arrastrando) { arrastrando = false; mueve(pt(e)); } });
    svg.addEventListener("click", e => { if (!e.target.closest(".punto-p")) mueve(pt(e)); });
    pg.addEventListener("keydown", e => {
      const paso = e.shiftKey ? 1 : 0.1;
      const dirs = { ArrowLeft: [-paso, 0], ArrowRight: [paso, 0], ArrowUp: [0, paso], ArrowDown: [0, -paso] };
      if (dirs[e.key]) { e.preventDefault(); mueve([P[0] + dirs[e.key][0], P[1] + dirs[e.key][1]]); }
    });
  } else {
    pg.style.cursor = "default";
  }
  const marco = h("div", { class: "interactivo" + (editable ? " editable" : "") });
  marco.append(h("div", {}, svg), editable ? panel : "", vivo);
  cont.replaceChildren(marco);
  dibuja();
}
