// Reflexión y refracción en una superficie plana: ley de Snell, ángulo límite y reflexión total. Sin librerías.
// Opciones: n1, n2, theta (grados), editable. Los ángulos se miden desde la normal.
import { h, num } from "../util.js";

const NS = "http://www.w3.org/2000/svg";
const s_ = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
const W = 600, H = 340, CX = 300, CY = 170, L = 150;
const rad = g => g * Math.PI / 180, grad = r => r * 180 / Math.PI;
const MEDIOS = [["aire", 1], ["agua", 1.33], ["aceite", 1.47], ["vidrio", 1.5], ["diamante", 2.42]];
let contador = 0;

export function snell(n1, n2, theta) {
  const s = n1 * Math.sin(rad(theta)) / n2;
  const limite = n1 > n2 ? grad(Math.asin(n2 / n1)) : null;
  return { limite, total: s > 1, theta2: s > 1 ? null : grad(Math.asin(s)) };
}

export function montar(cont, op) {
  const id = `rf${++contador}`;
  let n1 = op.n1 ?? 1.33, n2 = op.n2 ?? 1, theta = op.theta ?? 30;
  const editable = op.editable !== false;
  const svg = s_("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-labelledby": `${id}-t ${id}-d` });
  const ti = s_("title", { id: `${id}-t` }); ti.textContent = op.titulo || "Ley de Snell";
  const de = s_("desc", { id: `${id}-d` }); de.textContent = op.descripcion || op.alt || "";
  svg.append(ti, de);
  const tx = (x, y, c, cls = "fig-texto fig-pequena fig-halo", an = "start") => { const e = s_("text", { x, y, class: cls, "text-anchor": an }); e.textContent = c; return e; };
  const medio1 = s_("rect", { x: 20, y: 10, width: 560, height: CY - 10, class: "fig-medio-2" });
  const medio2 = s_("rect", { x: 20, y: CY, width: 560, height: H - CY - 10, class: "fig-medio-2" });
  const fijo = s_("g", { "aria-hidden": "true" });
  fijo.append(s_("line", { x1: 20, y1: CY, x2: 580, y2: CY, class: "fig-eje" }), s_("line", { x1: CX, y1: 14, x2: CX, y2: H - 14, class: "fig-cota fig-discontinua" }), tx(CX + 6, 24, "normal"));
  const inc = s_("line", { class: "fig-rayo", style: "stroke-width:3.4" }), ref = s_("line", { class: "fig-rayo" }), tra = s_("line", { class: "fig-rayo", style: "stroke-width:3" });
  const p1 = s_("path", { class: "punta-rayo" }), p2 = s_("path", { class: "punta-rayo" }), p3 = s_("path", { class: "punta-rayo" });
  const e1 = tx(30, CY - 12, ""), e2 = tx(30, CY + 22, ""), aviso = tx(570, CY + 22, "", "fig-texto fig-halo", "end");
  svg.append(medio1, medio2, fijo, inc, ref, tra, p1, p2, p3, e1, e2, aviso);
  const punta = (p, x1, y1, x2, y2) => {
    const a = Math.atan2(y2 - y1, x2 - x1), x = x1 + (x2 - x1) * 0.55, y = y1 + (y2 - y1) * 0.55, q = d => `${(x + 10 * Math.cos(a + d)).toFixed(1)},${(y + 10 * Math.sin(a + d)).toFixed(1)}`;
    p.setAttribute("d", `M${x.toFixed(1)},${y.toFixed(1)} L${q(rad(150))} L${q(rad(-150))} z`);
  };
  const linea = (el, p, x1, y1, x2, y2) => { for (const [k, v] of Object.entries({ x1, y1, x2, y2 })) el.setAttribute(k, v); punta(p, x1, y1, x2, y2); };

  const dl = h("dl"), vivo = h("p", { class: "sr-only", "aria-live": "polite" });
  const panel = h("div", { class: "panel-valores" }, dl);
  const selector = (etq, val, set) => {
    const s = h("select", { "aria-label": etq }, ...MEDIOS.map(([nombre, n]) => h("option", { value: String(n) }, `${nombre} (n = ${num(n, 3, false)})`)));
    s.value = String(val); s.onchange = () => { set(+s.value); dibuja(true); };
    return h("label", { class: "campo" }, h("span", {}, etq), s);
  };
  const out = h("output", {}, `${theta}°`);
  const r = h("input", { type: "range", min: 0, max: 89, step: 1, value: theta, "aria-label": "Ángulo de incidencia" });
  r.oninput = () => { theta = +r.value; out.textContent = `${theta}°`; dibuja(); }; r.onchange = () => dibuja(true);
  if (editable) panel.append(h("div", { class: "controles-fig" },
    h("label", { class: "campo" }, h("span", {}, "Ángulo de incidencia θ₁ = ", out), r),
    selector("Medio 1 (arriba)", n1, v => n1 = v), selector("Medio 2 (abajo)", n2, v => n2 = v)));

  function dibuja(anunciar = false) {
    const e = snell(n1, n2, theta), t1 = rad(theta);
    linea(inc, p1, CX - L * Math.sin(t1), CY - L * Math.cos(t1), CX, CY);
    linea(ref, p2, CX, CY, CX + L * Math.sin(t1), CY - L * Math.cos(t1));
    ref.style.strokeWidth = e.total ? "3.4" : "1.2";
    tra.style.display = p3.style.display = e.total ? "none" : "";
    if (!e.total) linea(tra, p3, CX, CY, CX + L * Math.sin(rad(e.theta2)), CY + L * Math.cos(rad(e.theta2)));
    medio1.style.opacity = String(0.04 + (n1 - 1) * 0.1); medio2.style.opacity = String(0.04 + (n2 - 1) * 0.1);
    e1.textContent = `medio 1: n₁ = ${num(n1, 3, false)}`; e2.textContent = `medio 2: n₂ = ${num(n2, 3, false)}`;
    aviso.textContent = e.total ? "reflexión total" : "";
    const fila = (a, b) => [h("dt", {}, a), h("dd", {}, b)];
    dl.replaceChildren(...fila("θ reflejado", `${theta}°`), ...fila("θ₂ refractado", e.total ? "no hay (sen θ₂ > 1)" : `${num(e.theta2, 3, false)}°`),
      ...fila("ángulo límite", e.limite === null ? "no existe (n₁ ≤ n₂)" : `${num(e.limite, 3, false)}°`),
      ...fila("v₁ → v₂", `${num(3 / n1, 3, false)}·10⁸ → ${num(3 / n2, 3, false)}·10⁸ m/s`));
    if (anunciar) vivo.textContent = e.total ? `Reflexión total. El ángulo límite es ${num(e.limite, 3, false)} grados.` : `Ángulo de refracción ${num(e.theta2, 3, false)} grados.`;
  }
  const marco = h("div", { class: "interactivo" + (editable ? " editable" : "") });
  marco.append(h("div", {}, svg), panel, vivo);
  cont.replaceChildren(marco);
  dibuja();
}
