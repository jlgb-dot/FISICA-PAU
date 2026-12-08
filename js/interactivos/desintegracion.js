// Desintegración radiactiva: 400 núcleos al azar frente a la ley N = N₀·2^(−t/T). Opciones: T (s). Sin librerías.
import { h, num } from "../util.js";

const NS = "http://www.w3.org/2000/svg";
const s_ = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
const N0 = 400, W = 600, H = 270, GX = 290, GY = 232, GW = 288, GH = 196, TMAX = 5;
let contador = 0;

export const teorica = (tT) => N0 * 2 ** -tT;

export function montar(cont, op) {
  const id = `ds${++contador}`;
  let T = op.T ?? 4, tT = 0, vivos = N0, corriendo = false, ultimo = null, acum = 0, puntos = [[0, N0]];
  const svg = s_("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-labelledby": `${id}-t ${id}-d` });
  const ti = s_("title", { id: `${id}-t` }); ti.textContent = op.titulo || "Desintegración radiactiva";
  const de = s_("desc", { id: `${id}-d` }); de.textContent = op.descripcion || op.alt || "";
  const tx = (x, y, c, an = "start") => { const e = s_("text", { x, y, class: "fig-texto fig-pequena fig-halo", "text-anchor": an }); e.textContent = c; return e; };
  svg.append(ti, de);
  const nucleos = Array.from({ length: N0 }, (_, i) => {
    const c = s_("circle", { cx: 18 + (i % 20) * 12, cy: 18 + Math.floor(i / 20) * 12, r: 4.6 }); svg.append(c); return { c, vivo: true };
  });
  const X = k => GX + k / TMAX * GW, Y = n => GY - n / N0 * GH;
  svg.append(s_("line", { x1: GX, y1: GY, x2: GX + GW + 6, y2: GY, class: "fig-eje" }), s_("line", { x1: GX, y1: GY, x2: GX, y2: GY - GH - 14, class: "fig-eje" }));
  for (let k = 1; k <= TMAX; k++) svg.append(s_("line", { x1: X(k), y1: GY, x2: X(k), y2: GY - GH, class: "fig-rejilla" }), tx(X(k), GY + 18, k === 1 ? "T½" : `${k}T½`, "middle"));
  for (const n of [400, 200, 100]) svg.append(s_("line", { x1: GX, y1: Y(n), x2: GX + GW, y2: Y(n), class: "fig-rejilla" }), tx(GX - 6, Y(n) + 4, String(n), "end"));
  svg.append(tx(GX + 8, 22, "N: teórica (trazos) y real"),
    s_("polyline", { points: Array.from({ length: 101 }, (_, i) => `${X(i / 20).toFixed(1)},${Y(teorica(i / 20)).toFixed(1)}`).join(" "), class: "fig-onda-2" }));
  const real = s_("polyline", { class: "fig-curva" }), marca = s_("circle", { r: 5, class: "fig-punto" });
  svg.append(real, marca, tx(14, 262, "relleno: sin desintegrar · hueco: desintegrado"));

  // Un paso corto: cada superviviente se desintegra con la misma probabilidad, 1 − 2^(−dt/T).
  function paso(d) {
    d = Math.min(d, TMAX - tT);
    if (d <= 0) return;
    const p = 1 - 2 ** -d;
    for (const n of nucleos) if (n.vivo && Math.random() < p) { n.vivo = false; vivos--; }
    tT += d; puntos.push([tT, vivos]);
  }
  const dl = h("dl"), vivo = h("p", { class: "sr-only", "aria-live": "polite" });
  const panel = h("div", { class: "panel-valores" }, dl);
  const boton = (texto, accion) => { const b = h("button", { type: "button", class: "btn btn-peq" }, texto); b.onclick = accion; return b; };
  const btn = boton("Reproducir", () => { if (tT >= TMAX) reinicia(); corriendo = !corriendo; btn.textContent = corriendo ? "Pausa" : "Reproducir"; ultimo = null; acum = 0; if (corriendo) requestAnimationFrame(bucle); else dibuja(true); });
  const para = () => { corriendo = false; btn.textContent = "Reproducir"; };
  function reinicia() { para(); tT = 0; vivos = N0; puntos = [[0, N0]]; nucleos.forEach(n => { n.vivo = true; }); dibuja(); }
  const out = h("output", {}, `${T} s`);
  const r = h("input", { type: "range", min: 1, max: 10, step: 1, value: T, "aria-label": "Periodo de semidesintegración" });
  r.oninput = () => { T = +r.value; out.textContent = `${T} s`; reinicia(); };
  if (op.editable !== false) panel.append(h("div", { class: "controles-fig" },
    h("label", { class: "campo" }, h("span", {}, "Periodo T½ = ", out), r),
    h("div", { class: "par" }, btn, boton("+ un T½", () => { para(); const meta = Math.min(TMAX, tT + 1); while (tT < meta - 1e-9) paso(Math.min(0.1, meta - tT)); dibuja(true); })),
    boton("Reiniciar", reinicia)));

  function dibuja(anunciar = false) {
    for (const n of nucleos) n.c.setAttribute("class", n.vivo ? "fig-proton" : "fig-celda");
    real.setAttribute("points", puntos.map(([k, n]) => `${X(k).toFixed(1)},${Y(n).toFixed(1)}`).join(" "));
    marca.setAttribute("cx", X(tT).toFixed(1)); marca.setAttribute("cy", Y(vivos).toFixed(1));
    const lam = Math.log(2) / T;
    const fila = (a, b) => [h("dt", {}, a), h("dd", {}, b)];
    dl.replaceChildren(...fila("tiempo", `${num(tT * T, 3, false)} s = ${num(tT, 3, false)} T½`),
      ...fila("N real", String(vivos)), ...fila("N teórico", String(Math.round(teorica(tT)))),
      ...fila("λ = ln 2 / T½", `${num(lam, 3, false)} s⁻¹`), ...fila("A = λN", `${num(lam * vivos, 3, false)} Bq`));
    if (anunciar) vivo.textContent = `Han pasado ${num(tT, 3, false)} periodos. Quedan ${vivos} núcleos; la teoría predice ${Math.round(teorica(tT))}.`;
  }
  function bucle(ahora) {
    if (!corriendo || !svg.isConnected) return;
    acum += ultimo === null ? 0 : Math.min(0.1, (ahora - ultimo) / 1000);
    ultimo = ahora;
    if (acum >= 0.1) { paso(acum / T); acum = 0; dibuja(); }
    if (tT >= TMAX - 1e-9) { para(); dibuja(true); return; }
    requestAnimationFrame(bucle);
  }
  const marco = h("div", { class: "interactivo" + (op.editable !== false ? " editable" : "") });
  marco.append(h("div", {}, svg), panel, vivo);
  cont.replaceChildren(marco);
  dibuja();
}
