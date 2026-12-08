// Almacén del progreso: localStorage con try/catch y respaldo en memoria.
// Estructura: { ajustes, lecciones, problemas, fallos, checklist, version }

const CLAVE = "paufis:v1";
const INICIAL = () => ({ version: 1, ajustes: { tema: "auto", nivelPorque: "bach", ia: "off", fechaExamen: "" },
  lecciones: {}, problemas: {}, fallos: {}, checklist: {} });

let persistente = true;
let datos = cargar();

function cargar() {
  try {
    const s = localStorage.getItem(CLAVE);
    return s ? { ...INICIAL(), ...JSON.parse(s) } : INICIAL();
  } catch (e) { persistente = false; return INICIAL(); }
}
function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(datos)); }
  catch (e) { persistente = false; }
}
function ir(obj, ruta, crear) {
  const partes = ruta.split(".");
  let o = obj;
  for (const p of partes.slice(0, -1)) {
    if (o[p] == null) { if (!crear) return [undefined, null]; o[p] = {}; }
    o = o[p];
  }
  return [o, partes.at(-1)];
}

export const estado = {
  get(ruta, def) { const [o, k] = ir(datos, ruta, false); return o && o[k] !== undefined ? o[k] : def; },
  set(ruta, valor) { const [o, k] = ir(datos, ruta, true); o[k] = valor; guardar(); },
  persistente: () => persistente,
  exportar() { return JSON.stringify({ ...datos, exportado: new Date().toISOString() }, null, 1); },
  importar(texto) {
    const d = JSON.parse(texto);
    if (!d || typeof d !== "object" || !d.version) throw new Error("No parece un archivo de progreso de esta web.");
    datos = { ...INICIAL(), ...d }; guardar();
  },
  borrar() { datos = INICIAL(); guardar(); },
};

// ---- Repaso espaciado (Leitner, 5 cajas) ----
const INTERVALOS = [1, 3, 7, 14, 30];
const DIA = 86400000;
function factorSprint() {
  const f = estado.get("ajustes.fechaExamen", "");
  if (!f) return 1;
  const dias = (new Date(f) - Date.now()) / DIA;
  return dias > 0 && dias < 21 ? 0.5 : 1;
}
/** Apunta un fallo. ref = id de problema, cuestión o pregunta; ruta = enlace para repasarlo. */
export function anotarFallo(ref, texto, ruta) {
  const f = estado.get("fallos", {});
  f[ref] = { texto, ruta, caja: 1, proxima: Date.now() + DIA * INTERVALOS[0] * factorSprint(), anotado: f[ref]?.anotado || Date.now() };
  estado.set("fallos", f);
}
export function repasar(ref, acierto) {
  const f = estado.get("fallos", {});
  const x = f[ref]; if (!x) return;
  if (acierto && x.caja >= INTERVALOS.length) { delete f[ref]; }
  else {
    x.caja = acierto ? x.caja + 1 : 1;
    x.proxima = Date.now() + DIA * INTERVALOS[x.caja - 1] * factorSprint();
  }
  estado.set("fallos", f);
}
export function fallosPendientes() {
  const f = estado.get("fallos", {});
  return Object.entries(f).map(([ref, x]) => ({ ref, ...x })).sort((a, b) => a.proxima - b.proxima);
}

export function aplicarTema() {
  const t = estado.get("ajustes.tema", "auto");
  if (t === "claro" || t === "oscuro") document.documentElement.setAttribute("data-tema", t);
  else document.documentElement.removeAttribute("data-tema");
}
