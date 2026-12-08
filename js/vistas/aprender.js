// APRENDER: ruta de menos a más y vista de lección (11 secciones fijas).
import { ruta, leccion as cargarLeccion, enlacesRepaso } from "../datos.js";
import { estado } from "../estado.js";
import { h, esc, NOMBRE_BLOQUE } from "../util.js";
import { enlinea, formula } from "../render/enlinea.js";
import { bloquesHTML, hidratar, tablaHTML } from "../render/bloques.js";
import { montarMinitest } from "../componentes/minitest.js";

export const SECCIONES = [
  ["idea", "Idea en una frase"], ["intuicion", "Intuición"], ["teoria", "Teoría esencial"], ["mnemotecnias", "Mnemotecnias"],
  ["similitudes", "Similitudes"], ["deducciones", "Deducciones obligatorias"], ["errores", "Errores y décimas"],
  ["problemas", "Problemas graduados"], ["cuestiones", "Cuestiones tipo a)"], ["porque", "¿Por qué?"], ["minitest", "Mini test"]];

export function estadoLeccion(id) {
  const l = estado.get(`lecciones.${id}`, {});
  const vistas = Object.keys(l.vistas || {}).length;
  const test = l.test?.mejor ?? null;
  const probs = Object.values(estado.get("problemas", {})).filter(p => p.leccion === id && (p.nivel || 0) >= 2 && p.mejor >= p.total / 2).length;
  const completa = vistas >= SECCIONES.length && test >= 80 && probs >= 1;
  return { vistas, test, probs, completa, empezada: vistas > 0 };
}

export async function vistaRuta(main) {
  const r = await ruta();
  main.innerHTML = `<h1>Aprender</h1><p class="contenido-texto">Ruta de menos a más, en el orden de los apuntes. El repaso previo es opcional, pero <strong>dinámica y trabajo y energía se examinan en el bloque A</strong>.</p>`;
  for (const tr of r.tramos) {
    const sec = h("section", { class: "tramo" });
    const cab = h("div", { class: "tramo-cab" }, h("h2", {}, tr.titulo), tr.opcional ? h("span", { class: "insignia" }, "opcional") : "");
    const temas = h("div", { class: "temas" });
    for (const t of tr.temas) {
      const card = h("div", { class: "tarjeta tema-tarjeta", "data-b": tr.bloque });
      card.append(h("h3", {}, `${t.id} · ${t.titulo}`));
      if (t.aviso) card.append(h("p", { class: "marcador" }, "⚠ ", t.aviso));
      const ul = h("ul", { class: "lecciones" });
      for (const l of t.lecciones) {
        const st = estadoLeccion(l.id);
        const icono = !l.disponible ? "·" : st.completa ? "✓" : st.empezada ? "◐" : "○";
        const etq = !l.disponible ? "próximamente" : st.completa ? "completada" : st.empezada ? "empezada" : "sin empezar";
        ul.append(h("li", { class: l.disponible ? "" : "pendiente" }, h("span", { class: "estado-icono", "aria-hidden": "true" }, icono),
          l.disponible ? h("a", { href: `#/aprender/${l.id}` }, l.titulo) : h("span", {}, l.titulo), h("span", { class: "sr-only" }, ` (${etq})`)));
      }
      card.append(ul); temas.append(card);
    }
    sec.append(cab, temas); main.append(sec);
  }
}

export async function vistaLeccion(main, id, query) {
  const [L, enlaces] = await Promise.all([cargarLeccion(id), enlacesRepaso()]);
  const repaso = enlaces[id] || [];
  const S = L.secciones;
  document.title = `${L.titulo} · Física PAU`;
  main.classList.add("ancho");
  const indice = h("nav", { class: "indice", "aria-label": "Índice de la lección" });
  const ol = h("ol");
  SECCIONES.forEach(([k, t], i) => ol.append(h("li", {}, h("a", { href: `#/aprender/${id}?s=${k}`, "data-s": k }, h("span", { class: "marca-visto", "aria-hidden": "true" }), `${i + 1}. ${t}`))));
  const det = h("details", { open: window.matchMedia("(min-width: 1000px)").matches }, h("summary", {}, "Índice"), ol);
  indice.append(det);
  const cuerpo = h("div", { class: "leccion-cuerpo contenido-texto", style: "max-width:none" });

  const sec = (k, n, html) => `<section class="seccion" id="s-${k}" data-s="${k}"><h2><span class="num">${n}</span>${esc(SECCIONES[n - 1][1])}</h2>${html}</section>`;
  const html = [];
  html.push(sec("idea", 1, `<aside class="caja caja-idea"><p class="idea-frase">${enlinea(S.idea.texto)}</p></aside>`));
  html.push(sec("intuicion", 2, `<aside class="caja caja-intuicion"><div class="caja-titulo">Analogía</div>${bloquesHTML(S.intuicion.analogia)}</aside>
    ${S.intuicion.figura ? `<div class="ph" data-tipo="figura" data-ref="${esc(S.intuicion.figura)}"></div>` : ""}
    <aside class="caja caja-aviso"><div class="caja-titulo">Dónde falla la analogía</div><p>${enlinea(S.intuicion.donde_falla)}</p></aside>`));
  html.push(sec("teoria", 3, bloquesHTML(S.teoria)));
  html.push(sec("mnemotecnias", 4, S.mnemotecnias.map(m => `<aside class="caja caja-mnemotecnia"><div class="caja-titulo">${enlinea(m.para)}</div><p>${enlinea(m.texto)}</p>${m.por_que_funciona ? `<p class="marcador">${enlinea(m.por_que_funciona)}</p>` : ""}</aside>`).join("")));
  html.push(sec("similitudes", 5, S.similitudes.map(s => `<h3>${enlinea(s.titulo)}</h3>${tablaHTML(s.cabecera, s.filas, null, s.cabecera.length - 1)}<p class="marcador"><strong>Dónde falla:</strong> ${enlinea(s.donde_falla)}</p>`).join("")));
  html.push(sec("deducciones", 6, S.deducciones.length
    ? `<p>Las Directrices obligan a <strong>deducir</strong> estas expresiones antes de usarlas. Escribirlas de memoria cuesta puntos.</p>` + S.deducciones.map(d => `<div class="ph" data-tipo="deduccion" data-ref="${esc(d)}"></div>`).join("")
    : `<p>Ninguna de las deducciones obligatorias del §4.2 es de esta lección. Aun así, en cada problema escribe primero la expresión de partida (por ejemplo, ${formula("W_{NC}=\\Delta E_m")}) y después sustituye: el planteamiento también puntúa. Todas las deducciones están en <a href="#/extras/deducciones">Extras › Deducciones</a>.</p>`));
  html.push(sec("errores", 7, `<ul class="decimas-lista caja caja-decimas">${S.errores.map(e => `<li><div><strong>${enlinea(e.error)}</strong><br>${enlinea(e.como_evitarlo)}</div><span class="chip-coste">${esc(e.coste)}</span></li>`).join("")}</ul>`));
  html.push(sec("problemas", 8, `<p>De menos a más: N1 aplicación directa · N2 dos pasos o un concepto con trampa · N3 varios pasos · N4 razonamiento general. Prueba el modo <strong>Intenta tú primero</strong>.</p>` +
    S.problemas.map(p => `${p.nota ? `<p class="marcador">${enlinea(p.nota)}</p>` : ""}<div class="ph" data-tipo="problema" data-ref="${esc(p.ref)}" data-nivel="${p.nivel}"></div>`).join("")));
  html.push(sec("cuestiones", 9, S.cuestiones.map(c => `<div class="ph" data-tipo="cuestion" data-ref="${esc(c.ref)}"></div>`).join("")));
  html.push(sec("porque", 10, S.porque.map(w => `<div class="ph" data-tipo="porque" data-ref="${esc(w)}"></div>`).join("")));
  html.push(sec("minitest", 11, `<div class="zona-minitest"></div>`));
  cuerpo.innerHTML = html.join("");

  const cab = h("div", { class: "leccion-cab" });
  const pinta = () => {
    const st = estadoLeccion(id);
    cab.innerHTML = `<p class="migas"><a href="#/aprender">Aprender</a> › Bloque ${esc(L.bloque)} · ${esc(NOMBRE_BLOQUE[L.bloque])} › Tema ${esc(L.tema)}</p>
      <h1>${enlinea(L.titulo)}</h1>
      <div class="insignias"><span class="insignia insignia-bloque" data-b="${L.bloque}">Bloque ${L.bloque}</span><span class="insignia">${L.duracion_min} min</span>
      <span class="insignia ${st.completa ? "insignia-ok" : ""}">${st.completa ? "✓ completada" : `${st.vistas}/${SECCIONES.length} secciones · test ${st.test ?? "—"} % · problema N2+ ${st.probs ? "✓" : "pendiente"}`}</span></div>
      ${repaso.length ? `<details class="plegable repaso-previo"><summary>¿Flojeas en algo? Repaso que usa esta lección (${repaso.length})</summary><ul>${repaso.map(r => `<li><a href="#/aprender/${esc(r.id)}">${esc(r.titulo)}</a>: ${esc(r.para)}</li>`).join("")}</ul></details>` : ""}
      <details class="plegable"><summary>Qué entra y qué no (Directrices 26-27)</summary>
        <p><strong>Se exige:</strong></p><ul>${L.alcance.se_exige.map(x => `<li>${enlinea(x)}</li>`).join("")}</ul>
        <p><strong>No se exige:</strong></p><ul>${L.alcance.no_se_exige.map(x => `<li>${enlinea(x)}</li>`).join("")}</ul>
        <p class="marcador">Fuente pedagógica: ${esc(L.fuente_fipato)}</p></details>`;
    const vistas = estado.get(`lecciones.${id}.vistas`, {});
    ol.querySelectorAll("a").forEach(a => { a.querySelector(".marca-visto").textContent = vistas[a.dataset.s] ? "✓" : ""; });
  };
  main.replaceChildren(cab, h("div", { class: "leccion-rejilla" }, indice, cuerpo));
  pinta();
  main.addEventListener("progreso", pinta);

  montarMinitest(cuerpo.querySelector(".zona-minitest"), S.minitest, id);
  cuerpo.querySelectorAll(".ph[data-tipo=problema]").forEach(el => el.dataset.nivelCtx = el.dataset.nivel);
  hidratar(cuerpo, {}).then(() => saltar(query));
  saltar(query);

  // Secciones vistas: cuando su cabecera ha pasado por la pantalla.
  const obs = new IntersectionObserver(ents => {
    let cambio = false;
    for (const e of ents) if (e.isIntersecting) {
      const k = e.target.closest("[data-s]").dataset.s;
      if (!estado.get(`lecciones.${id}.vistas.${k}`)) { estado.set(`lecciones.${id}.vistas.${k}`, true); cambio = true; }
    }
    if (cambio) pinta();
  }, { rootMargin: "0px 0px -40% 0px" });
  cuerpo.querySelectorAll(".seccion").forEach(s => obs.observe(s.lastElementChild || s));
  return () => obs.disconnect();
}

function saltar(q) {
  const objetivo = q.get("s") ? `s-${q.get("s")}` : q.get("p") ? `p-${q.get("p")}` : q.get("c") ? `c-${q.get("c")}` : null;
  if (!objetivo) return;
  const el = document.getElementById(objetivo);
  if (el) { el.scrollIntoView({ block: "start" }); }
}
