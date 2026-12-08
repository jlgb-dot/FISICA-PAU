// Arranque y enrutado por hash: #/pestaña/id?param=valor
import { aplicarTema } from "./estado.js";
import { esc } from "./util.js";
import { activarAmpliacion } from "./componentes/ampliar.js";

const VISTAS = {
  aprender: async (m, id, q) => { const v = await import("./vistas/aprender.js"); return id ? v.vistaLeccion(m, id, q) : v.vistaRuta(m); },
  porque: async (m, id, q) => (await import("./vistas/porque.js")).vistaPorque(m, id, q),
  selectividad: async (m, id, q) => (await import("./vistas/selectividad.js")).vistaSelectividad(m, id, q),
  examen: async m => (await import("./vistas/examen.js")).vistaExamen(m),
  extras: async (m, id, q) => (await import("./vistas/extras.js")).vistaExtras(m, id, q),
  progreso: async m => (await import("./vistas/progreso.js")).vistaProgreso(m),
};
const TITULOS = { examen: "Modo examen", aprender: "Aprender", porque: "¿Por qué?", selectividad: "Selectividad", extras: "Extras", progreso: "Progreso" };

let limpiar = null, rutaAnterior = "";
async function enruta() {
  const hash = location.hash.replace(/^#\/?/, "") || "aprender";
  const [camino, qs] = hash.split("?");
  const [tab, ...resto] = camino.split("/");
  const id = resto.length ? decodeURIComponent(resto.join("/")) : null;
  const q = new URLSearchParams(qs || "");
  const clave = `${tab}/${id ?? ""}`;
  const main = document.getElementById("contenido");
  document.querySelectorAll(".nav a").forEach(a => a.dataset.tab === (tab === "examen" ? "selectividad" : tab) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  // Cambiar solo los parámetros (p. ej. filtros o ?s=) dentro de la misma vista no la recarga.
  if (clave === rutaAnterior) {
    const cand = [q.get("s") && `s-${q.get("s")}`, q.get("s") && `f-${q.get("s")}`, q.get("d") && `d-${q.get("d")}`, q.get("p") && `p-${q.get("p")}`, q.get("c") && `c-${q.get("c")}`].filter(Boolean);
    const el = cand.map(x => document.getElementById(x)).find(Boolean);
    if (el) { el.scrollIntoView({ block: "start" }); return; }
    if (tab !== "aprender") return;
  }
  rutaAnterior = clave;
  if (limpiar) { try { limpiar(); } catch (e) {} limpiar = null; }
  main.className = ""; main.innerHTML = `<p class="cargando">Cargando…</p>`;
  document.title = `${TITULOS[tab] || "Física PAU"} · Física PAU Andalucía 26-27`;
  const vista = VISTAS[tab];
  if (!vista) { main.innerHTML = `<h1>No encontrado</h1><p><a href="#/aprender">Ir a Aprender</a></p>`; return; }
  try {
    const r = await vista(main, id, q);
    if (typeof r === "function") limpiar = r;
    if (!q.get("s") && !q.get("p") && !q.get("c") && !q.get("d")) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
  } catch (e) {
    console.error(e);
    main.innerHTML = `<h1>Algo ha fallado</h1><p class="error-carga">${esc(e.message)}</p><p>Si abriste el archivo con doble clic, la web necesita servirse por http (GitHub Pages o <code>python3 scripts/servir.py</code>).</p>`;
  }
}

function esperarKatex() {
  return new Promise(res => { if (window.katex) return res(); const t = setInterval(() => { if (window.katex) { clearInterval(t); res(); } }, 20); setTimeout(() => { clearInterval(t); res(); }, 3000); });
}

aplicarTema();
activarAmpliacion();
window.matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", aplicarTema);
window.addEventListener("hashchange", enruta);
esperarKatex().then(enruta);

// Sin conexión: solo en https y fuera de marcos (no en vistas previas incrustadas).
let enMarco = true; try { enMarco = window.top !== window; } catch (e) {}
if ("serviceWorker" in navigator && location.protocol === "https:" && !enMarco) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
