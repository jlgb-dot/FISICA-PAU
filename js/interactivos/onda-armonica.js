// Onda armónica y(x,t) = A sen(ωt ∓ kx + φ₀) en una cuerda: animación con dos puntos P y Q, sus velocidades de vibración
// y la diferencia de fase entre ellos. Sin librerías; con prefers-reduced-motion arranca en pausa.
// Con modo: "estacionaria", cuerda de L = 4 m fija por los extremos: armónico n, nodos, vientres y un punto P.
// Opciones: A (m), f (Hz), lam (m), sentido (+1 hacia +x, −1 hacia −x), xP, xQ (m), editable.
import { h, num } from "../util.js";

const NS = "http://www.w3.org/2000/svg";
const s_ = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
const W = 600, H = 300, OX = 40, OY = 150, LX = 520, XMAX = 4;          // 4 m de cuerda en 520 px
const EXA = 90;                                                            // px para la amplitud máxima (0,5 m)
let contador = 0;

export function estado(A, f, lam, sentido, x, t) {
  const w = 2 * Math.PI * f, k = 2 * Math.PI / lam, fase = w * t - sentido * k * x;
  return { y: A * Math.sin(fase), v: A * w * Math.cos(fase), vmax: A * w, vp: lam * f };
}

export function montar(cont, op) {
  if (op.modo === "estacionaria") return montarEstacionaria(cont, op);
  const id = `oa${++contador}`;
  let A = op.A ?? 0.3, f = op.f ?? 0.5, lam = op.lam ?? 2, sentido = op.sentido ?? 1, xP = op.xP ?? 1, xQ = op.xQ ?? 2;
  const editable = op.editable !== false;
  const reducir = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let t = 0, corriendo = !reducir, ultimo = null;
  const X = x => OX + x / XMAX * LX, Y = y => OY - y / 0.5 * EXA;

  const svg = s_("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-labelledby": `${id}-t ${id}-d` });
  const ti = s_("title", { id: `${id}-t` }); ti.textContent = op.titulo || "Onda armónica";
  const de = s_("desc", { id: `${id}-d` }); de.textContent = op.descripcion || op.alt || "";
  const defs = s_("defs");
  for (const k of ["vel", "eje"]) { const m = s_("marker", { id: `${id}-${k}`, viewBox: "0 0 10 10", refX: "9", refY: "5", markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse" }); m.append(s_("path", { d: "M0,0 L10,5 L0,10 z", class: `punta punta-${k === "eje" ? "cota" : k}` })); defs.append(m); }
  svg.append(ti, de, defs);
  const fijo = s_("g", { "aria-hidden": "true" });
  fijo.append(s_("line", { x1: OX - 10, y1: OY, x2: OX + LX + 20, y2: OY, class: "fig-eje", "marker-end": `url(#${id}-eje)` }));
  const tx = (x, y, c, cls = "fig-texto fig-pequena fig-halo", an = "start") => { const e = s_("text", { x, y, class: cls, "text-anchor": an }); e.textContent = c; return e; };
  fijo.append(tx(OX + LX + 18, OY + 22, "x (m)", "fig-texto fig-pequena", "end"));
  for (let x = 0; x < XMAX; x++) fijo.append(s_("line", { x1: X(x), y1: OY - 4, x2: X(x), y2: OY + 4, class: "fig-eje" }), tx(X(x), OY + 20, String(x), "fig-texto fig-pequena", "middle"));
  svg.append(fijo);
  const curva = s_("polyline", { class: "fig-onda" });
  const flechaVp = s_("line", { class: "vec vec-vel", "marker-end": `url(#${id}-vel)` });
  const etVp = tx(0, 0, "", "fig-texto fig-etq-vel fig-halo");
  const crear = n => { const g = s_("g"); const ln = s_("line", { class: "vec vec-vel", "marker-end": `url(#${id}-vel)` }); const c = s_("circle", { r: 7, class: "fig-particula" }); const e = tx(0, 0, n, "fig-texto fig-halo"); g.append(ln, c, e); return { g, ln, c, e }; };
  const P = crear("P"), Q = crear("Q");
  svg.append(curva, flechaVp, etVp, P.g, Q.g);

  const dl = h("dl"), vivo = h("p", { class: "sr-only", "aria-live": "polite" });
  const btn = h("button", { type: "button", class: "btn btn-peq" }, corriendo ? "Pausa" : "Reproducir");
  btn.onclick = () => { corriendo = !corriendo; btn.textContent = corriendo ? "Pausa" : "Reproducir"; ultimo = null; if (corriendo) requestAnimationFrame(bucle); };
  const paso = h("button", { type: "button", class: "btn btn-peq" }, "+ T/8");
  paso.onclick = () => { t += 1 / f / 8; dibuja(true); };
  const rango = (etq, min, max, st, val, fmt, set) => {
    const out = h("output", {}, fmt(val)); const r = h("input", { type: "range", min, max, step: st, value: val, "aria-label": etq });
    r.oninput = () => { set(+r.value); out.textContent = fmt(+r.value); dibuja(); }; r.onchange = () => dibuja(true);
    return h("label", { class: "campo" }, h("span", {}, etq, " = ", out), r);
  };
  const m = v => `${num(v, 2, false)} m`;
  const sel = h("select", { "aria-label": "Sentido de propagación" }, h("option", { value: "1" }, "hacia +x (ωt − kx)"), h("option", { value: "-1" }, "hacia −x (ωt + kx)"));
  sel.value = String(sentido); sel.onchange = () => { sentido = +sel.value; dibuja(true); };
  const panel = h("div", { class: "panel-valores" }, dl, h("div", { class: "fila" }, btn, paso));
  if (editable) panel.append(h("div", { class: "controles-fig" },
    rango("Amplitud A", 0.05, 0.5, 0.05, A, m, v => A = v),
    rango("Frecuencia f", 0.2, 1.5, 0.1, f, v => `${num(v, 2, false)} Hz`, v => f = v),
    rango("Longitud de onda λ", 0.5, 4, 0.25, lam, m, v => lam = v),
    rango("Posición de Q", 0, 4, 0.25, xQ, m, v => xQ = v),
    h("label", { class: "campo" }, h("span", {}, "Sentido"), sel)));

  function dibuja(anunciar = false) {
    const pts = []; for (let i = 0; i <= 260; i++) { const x = XMAX * i / 260; pts.push(`${X(x).toFixed(1)},${Y(estado(A, f, lam, sentido, x, t).y).toFixed(1)}`); }
    curva.setAttribute("points", pts.join(" "));
    const e0 = estado(A, f, lam, sentido, 0, t);
    const xa = sentido > 0 ? 420 : 520, xb = sentido > 0 ? 520 : 420;
    for (const [k, v] of Object.entries({ x1: xa, y1: 30, x2: xb, y2: 30 })) flechaVp.setAttribute(k, v);
    etVp.setAttribute("x", 300); etVp.setAttribute("y", 36); etVp.textContent = `v_p = λf = ${num(e0.vp, 3, false)} m/s`;
    const pon = (Pt, x) => {
      const e = estado(A, f, lam, sentido, x, t), px = X(x), py = Y(e.y), largo = e.v / (e0.vmax || 1) * 55;
      Pt.c.setAttribute("cx", px); Pt.c.setAttribute("cy", py); Pt.e.setAttribute("x", px + 10); Pt.e.setAttribute("y", py + (e.y > 0 ? -12 : 24));
      for (const [k, v] of Object.entries({ x1: px, y1: py, x2: px, y2: py - largo })) Pt.ln.setAttribute(k, v);
      Pt.ln.style.display = Math.abs(largo) < 6 ? "none" : ""; return e;
    };
    const eP = pon(P, xP), eQ = pon(Q, xQ);
    let dphi = 2 * Math.PI * Math.abs(xQ - xP) / lam; const vueltas = dphi / (2 * Math.PI); dphi = dphi % (2 * Math.PI);
    const rel = Math.abs(dphi) < 1e-6 || Math.abs(dphi - 2 * Math.PI) < 1e-6 ? "en fase" : Math.abs(dphi - Math.PI) < 1e-6 ? "en oposición" : "desfasados";
    const fila = (a, b) => [h("dt", {}, a), h("dd", {}, b)];
    dl.replaceChildren(...fila("ω = 2πf", `${num(2 * Math.PI * f, 3, false)} rad/s`), ...fila("k = 2π/λ", `${num(2 * Math.PI / lam, 3, false)} rad/m`),
      ...fila("v_p", `${num(e0.vp, 3, false)} m/s (constante)`), ...fila("v_max = Aω", `${num(e0.vmax, 3, false)} m/s`),
      ...fila("v de P", `${num(eP.v, 2, false)} m/s`), ...fila("v de Q", `${num(eQ.v, 2, false)} m/s`),
      ...fila("Δφ (P, Q)", `${num(dphi, 3, false)} rad · ${num(vueltas, 3, false)} λ → ${rel}`));
    if (anunciar) vivo.textContent = `Velocidad de propagación ${num(e0.vp, 3, false)} metros por segundo. Velocidad máxima de vibración ${num(e0.vmax, 3, false)}. P y Q ${rel}, diferencia de fase ${num(dphi, 3, false)} radianes.`;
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

// Onda estacionaria y = Av sen(kx) cos(ωt) en una cuerda de 4 m fija por los extremos (Av = 2A, amplitud en un vientre).
export function modoEstacionario(n, v, Av, x, t) {
  const lam = 2 * XMAX / n, f = v / lam, k = 2 * Math.PI / lam, w = 2 * Math.PI * f, amp = Av * Math.sin(k * x);
  return { lam, f, k, w, amp: Math.abs(amp), y: amp * Math.cos(w * t), v: -amp * w * Math.sin(w * t) };
}

function montarEstacionaria(cont, op) {
  const id = `oe${++contador}`;
  let n = op.n ?? 3, Av = op.Av ?? 0.4, xP = op.xP ?? 0.5, viajeras = op.viajeras === true;
  const v = op.v ?? 2, editable = op.editable !== false;
  const reducir = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let t = 0, corriendo = !reducir, ultimo = null;
  const X = x => OX + x / XMAX * LX, Y = y => OY - y / 0.5 * EXA;

  const svg = s_("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-labelledby": `${id}-t ${id}-d` });
  const ti = s_("title", { id: `${id}-t` }); ti.textContent = op.titulo || "Onda estacionaria";
  const de = s_("desc", { id: `${id}-d` }); de.textContent = op.descripcion || op.alt || "";
  const defs = s_("defs");
  const mk = s_("marker", { id: `${id}-vel`, viewBox: "0 0 10 10", refX: "9", refY: "5", markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse" });
  mk.append(s_("path", { d: "M0,0 L10,5 L0,10 z", class: "punta punta-vel" })); defs.append(mk);
  svg.append(ti, de, defs);
  const tx = (x, y, c, cls = "fig-texto fig-pequena fig-halo", an = "start") => { const e = s_("text", { x, y, class: cls, "text-anchor": an }); e.textContent = c; return e; };
  const fijo = s_("g", { "aria-hidden": "true" });
  fijo.append(s_("line", { x1: OX, y1: OY, x2: OX + LX, y2: OY, class: "fig-eje" }));
  for (const x of [0, XMAX]) fijo.append(s_("rect", { x: X(x) - 4, y: OY - 110, width: 8, height: 220, class: "fig-obstaculo", opacity: ".45" }));
  for (let x = 0; x <= XMAX; x++) fijo.append(tx(X(x), OY + 130, `${x} m`, "fig-texto fig-pequena", "middle"));
  svg.append(fijo);
  const env1 = s_("polyline", { class: "fig-auxiliar" }), env2 = s_("polyline", { class: "fig-auxiliar" });
  const w1 = s_("polyline", { class: "fig-tray" }), w2 = s_("polyline", { class: "fig-onda-2" });
  const curva = s_("polyline", { class: "fig-onda" });
  const marcas = s_("g");
  const flecha = s_("line", { class: "vec vec-vel", "marker-end": `url(#${id}-vel)` });
  const punto = s_("circle", { r: 7, class: "fig-particula" }), etP = tx(0, 0, "P", "fig-texto fig-halo");
  svg.append(env1, env2, w1, w2, curva, marcas, flecha, punto, etP);

  const dl = h("dl"), vivo = h("p", { class: "sr-only", "aria-live": "polite" });
  const btn = h("button", { type: "button", class: "btn btn-peq" }, corriendo ? "Pausa" : "Reproducir");
  btn.onclick = () => { corriendo = !corriendo; btn.textContent = corriendo ? "Pausa" : "Reproducir"; ultimo = null; if (corriendo) requestAnimationFrame(bucle); };
  const paso = h("button", { type: "button", class: "btn btn-peq" }, "+ T/8");
  paso.onclick = () => { t += 1 / modoEstacionario(n, v, Av, xP, 0).f / 8; dibuja(true); };
  const rango = (etq, min, max, st, val, fmt, set) => {
    const out = h("output", {}, fmt(val)); const r = h("input", { type: "range", min, max, step: st, value: val, "aria-label": etq });
    r.oninput = () => { set(+r.value); out.textContent = fmt(+r.value); dibuja(); }; r.onchange = () => dibuja(true);
    return h("label", { class: "campo" }, h("span", {}, etq, " = ", out), r);
  };
  const chk = h("input", { type: "checkbox" }); chk.checked = viajeras; chk.onchange = () => { viajeras = chk.checked; dibuja(); };
  const panel = h("div", { class: "panel-valores" }, dl, h("div", { class: "fila" }, btn, paso));
  if (editable) panel.append(h("div", { class: "controles-fig" },
    rango("Armónico n", 1, 6, 1, n, x => String(x), x => n = x),
    rango("Amplitud en un vientre 2A", 0.1, 0.5, 0.05, Av, x => `${num(x, 2, false)} m`, x => Av = x),
    rango("Posición de P", 0, 4, 0.1, xP, x => `${num(x, 2, false)} m`, x => xP = x),
    h("label", { class: "campo" }, h("span", {}, chk, " Ver las dos ondas viajeras"))));

  function pts(fn) { const a = []; for (let i = 0; i <= 260; i++) { const x = XMAX * i / 260; a.push(`${X(x).toFixed(1)},${Y(fn(x)).toFixed(1)}`); } return a.join(" "); }
  function dibuja(anunciar = false) {
    const e = modoEstacionario(n, v, Av, xP, t);
    curva.setAttribute("points", pts(x => modoEstacionario(n, v, Av, x, t).y));
    env1.setAttribute("points", pts(x => Av * Math.sin(e.k * x))); env2.setAttribute("points", pts(x => -Av * Math.sin(e.k * x)));
    // y = A sen(kx − ωt) + A sen(kx + ωt) = 2A sen(kx) cos(ωt)
    for (const [el, s] of [[w1, 1], [w2, -1]]) { el.style.display = viajeras ? "" : "none"; if (viajeras) el.setAttribute("points", pts(x => Av / 2 * Math.sin(e.k * x - s * e.w * t))); }
    marcas.replaceChildren();
    for (let i = 0; i <= n; i++) marcas.append(s_("circle", { cx: X(i * e.lam / 2), cy: OY, r: 5, class: "fig-punto" }), tx(X(i * e.lam / 2), OY + 112, "N", "fig-texto fig-pequena fig-halo", "middle"));
    for (let i = 0; i < n; i++) marcas.append(tx(X((2 * i + 1) * e.lam / 4), 26, "V", "fig-texto fig-etq-curva fig-halo", "middle"));
    const px = X(xP), py = Y(e.y), vmax = Av * e.w, largo = e.v / (vmax || 1) * 55;
    punto.setAttribute("cx", px); punto.setAttribute("cy", py); etP.setAttribute("x", px + 10); etP.setAttribute("y", py - 10);
    for (const [k, val] of Object.entries({ x1: px, y1: py, x2: px, y2: py - largo })) flecha.setAttribute(k, val);
    flecha.style.display = Math.abs(largo) < 6 ? "none" : "";
    const amp = e.amp < 1e-9 ? 0 : e.amp;
    const tipo = amp === 0 ? "nodo" : Math.abs(amp - Av) < 1e-9 ? "vientre" : "punto intermedio";
    const fila = (a, b) => [h("dt", {}, a), h("dd", {}, b)];
    dl.replaceChildren(...fila("λ = 2L/n", `${num(e.lam, 3, false)} m`), ...fila("f = nv/2L", `${num(e.f, 3, false)} Hz (v = ${num(v, 2, false)} m/s)`),
      ...fila("nodos cada λ/2", `${num(e.lam / 2, 3, false)} m (${n + 1} nodos)`), ...fila("Amplitud en P", `${num(amp, 3, false)} m · ${tipo}`),
      ...fila("v máx de P", `${num(amp * e.w, 3, false)} m/s`), ...fila("v de P ahora", `${num(amp === 0 ? 0 : e.v, 2, false)} m/s`));
    if (anunciar) vivo.textContent = `Armónico ${n}: longitud de onda ${num(e.lam, 3, false)} metros y frecuencia ${num(e.f, 3, false)} hercios. P es un ${tipo}, amplitud ${num(amp, 3, false)} metros.`;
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
