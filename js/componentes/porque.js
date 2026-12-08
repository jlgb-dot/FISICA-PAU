// Pregunta "¿por qué?" con tres niveles de explicación.
import { todasPorque } from "../datos.js";
import { estado } from "../estado.js";
import { h, esc } from "../util.js";
import { enlinea } from "../render/enlinea.js";
import { bloquesHTML, hidratar } from "../render/bloques.js";

export const NIVELES = [["nino", "12 años"], ["bach", "Bachillerato"], ["rigor", "Rigor extra"]];

export function montarPorque(el, w, { abierta = true } = {}) {
  const art = h("article", { class: "tarjeta porque-tarjeta", id: w.id });
  art.append(h("h3", { html: enlinea(w.pregunta) }));
  const contenido = h("div", { class: "porque-contenido" });
  const botones = NIVELES.map(([k, t]) => h("button", { type: "button", "aria-pressed": "false", onclick: () => pon(k) }, t));
  art.append(h("div", { class: "segmentado porque-niveles", role: "group", "aria-label": "Nivel de la explicación" }, ...botones), contenido);
  function pon(k) {
    estado.set("ajustes.nivelPorque", k);
    botones.forEach((b, i) => b.setAttribute("aria-pressed", String(NIVELES[i][0] === k)));
    contenido.innerHTML = bloquesHTML(w.niveles[k]) + (w.figura && k !== "nino" ? `<div class="ph" data-tipo="figura" data-ref="${esc(w.figura)}"></div>` : "");
    hidratar(contenido);
  }
  pon(estado.get("ajustes.nivelPorque", "bach"));
  if (w.sale_en?.length) art.append(h("p", { class: "marcador", html: `Sale en: ${w.sale_en.map(id => `<a href="#/selectividad/${encodeURIComponent(id)}">${esc(id)}</a>`).join(" · ")}` }));
  el.replaceChildren(art);
  return art;
}

export async function montarPorquePorId(el, id) {
  const w = (await todasPorque()).find(x => x.id === id);
  if (!w) throw new Error(`¿por qué? ${id} desconocido`);
  montarPorque(el, w);
}
