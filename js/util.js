// Utilidades comunes: DOM, formato numérico de examen y lectura de respuestas.

export const $ = (sel, raiz = document) => raiz.querySelector(sel);
export const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/** Crea un elemento: h("button", {class: "btn", onclick: f}, "Texto", otroNodo). */
export function h(tag, attrs = {}, ...hijos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
    else if (k === "html") el.innerHTML = v;
    else if (k === "class") el.className = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of hijos.flat()) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}

export function anunciar(texto) {
  const a = document.getElementById("anuncios");
  if (a) { a.textContent = ""; setTimeout(() => { a.textContent = texto; }, 30); }
}

const SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻" };
/** Número en notación de examen: −2,56·10⁻¹¹ (c cifras significativas). */
export function num(x, c = 3, cientifica = null) {
  if (!isFinite(x)) return "—";
  if (x === 0) return "0";
  let e = Math.floor(Math.log10(Math.abs(x)));
  let m = Number((x / 10 ** e).toFixed(c - 1));
  if (Math.abs(m) >= 10) { m /= 10; e += 1; }
  if (cientifica === null) cientifica = e < -2 || e > 3;
  let s;
  if (!cientifica) s = x.toFixed(Math.max(c - 1 - e, 0));
  else s = m.toFixed(c - 1) + "·10" + String(e).split("").map(d => SUP[d]).join("");
  return s.replace(".", ",").replace("-", "−");
}

const DESUP = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-" };
/** Lee lo que escribe el alumno: "−2,56·10⁻¹¹", "-2.56e-11", "-2,56*10^-11", "2,56 x 10^-11". */
export function leerNumero(texto) {
  if (texto == null) return NaN;
  let t = String(texto).trim().replace(/\s+/g, "").replace(/[−–]/g, "-").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]/g, c => DESUP[c]);
  t = t.replace(/(\d),(\d)/g, "$1.$2");
  t = t.replace(/[·*x×]10\^?(\(?-?\d+\)?)/i, (_, e) => "e" + e.replace(/[()]/g, ""));
  t = t.replace(/^10\^?(-?\d+)$/, "1e$1");
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t)) return NaN;
  return Number(t);
}

/** Normaliza una unidad para compararla: "N kg⁻¹" ≡ "N/kg" ≡ "N·kg^-1". */
export function normUnidad(u) {
  return String(u ?? "").trim().replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]/g, c => DESUP[c]).replace(/\^/g, "")
    .replace(/\s*[·*]\s*/g, " ").replace(/\s+/g, " ")
    .replace(/\/\s*([A-Za-zµ]+)(\d?)/g, (_, b, n) => ` ${b}-${n || 1}`).trim().replace(/\s+/g, " ").replace(/(\D)1\b/g, "$1");
}

export function debounce(fn, ms = 200) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

export function normTexto(s) { return String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }

export const NOMBRE_BLOQUE = { A: "Campo gravitatorio", B: "Campo electromagnético", C: "Vibraciones y ondas", D: "Física cuántica, nuclear y de partículas", R: "Repaso previo" };
