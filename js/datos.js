// Carga de datos con caché en memoria. El banco se descarga solo cuando hace falta.
const cache = new Map();

export function json(url) {
  if (!cache.has(url)) {
    cache.set(url, fetch(url).then(r => {
      if (!r.ok) throw new Error(`No se pudo cargar ${url} (${r.status})`);
      return r.json();
    }).catch(e => { cache.delete(url); throw e; }));
  }
  return cache.get(url);
}
export function texto(url) {
  const k = "txt:" + url;
  if (!cache.has(k)) cache.set(k, fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.text(); }));
  return cache.get(k);
}

let banco = null;
/** Banco completo (tal cual) con un mapa por id. */
export async function cargarBanco() {
  if (!banco) {
    const b = await json("datos/banco_problemas.json");
    const porId = new Map(b.items.map(i => [i.id, i]));
    const examenes = new Map(b.examenes.map(e => [e.id, e]));
    banco = { ...b, porId, examenes };
  }
  return banco;
}
export const ruta = () => json("datos/ruta.json");
/** Campos derivados del banco (subtipo, prioridad, dificultad, grupos, puntos 26-27). */
export const indiceBanco = () => json("datos/indice_banco.json");
export const formulario = () => json("datos/formulario.json");
export const leccion = id => json(`datos/temas/${id}.json`);
export const indiceSoluciones = () => json("datos/soluciones/_indice.json").catch(() => ({ items: {} }));
export async function figuras() { const l = await json("datos/figuras.json"); return new Map(l.map(f => [f.id, f])); }
export async function deducciones() { const l = await json("datos/deducciones.json"); return new Map(l.map(d => [d.id, d])); }
export const enlacesRepaso = () => json("datos/enlaces_repaso.json").catch(() => ({}));
export const decimas = () => json("datos/decimas.json");
export const extras = () => json("datos/extras.json");
export const indicePorque = () => json("datos/porque/_indice.json");
export async function porque(tema) { return json(`datos/porque/${tema}.json`); }
export async function todasPorque() {
  const ind = await indicePorque();
  const listas = await Promise.all(ind.temas.map(t => porque(t)));
  return listas.flat();
}
/** Solución o propio por id. Se publican empaquetados (scripts/empaquetar.py): los propios (P-, Q-) por tema en
 *  datos/propios/_<tema>.json y los del banco por año en datos/soluciones/_<año>.json. */
export async function solucion(id) {
  if (/^[PQ]-/.test(id)) {
    const p = await json(`datos/propios/_${id.split("-")[1]}.json`);
    if (!p[id]) throw new Error(`No existe ${id}`);
    return p[id];
  }
  const ind = await indiceSoluciones();
  if (!ind.items[id]) return null;
  const p = await json(`datos/soluciones/_${id.slice(0, 4)}.json`);
  return p[id] ?? null;
}
