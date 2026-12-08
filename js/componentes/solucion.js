// Problema con solución en tres modos: de golpe, paso a paso e "intenta tú primero".
import { cargarBanco, solucion, indiceBanco } from "../datos.js";
import { estado, anotarFallo } from "../estado.js";
import { h, esc, num, leerNumero, normUnidad, anunciar, NOMBRE_BLOQUE } from "../util.js";
import { enlinea, formula } from "../render/enlinea.js";
import { bloquesHTML, hidratar, tablaHTML } from "../render/bloques.js";

export const pts = p => `${String(+p.toFixed(2)).replace(".", ",")} pt`;
const NIVEL = n => `<span class="insignia" title="Nivel ${n} de 4"><span class="nivel" aria-hidden="true">${"●".repeat(n)}${"○".repeat(4 - n)}</span> N${n}</span>`;
const MODOS = [["golpe", "De golpe"], ["paso", "Paso a paso"], ["intenta", "Intenta tú primero"]];

export function citaItem(it) {
  return `PAU ${it.anio} · ${it.convocatoria}${it.tipo_convocatoria && it.tipo_convocatoria !== "no identificada" ? ` (${it.tipo_convocatoria})` : ""} · ${it.ejercicio}, apartado ${it.apartado}`;
}
const PRIO = { "muy alta": "insignia-error", "alta": "insignia-aviso", "media": "", "baja": "" };
export function insigniasDerivadas(x, subtipos) {
  if (!x) return "";
  const p = x.puntos_2627;
  return `<span class="insignia ${PRIO[x.prioridad] || ""}" title="Prioridad según mapa_pau.md §8">prioridad ${esc(x.prioridad)}</span>
    <span class="insignia" title="${x.dificultad_fuente === "revisada" ? "Nivel revisado en la solución" : "Nivel estimado automáticamente"}">${x.dificultad_fuente === "revisada" ? "" : "≈"}N${x.dificultad}</span>
    <span class="insignia">${esc(subtipos?.[x.subtipo]?.nombre || x.subtipo)}</span>
    ${p.desglose ? `<span class="insignia" title="${p.desglose_fuente === "oficial" ? "Desglose oficial del enunciado" : "Reparto propio en múltiplos de 0,25"}">${Object.entries(p.desglose).map(([k, v]) => `${k}) ${String(v).replace(".", ",")}`).join(" · ")}${p.desglose_fuente === "oficial" ? "" : " (reparto)"}</span>` : ""}
    ${x.grupo ? `<span class="insignia insignia-aviso" title="En 2008-2016 los apartados numéricos a) y b) eran un mismo problema">problema ${esc(x.grupo.id)}: vale ${String(p.total).replace(".", ",")} de 1,5</span>` : ""}
    ${x.apto_examen ? "" : `<span class="insignia insignia-aviso" title="${esc(x.motivo_no_apto)}">fuera del modo examen</span>`}`;
}
export function insigniasItem(it, extra = "", x = null) {
  const enc = { "encaja": "insignia-ok", "encaja con adaptación": "insignia-aviso", "fuera de temario 2026-27": "insignia-error" }[it.encaje] || "";
  return `<div class="insignias"><span class="insignia insignia-bloque" data-b="${it.bloque}" title="${esc(NOMBRE_BLOQUE[it.bloque])}">Bloque ${it.bloque}</span>
    <span class="insignia">${it.tipo === "cuestión teórica" ? "a) cuestión" : "b) problema"}</span>
    <span class="insignia">Tema ${esc(it.temas.join(", "))}</span>
    <span class="insignia ${enc}">${esc(it.encaje)}</span>
    ${x?.grupo ? "" : `<span class="insignia">${String(it.puntuacion_2627).replace(".", ",")} pt en 26-27</span>`}
    ${it.puntuacion !== it.puntuacion_2627 ? `<span class="insignia insignia-aviso" title="En su año valía ${String(it.puntuacion).replace(".", ",")}">puntuación reescalada</span>` : ""}
    ${it.anio <= 2016 && !it.bloque_original ? `<span class="insignia" title="En 2008-2016 las preguntas no iban por bloques">bloque asignado por contenido</span>` : ""}${extra}</div>`;
}
/** Figuras del enunciado original. Si la imagen no está publicada, queda su descripción. */
export function figurasOriginales(lista) {
  return (lista || []).map(f => `<figure class="figura"><img src="figuras/${esc(f.archivo.replace(/^figuras\//, ""))}" alt="" loading="lazy" onerror="this.closest('figure').querySelector('.boton-ampliar').hidden=true;this.remove()"><figcaption><strong class="figura-titulo">Figura del enunciado:</strong> ${esc(f.descripcion)} <button type="button" class="btn btn-peq boton-ampliar">⤢ Ampliar figura</button></figcaption></figure>`).join("");
}
// Ponlo a true solo si copias los PDF originales en pdf/ (ver README). Sin ellos el enlace sale roto.
const PDF_PUBLICADOS = false;
export function enunciadoItem(it) {
  const pdf = PDF_PUBLICADOS && it.fuente?.pdf ? `<a href="pdf/${encodeURI(it.fuente.pdf)}#page=${it.fuente.pagina || 1}" target="_blank" rel="noopener">Ver examen original${it.fuente.pagina ? ` (pág. ${it.fuente.pagina})` : ""}</a>` : "";
  const figs = figurasOriginales(it.figura);
  return `<div class="enunciado">${it.contexto ? `<p class="contexto">${enlinea(it.contexto)}</p>` : ""}<p>${enlinea(it.enunciado)}</p>${figs}
    ${it.datos?.length ? `<p class="datos-cabecera">${enlinea(it.datos.join("; "))}</p>` : ""}
    ${it.calidad_texto ? `<p class="datos-cabecera">⚠ ${esc(it.calidad_texto)}</p>` : ""}
    <p class="datos-cabecera">${pdf}</p></div>`;
}

/** Monta un problema (del banco o propio) con su solución si existe. */
export async function montarProblema(el, ref, ctx = {}) {
  const propio = /^P-/.test(ref);
  const [sol, banco, ib] = await Promise.all([solucion(ref), propio ? null : cargarBanco(), propio ? null : indiceBanco().catch(() => null)]);
  const it = banco?.porId.get(ref);
  if (!propio && !it) throw new Error("no está en el banco");
  const deriv = ib ? insigniasDerivadas(ib.items[ref], ib.subtipos) : "";
  const nivel = sol?.nivel || ctx.nivel;
  const titulo = propio ? (sol.cita ? esc(sol.cita) : "Problema original") : esc(citaItem(it));
  const art = h("article", { class: "tarjeta problema", id: `p-${ref}` });
  art.innerHTML = `<div class="problema-cab"><h3 style="margin:0">${titulo}</h3>${nivel ? NIVEL(nivel) : ""}</div>
    ${propio ? `<div class="insignias">${sol.cita ? `<span class="insignia insignia-ok">modelo oficial 26-27 · criterios oficiales</span>` : `<span class="insignia">propio · estilo 26-27</span>`}</div>` : insigniasItem(it, deriv, ib?.items[ref])}
    ${propio ? `<div class="enunciado"><p>${enlinea(sol.enunciado)}</p></div>` : enunciadoItem(it)}
    ${!propio && ctx.enlaceBanco !== false ? `<p class="marcador"><a href="#/selectividad/${encodeURIComponent(ref)}">Abrir en Selectividad</a> · id <code>${esc(ref)}</code></p>` : ""}`;
  el.replaceChildren(art);
  if (!sol) { art.append(h("p", { class: "vacio" }, "Aún no tiene solución escrita. Llegará en la fase de soluciones del banco.")); return; }

  const modo0 = estado.get("ajustes.modoSol", "golpe");
  const zona = h("div", { class: "zona-solucion" });
  const botones = MODOS.map(([m, t]) => h("button", { type: "button", role: "tab", "aria-selected": String(m === modo0), onclick: () => pinta(m) }, t));
  art.append(h("div", { class: "modos" }, h("div", { class: "segmentado", role: "tablist", "aria-label": "Modo de solución" }, ...botones)), zona);
  if (sol.nota_puntos) art.append(h("p", { class: "marcador", html: `Puntos ${sol.puntos_fuente === "oficial" ? "oficiales" : "estimados"}: ${enlinea(sol.nota_puntos)}` }));

  function pinta(m) {
    estado.set("ajustes.modoSol", m);
    botones.forEach((b, i) => b.setAttribute("aria-selected", String(MODOS[i][0] === m)));
    zona.replaceChildren();
    ({ golpe: modoGolpe, paso: modoPaso, intenta: modoIntenta })[m](zona, sol, ref, it);
    hidratar(zona);
  }
  pinta(modo0);
}

// ---------------------------------------------------------------- piezas comunes
function datosHTML(sol) {
  return `<section class="sol-seccion"><h4>Datos</h4>${tablaHTML(["Magnitud", "Valor", "Unidad"], sol.datos.map(d => [`$${d.simbolo}$`, d.valor, d.unidad || ""]))}</section>`;
}
function esquemaHTML(sol) {
  if (!sol.esquema) return "";
  return `<section class="sol-seccion"><h4>Esquema</h4>${sol.esquema.nota ? `<p>${enlinea(sol.esquema.nota)}</p>` : ""}<div class="ph" data-tipo="figura" data-ref="${esc(sol.esquema.figura)}"></div></section>`;
}
function estrategiaHTML(sol) { return `<section class="sol-seccion"><h4>Leyes y estrategia</h4><p>${enlinea(sol.estrategia)}</p></section>`; }
export function pasoHTML(p, conCuerpo = true) {
  return `<div class="paso-num" aria-hidden="true">${p.n}</div><div class="paso-cuerpo">
    <div class="paso-titulo">${enlinea(p.titulo || p.tipo)} ${p.puntos ? `<span class="chip-puntos">${pts(p.puntos)}</span>` : ""}</div>
    ${p.criterio ? `<div class="paso-criterio">Criterio: ${enlinea(p.criterio)}</div>` : ""}
    ${conCuerpo ? `${p.texto ? `<p>${enlinea(p.texto)}</p>` : ""}${p.latex ? `<div class="formula">${formula(p.latex, true)}</div>` : ""}` : ""}</div>`;
}
function subCab(s) { return `<h4>${esc(s.ref)}) ${s.pregunta ? enlinea(s.pregunta) : ""} <span class="chip-puntos">${pts(s.puntos)}</span></h4>`; }
function cierreHTML(sol) {
  return `<section class="sol-seccion"><h4>Interpretación y orden de magnitud</h4><p>${enlinea(sol.interpretacion)}</p></section>
  <section class="sol-seccion"><h4>¿Qué cambia si…?</h4>${sol.que_cambia_si.map(q => `<details class="plegable"><summary>${enlinea(q.pregunta)}</summary><p>${enlinea(q.respuesta)}</p></details>`).join("")}</section>
  ${decimasHTML(sol.decimas)}`;
}
const TIPO_DEC = { unidades: "Unidades", vector: "Vector", escalar: "Escalar", redondeo: "Redondeo", prefijo: "Prefijo", factor10: "Factor 10", transcripcion: "Transcripción",
  signos_optica: "Signos en óptica", deduccion: "Deducción", concepto: "Concepto", ortografia: "Ortografía" };
export function decimasHTML(lista) {
  return `<aside class="caja caja-decimas"><div class="caja-titulo">Dónde se pierden décimas</div><ul class="decimas-lista">${lista.map(d =>
    `<li><div><span class="decimas-tipo">${esc(TIPO_DEC[d.tipo] || d.tipo)}.</span> ${enlinea(d.detalle)}</div><span class="chip-coste">${esc(d.coste)}</span></li>`).join("")}</ul></aside>`;
}
const total = sol => sol.subapartados.reduce((a, s) => a + s.puntos, 0);

// ---------------------------------------------------------------- de golpe
function modoGolpe(zona, sol) {
  zona.innerHTML = datosHTML(sol) + esquemaHTML(sol) + estrategiaHTML(sol) +
    sol.subapartados.map(s => `<section class="subapartado">${subCab(s)}${s.pasos.map(p => `<div class="paso">${pasoHTML(p)}</div>`).join("")}</section>`).join("") + cierreHTML(sol);
}

// ---------------------------------------------------------------- paso a paso
function modoPaso(zona, sol) {
  const piezas = [datosHTML(sol), esquemaHTML(sol), estrategiaHTML(sol)].filter(Boolean).map(html => ({ html, pts: 0 }));
  sol.subapartados.forEach(s => s.pasos.forEach((p, i) => piezas.push({ html: (i === 0 ? `<div class="subapartado">${subCab(s)}</div>` : "") + `<div class="paso">${pasoHTML(p)}</div>`, pts: p.puntos })));
  piezas.push({ html: cierreHTML(sol), pts: 0 });
  const T = total(sol);
  let k = 0, acum = 0;
  const lista = h("div");
  const marcador = h("p", { class: "marcador", "aria-live": "polite" });
  const sig = h("button", { type: "button", class: "btn btn-primario" });
  const todo = h("button", { type: "button", class: "btn" }, "Mostrar todo");
  function avanza() {
    const p = piezas[k++]; acum += p.pts;
    const d = h("div", { html: p.html }); lista.append(d); hidratar(d);
    marcador.textContent = `Paso ${k} de ${piezas.length} · llevas ${pts(acum)} de ${pts(T)}`;
    sig.textContent = k < piezas.length ? "Siguiente paso" : "Fin";
    sig.disabled = todo.disabled = k >= piezas.length;
    if (k > 1) d.querySelector("h4, .paso-titulo")?.setAttribute("tabindex", "-1"), d.querySelector("[tabindex='-1']")?.focus({ preventScroll: false });
  }
  sig.onclick = avanza; todo.onclick = () => { while (k < piezas.length) avanza(); };
  zona.append(lista, marcador, h("div", { class: "fila" }, sig, todo));
  avanza();
}

// ---------------------------------------------------------------- intenta tú primero
const SUP = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
/** Compara la respuesta del alumno con la correcta y nombra el fallo cuando puede. */
export function comprobar(valTxt, uniTxt, r) {
  const v = leerNumero(valTxt);
  if (isNaN(v)) return { estado: "vacio", msgs: ["Escribe un número: vale 2,56·10^-11, 2.56e-11 o −2,56·10⁻¹¹."] };
  const ref = r.valor, rel = Math.abs((v - ref) / ref), tol = r.tolerancia ?? 0.01;
  const msgs = []; let est;
  if (rel <= tol) { est = "ok"; msgs.push(`Correcto: ${r.redondeado}${r.unidad ? " " + r.unidad : ""}.`); }
  else if (rel <= 0.05) { est = "redondeo"; msgs.push(`Te desvías un ${num(rel * 100, 2, false)} %. Vale, pero guarda más cifras: por encima del 5 % costaría −0,1.`); }
  else {
    est = "mal";
    const k = Math.round(Math.log10(Math.abs(v / ref)));
    if (Math.sign(v) !== Math.sign(ref) && Math.abs(Math.abs(v / ref) - 1) <= 0.05) msgs.push("El valor es bueno, pero el signo no. ¿Hacia dónde apunta? ¿El campo trabaja a favor o en contra?");
    else if (k !== 0 && Math.abs(Math.abs(v / ref) / 10 ** k - 1) <= 0.05) {
      const f = "10" + String(k).split("").map(c => SUP[c]).join("");
      msgs.push(Math.abs(k) % 3 === 0 ? `Difiere en un factor ${f}: ¿km sin pasar a m o un prefijo mal puesto? (−0,1, o el resultado si queda absurdo)` : `Difiere en un factor ${f}: revisa las potencias de diez (−0,1).`);
    } else msgs.push("No coincide. " + (r.pista || "Revisa el planteamiento y las unidades de los datos."));
  }
  let unidadOk = true;
  if (r.unidad) {
    if (!String(uniTxt || "").trim()) { unidadOk = false; msgs.push("Falta la unidad: en el examen, −0,1."); }
    else {
      const validas = (r.unidades_validas?.length ? r.unidades_validas : [r.unidad]).map(normUnidad);
      unidadOk = validas.includes(normUnidad(uniTxt));
      if (!unidadOk) msgs.push(`Unidad no válida: se espera ${r.unidad}. En el examen, −0,1.`);
    }
  }
  return { estado: est, unidadOk, msgs };
}

function modoIntenta(zona, sol, ref, it) {
  const T = total(sol);
  const conseguido = new Map();          // n de paso → puntos
  const fallosUnidad = new Set();
  const marcador = h("p", { class: "marcador marcador-total", "aria-live": "polite" });
  const actualiza = () => {
    const suma = [...conseguido.values()].reduce((a, b) => a + b, 0);
    const pen = Math.min(0.25, 0.1 * fallosUnidad.size);
    marcador.textContent = `Tu nota: ${pts(Math.max(0, suma - pen))} de ${pts(T)}${pen ? ` (incluye −${String(pen.toFixed(2)).replace(".", ",")} por unidades)` : ""}`;
    return Math.max(0, suma - pen);
  };
  zona.innerHTML = `<p>Resuelve en papel. En cada paso con resultado numérico, escribe tu valor y su unidad. Los pasos de razonamiento se comparan con el criterio y te puntúas tú.</p>` + datosHTML(sol);
  for (const s of sol.subapartados) {
    const sec = h("section", { class: "subapartado", html: subCab(s) });
    for (const p of s.pasos) {
      const caja = h("div", { class: "paso paso-oculto", html: pasoHTML(p) });
      const cuerpo = caja.querySelector(".paso-cuerpo");
      const ctrl = h("div", { class: "paso-control", style: "grid-column: 2" });
      const ver = h("button", { type: "button", class: "btn btn-peq" }, "Ver paso");
      ver.onclick = () => { caja.classList.remove("paso-oculto"); ver.remove(); cab.remove(); hidratar(caja); };
      const cab = h("div", { class: "paso-titulo paso-titulo-control", html: `${enlinea(p.titulo || p.tipo)} ${p.puntos ? `<span class="chip-puntos">${pts(p.puntos)}</span>` : ""}` });
      if (p.criterio) cab.append(h("span", { class: "paso-criterio", html: `· ${enlinea(p.criterio)}` }));
      ctrl.append(cab);
      if (p.respuesta) {
        const r = p.respuesta;
        const etq = r.vector && r.componente ? `Componente ${r.componente}` : "Tu resultado";
        const idv = `v-${ref}-${p.n}`, idu = `u-${ref}-${p.n}`;
        const val = h("input", { id: idv, class: "entrada", inputmode: "text", autocomplete: "off", placeholder: "p. ej. 2,56·10^-11" });
        const uni = h("input", { id: idu, class: "entrada unidad", autocomplete: "off", placeholder: r.unidad ? "unidad" : "—", disabled: !r.unidad });
        const retro = h("div", { role: "status" });
        const comp = h("button", { type: "button", class: "btn btn-peq btn-primario" }, "Comprobar");
        comp.onclick = () => {
          const res = comprobar(val.value, uni.value, r);
          retro.className = "retro " + (res.estado === "ok" ? "retro-ok" : res.estado === "redondeo" ? "retro-redondeo" : "retro-mal");
          retro.innerHTML = res.msgs.map(esc).join("<br>");
          if (res.estado === "vacio") return;
          conseguido.set(p.n, res.estado === "mal" ? 0 : p.puntos);
          if (r.unidad && !res.unidadOk) fallosUnidad.add(p.n); else fallosUnidad.delete(p.n);
          actualiza();
        };
        ctrl.append(h("div", { class: "intento" },
          h("label", { class: "campo", for: idv }, etq, val), h("label", { class: "campo", for: idu }, "Unidad", uni), comp, ver), retro);
      } else {
        const chk = h("input", { type: "checkbox" });
        chk.onchange = () => { conseguido.set(p.n, chk.checked ? p.puntos : 0); actualiza(); };
        ctrl.append(h("div", { class: "intento" }, h("span", { class: "marcador" }, "Hazlo en papel y compara."), ver),
          p.puntos ? h("label", { class: "rubrica" }, chk, " Lo tenía bien") : "");
      }
      caja.append(ctrl);
      sec.append(caja);
    }
    zona.append(sec);
  }
  const fin = h("button", { type: "button", class: "btn btn-primario" }, "Terminar y guardar");
  fin.onclick = () => {
    const nota = actualiza();
    const prev = estado.get(`problemas.${ref}`, {});
    estado.set(`problemas.${ref}`, { ultima: nota, mejor: Math.max(nota, prev.mejor || 0), total: T, fecha: Date.now(), nivel: sol.nivel, leccion: sol.leccion });
    if (nota < T / 2) anotarFallo(ref, propioOCita(sol, it), `#/aprender/${sol.leccion}?p=${ref}`);
    zona.querySelectorAll(".paso-oculto").forEach(c => c.classList.remove("paso-oculto"));
    zona.querySelectorAll(".paso-titulo-control").forEach(c => c.remove());
    zona.querySelectorAll(".paso-control .btn:not(.btn-primario)").forEach(b => b.textContent === "Ver paso" && b.remove());
    if (!zona.querySelector(".cierre")) { const c = h("div", { class: "cierre", html: cierreHTML(sol) }); zona.append(c); }
    hidratar(zona);
    anunciar(`Guardado: ${pts(nota)} de ${pts(T)}`);
  };
  zona.append(marcador, h("div", { class: "fila" }, fin));
  actualiza();
}
function propioOCita(sol, it) { return it ? citaItem(it) : `Problema ${sol.id}`; }
