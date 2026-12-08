// Cuestión tipo a): el alumno responde en papel, abre la respuesta modelo y se puntúa con la rúbrica.
import { cargarBanco, solucion, indiceBanco } from "../datos.js";
import { estado, anotarFallo } from "../estado.js";
import { h, esc, anunciar } from "../util.js";
import { enlinea } from "../render/enlinea.js";
import { bloquesHTML, hidratar } from "../render/bloques.js";
import { citaItem, insigniasItem, insigniasDerivadas, enunciadoItem, pts } from "./solucion.js";

const ORIENT = { validez_causalidad: "i) validez y causalidad", cotidiano: "ii) fenómeno cotidiano", vf: "iii) verdadero o falso razonado" };

export async function montarCuestion(el, ref) {
  const propio = /^Q-/.test(ref);
  const [sol, banco, ib] = await Promise.all([solucion(ref), propio ? null : cargarBanco(), propio ? null : indiceBanco().catch(() => null)]);
  const it = banco?.porId.get(ref);
  const deriv = ib ? insigniasDerivadas(ib.items[ref], ib.subtipos) : "";
  const art = h("article", { class: "tarjeta cuestion", id: `c-${ref}` });
  art.innerHTML = `<h3>${propio ? (sol?.cita ? esc(sol.cita) : "Cuestión original") : esc(citaItem(it))}</h3>
    ${propio ? (sol?.cita ? `<div class="insignias"><span class="insignia insignia-ok">modelo oficial 26-27 · criterios oficiales</span><span class="insignia">${esc(ORIENT[sol.orientacion])}</span></div>` : "") : insigniasItem(it, (sol ? `<span class="insignia">${esc(ORIENT[sol.orientacion])}</span>` : "") + deriv, ib?.items[ref])}
    ${propio ? `<div class="enunciado"><p>${enlinea(sol.enunciado)}</p></div>` : enunciadoItem(it)}
    ${propio ? "" : `<p class="marcador"><a href="#/selectividad/${encodeURIComponent(ref)}">Abrir en Selectividad</a> · id <code>${esc(ref)}</code></p>`}`;
  el.replaceChildren(art);
  if (!sol) { art.append(h("p", { class: "vacio" }, "Aún no tiene respuesta modelo.")); return; }

  const marcas = new Map();
  const T = sol.subapartados.reduce((a, s) => a + s.puntos, 0);
  const nota = h("p", { class: "marcador marcador-total", "aria-live": "polite" });
  const actualiza = () => { const n = [...marcas.values()].reduce((a, b) => a + b, 0); nota.textContent = `Tu nota: ${pts(n)} de ${pts(T)}`; return n; };
  art.append(h("p", {}, "Escribe tu respuesta en papel. Después abre la respuesta modelo y marca lo que habías hecho bien."));

  for (const s of sol.subapartados) {
    const sec = h("section", { class: "subapartado" });
    sec.innerHTML = `<h4>${esc(s.ref)}) <span class="chip-puntos">${pts(s.puntos)}</span></h4>${s.afirmacion ? `<p><em>«${enlinea(s.afirmacion)}»</em></p>` : ""}`;
    const cuerpo = h("div", { hidden: true });
    const ver = h("button", { type: "button", class: "btn btn-peq", "aria-expanded": "false" }, "Ver respuesta modelo");
    ver.onclick = () => { cuerpo.hidden = !cuerpo.hidden; ver.setAttribute("aria-expanded", String(!cuerpo.hidden)); ver.textContent = cuerpo.hidden ? "Ver respuesta modelo" : "Ocultar respuesta"; if (!cuerpo.hidden) hidratar(cuerpo); };
    const ver_ = s.veredicto ? `<p><span class="insignia ${s.veredicto === "verdadera" ? "insignia-ok" : s.veredicto === "falsa" ? "insignia-error" : "insignia-aviso"}">${esc(s.veredicto.toUpperCase())}</span></p>` : "";
    cuerpo.innerHTML = ver_ + bloquesHTML(s.respuesta_modelo) + (s.trampa ? `<aside class="caja caja-aviso"><div class="caja-titulo">La trampa</div><p>${enlinea(s.trampa)}</p></aside>` : "");
    const rub = h("fieldset", { class: "rubrica" }, h("legend", {}, "Rúbrica: marca lo que tenías"));
    s.rubrica.forEach((c, i) => {
      const chk = h("input", { type: "checkbox" });
      chk.onchange = () => { marcas.set(`${s.ref}-${i}`, chk.checked ? c.puntos : 0); actualiza(); };
      rub.append(h("label", {}, chk, h("span", { html: `${enlinea(c.criterio)} <span class="chip-puntos">${pts(c.puntos)}</span>` })));
    });
    cuerpo.append(rub);
    sec.append(ver, cuerpo);
    art.append(sec);
  }
  if (sol.errores?.length) art.append(h("details", { class: "plegable" }, h("summary", {}, "Errores típicos"), h("ul", { html: sol.errores.map(e => `<li>${enlinea(e)}</li>`).join("") })));
  const guardar = h("button", { type: "button", class: "btn btn-primario" }, "Guardar mi nota");
  guardar.onclick = () => {
    const n = actualiza();
    estado.set(`problemas.${ref}`, { ultima: n, mejor: Math.max(n, estado.get(`problemas.${ref}.mejor`, 0)), total: T, fecha: Date.now(), leccion: sol.leccion });
    if (n < T / 2) anotarFallo(ref, propio ? `Cuestión ${ref}` : citaItem(it), `#/aprender/${sol.leccion}?c=${ref}`);
    anunciar(`Guardado: ${pts(n)} de ${pts(T)}`);
  };
  art.append(nota, h("div", { class: "fila" }, guardar));
  if (sol.puntos_fuente === "oficial") art.append(h("p", { class: "marcador" }, "Rúbrica oficial: criterios específicos del modelo de examen 26-27."));
  if (sol.puntos_fuente === "estimado") art.append(h("p", { class: "marcador" }, "Reparto de la rúbrica estimado a partir de los criterios del modelo 26-27 (los puntos de cada subapartado son los del enunciado)."));
  actualiza();
}
