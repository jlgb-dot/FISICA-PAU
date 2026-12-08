// Pinta los bloques de contenido tipados (esquemas/comun.schema.json) y monta los componentes.
import { esc } from "../util.js";
import { enlinea, formula } from "./enlinea.js";

const TITULO_CAJA = { idea: "Idea", intuicion: "Intuición", mnemotecnia: "Mnemotecnia", aviso: "Atención", no_se_exige: "No se exige",
  para_saber_mas: "Para saber más", decimas: "Dónde se pierden décimas", ejemplo: "Ejemplo" };

export function bloquesHTML(bloques = []) { return bloques.map(bloqueHTML).join(""); }

export function bloqueHTML(b) {
  switch (b.t) {
    case "p": return `<p>${enlinea(b.texto)}</p>`;
    case "formula": {
      const simb = b.simbolos?.length ? `<ul class="formula-simbolos">${b.simbolos.map(s =>
        `<li>${formula(s.s)}: ${enlinea(s.que)}${s.unidad && s.unidad !== "—" ? ` (${esc(s.unidad)})` : ""}</li>`).join("")}</ul>` : "";
      const lect = b.lectura ? ` aria-description="${esc(b.lectura)}"` : "";
      return `<div class="formula"${lect}>${formula(b.latex, true)}</div>${simb}`;
    }
    case "lista": { const t = b.ordenada ? "ol" : "ul"; return `<${t}>${b.items.map(i => `<li>${enlinea(i)}</li>`).join("")}</${t}>`; }
    case "pasos": return `<ol>${b.items.map(i => `<li>${enlinea(i)}</li>`).join("")}</ol>`;
    case "tabla": return tablaHTML(b.cabecera, b.filas, b.titulo, b.resaltar_columna);
    case "caja": return `<aside class="caja caja-${esc(b.tipo)}"><div class="caja-titulo">${enlinea(b.titulo || TITULO_CAJA[b.tipo] || "")}</div>${bloquesHTML(b.bloques)}</aside>`;
    case "figura": case "deduccion": case "problema": case "cuestion": case "porque":
      return `<div class="ph" data-tipo="${b.t}" data-ref="${esc(b.ref)}"></div>`;
    default: return "";
  }
}

export function tablaHTML(cabecera, filas, titulo, resaltar) {
  const cap = titulo ? `<caption>${enlinea(titulo)}</caption>` : "";
  const th = cabecera.map(c => `<th scope="col">${enlinea(c)}</th>`).join("");
  const tr = filas.map(f => `<tr>${f.map((c, i) => i === 0 ? `<th scope="row">${enlinea(c)}</th>` : `<td${i === resaltar ? ' class="resaltada"' : ""}>${enlinea(c)}</td>`).join("")}</tr>`).join("");
  return `<div class="tabla-scroll"><table>${cap}<thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></div>`;
}

/** Sustituye los marcadores .ph por sus componentes (carga perezosa de cada módulo). */
export async function hidratar(raiz, contexto = {}) {
  const tareas = [...raiz.querySelectorAll(".ph:not([data-hecho])")].map(async el => {
    el.setAttribute("data-hecho", "");
    const ref = el.dataset.ref;
    try {
      switch (el.dataset.tipo) {
        case "figura": (await import("../componentes/figura.js")).montarFigura(el, ref); break;
        case "deduccion": (await import("../componentes/deduccion.js")).montarDeduccion(el, ref); break;
        case "problema": (await import("../componentes/solucion.js")).montarProblema(el, ref, contexto); break;
        case "cuestion": (await import("../componentes/cuestion.js")).montarCuestion(el, ref, contexto); break;
        case "porque": (await import("../componentes/porque.js")).montarPorquePorId(el, ref); break;
      }
    } catch (e) { el.innerHTML = `<p class="error-carga">No se pudo cargar ${esc(ref)}: ${esc(e.message)}</p>`; console.error(e); }
  });
  await Promise.all(tareas);
}
