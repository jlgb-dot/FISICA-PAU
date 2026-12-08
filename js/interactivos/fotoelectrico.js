// Célula fotoeléctrica: metal, frecuencia, intensidad y tensión. Modelo simplificado en una dimensión
// (energías de salida repartidas entre 0 y la máxima). Opciones: W (eV), f (10¹⁴ Hz), I (%), V (V). Sin librerías.
import { h, num } from "../util.js";

const NS = "http://www.w3.org/2000/svg";
const s_ = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
const HP = 6.63e-34, QE = 1.6e-19, ME = 9.1e-31;
const METALES = [["cesio", 2.1], ["potasio", 2.3], ["cinc", 4.3], ["cobre", 4.7]];
const W_ = 600, H_ = 250, X0 = 90, X1 = 520, NMAX = 24;
let contador = 0;

export function fotoefecto(W, f14, V) {
  const foton = HP * f14 * 1e14 / QE, ec = foton - W, emite = ec > 0;
  const V0 = emite ? ec : 0;
  const fraccion = !emite ? 0 : V >= 0 ? 1 : Math.max(0, 1 + V / V0);
  return { foton, emite, ec: emite ? ec : null, V0: emite ? V0 : null, v: emite ? Math.sqrt(2 * ec * QE / ME) : null, fraccion };
}

export function montar(cont, op) {
  const id = `fe${++contador}`;
  let W = op.W ?? 2.3, f = op.f ?? 8, I = op.I ?? 60, V = op.V ?? 0;
  const reducir = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let corriendo = !reducir, ultimo = null;
  const svg = s_("svg", { viewBox: `0 0 ${W_} ${H_}`, role: "img", "aria-labelledby": `${id}-t ${id}-d` });
  const ti = s_("title", { id: `${id}-t` }); ti.textContent = op.titulo || "Célula fotoeléctrica";
  const de = s_("desc", { id: `${id}-d` }); de.textContent = op.descripcion || op.alt || "";
  const tx = (x, y, c, cls = "fig-texto fig-pequena fig-halo", an = "start") => { const e = s_("text", { x, y, class: cls, "text-anchor": an }); e.textContent = c; return e; };
  svg.append(ti, de,
    s_("rect", { x: 40, y: 40, width: 530, height: 160, rx: 70, class: "fig-tubo-vacio" }),
    s_("rect", { x: X0 - 16, y: 60, width: 14, height: 120, class: "fig-placa" }),
    s_("rect", { x: X1 + 4, y: 60, width: 7, height: 120, class: "fig-placa" }),
    tx(X0 - 10, 220, "cátodo", undefined, "middle"), tx(X1 + 8, 220, "ánodo", undefined, "middle"));
  const luz = s_("g"), nube = s_("g", { "aria-hidden": "true" });
  const rotulo = tx(300, 28, "", "fig-texto fig-halo", "middle"), signo = tx(X1 - 4, 238, "", undefined, "end");
  svg.append(luz, nube, rotulo, signo);

  const electrones = Array.from({ length: NMAX }, (_, i) => {
    const c = s_("circle", { r: 6, class: "fig-electron" }); nube.append(c);
    return { c, y: 68 + ((i * 47) % 108), fr: ((i * 7) % NMAX + 1) / NMAX, retraso: (i * 0.137) % 1.6, x: 0, v: 0, vivo: false };
  });

  function colorLuz() {
    const nm = 3e8 / (f * 1e14) * 1e9;
    if (nm > 750) return ["fig-color-rojo", "infrarrojo"];
    if (nm < 380) return ["fig-color-violeta", "ultravioleta"];
    const t = [[620, "rojo"], [590, "naranja"], [565, "amarillo"], [500, "verde"], [440, "azul"], [0, "violeta"]].find(([l]) => nm >= l)[1];
    return [`fig-color-${t}`, t];
  }
  function pintaLuz() {
    luz.replaceChildren();
    const [cls] = colorLuz(), n = Math.ceil(I / 25), per = Math.max(7, 120 / f);
    for (let k = 0; k < n; k++) {
      const x1 = 170 + k * 28, y1 = 6, x2 = X0, y2 = 80 + k * 28, L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1);
      let d = "";
      for (let t = 0; t <= L; t += 2) { const o = 5 * Math.sin(2 * Math.PI * t / per); d += `${t ? "L" : "M"}${(x1 + t * Math.cos(a) - o * Math.sin(a)).toFixed(1)},${(y1 + t * Math.sin(a) + o * Math.cos(a)).toFixed(1)} `; }
      luz.append(s_("path", { d, class: cls }));
    }
  }

  function avanza(dt) {
    const e = fotoefecto(W, f, V), activos = e.emite ? Math.round(NMAX * I / 100) : 0;
    electrones.forEach((el, i) => {
      if (i >= activos) { el.vivo = false; el.c.style.display = "none"; return; }
      if (!el.vivo) {
        el.retraso -= dt;
        if (el.retraso > 0) { el.c.style.display = "none"; return; }
        el.vivo = true; el.x = 0; el.v = 0.55 * Math.sqrt(e.ec * el.fr);
      }
      const a = 0.55 * 0.55 * V / 2;
      el.x += el.v * dt + a * dt * dt / 2; el.v += a * dt;
      if (el.x < 0 || el.x > 1 || (Math.abs(el.v) < 0.02 && V === 0)) { el.vivo = false; el.retraso = 0.15 + (i % 5) * 0.12; el.c.style.display = "none"; return; }
      el.c.style.display = ""; el.c.setAttribute("cx", (X0 + 6 + el.x * (X1 - X0 - 8)).toFixed(1)); el.c.setAttribute("cy", el.y);
    });
  }

  const dl = h("dl"), vivo = h("p", { class: "sr-only", "aria-live": "polite" });
  const panel = h("div", { class: "panel-valores" }, dl);
  const desliza = (etq, min, max, paso, val, texto, set) => {
    const out = h("output", {}, texto(val));
    const r = h("input", { type: "range", min, max, step: paso, value: val, "aria-label": etq });
    r.oninput = () => { set(+r.value); out.textContent = texto(+r.value); dibuja(); }; r.onchange = () => dibuja(true);
    return h("label", { class: "campo" }, h("span", {}, `${etq}: `, out), r);
  };
  const sel = h("select", { "aria-label": "Metal del cátodo" }, ...METALES.map(([n, w]) => h("option", { value: String(w) }, `${n} (W₀ = ${num(w, 2, false)} eV)`)));
  sel.value = String(W); sel.onchange = () => { W = +sel.value; dibuja(true); };
  const btn = h("button", { type: "button", class: "btn btn-peq" }, corriendo ? "Pausa" : "Reproducir");
  btn.onclick = () => { corriendo = !corriendo; btn.textContent = corriendo ? "Pausa" : "Reproducir"; ultimo = null; if (corriendo) requestAnimationFrame(bucle); };
  if (op.editable !== false) panel.append(h("div", { class: "controles-fig" },
    h("label", { class: "campo" }, h("span", {}, "Metal"), sel),
    desliza("Frecuencia (10¹⁴ Hz)", 3, 20, 0.5, f, v => num(v, 3, false), v => f = v),
    desliza("Intensidad de la luz", 0, 100, 5, I, v => `${v} %`, v => I = v),
    desliza("Tensión ánodo − cátodo", -8, 4, 0.1, V, v => `${v.toFixed(1).replace(".", ",").replace("-", "−")} V`, v => V = v),
    btn));

  function dibuja(anunciar = false) {
    const e = fotoefecto(W, f, V), corriente = I * e.fraccion;
    pintaLuz();
    const [, nombre] = colorLuz();
    rotulo.textContent = e.emite ? `luz: ${nombre}` : `luz: ${nombre} · sin emisión (hf < W₀)`;
    signo.textContent = V < 0 ? "ánodo negativo: frena" : V > 0 ? "ánodo positivo: atrae" : "sin tensión";
    const fila = (a, b) => [h("dt", {}, a), h("dd", {}, b)];
    dl.replaceChildren(...fila("energía del fotón", `${num(e.foton, 3, false)} eV`),
      ...fila("Ec máxima", e.emite ? `${num(e.ec, 3, false)} eV` : "—"),
      ...fila("v máxima", e.emite ? `${num(e.v, 3)} m/s` : "—"),
      ...fila("potencial de frenado V₀", e.emite ? `${num(e.V0, 3, false)} V` : "—"),
      ...fila("corriente (relativa)", `${Math.round(corriente)} %`));
    if (!corriendo) { electrones.forEach(el => { el.retraso = 0; }); for (let k = 0; k < 8; k++) avanza(0.1); }
    if (anunciar) vivo.textContent = e.emite ? `Hay emisión. Energía cinética máxima ${num(e.ec, 3, false)} electronvoltios. Corriente ${Math.round(corriente)} por ciento.` : "No hay emisión: la frecuencia está por debajo del umbral.";
  }
  function bucle(ahora) {
    if (!corriendo || !svg.isConnected) return;
    const dt = ultimo === null ? 0.016 : Math.min(0.05, (ahora - ultimo) / 1000);
    ultimo = ahora; avanza(dt); requestAnimationFrame(bucle);
  }
  const marco = h("div", { class: "interactivo" + (op.editable !== false ? " editable" : "") });
  marco.append(h("div", {}, svg), panel, vivo);
  cont.replaceChildren(marco);
  dibuja(); if (corriendo) requestAnimationFrame(bucle);
}
