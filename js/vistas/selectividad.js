// SELECTIVIDAD: navegador del banco (lee banco_problemas.json tal cual, cruzado con indice_banco.json) y ficha de cada apartado.
import { cargarBanco, indiceSoluciones, indiceBanco } from "../datos.js";
import { h, esc, normTexto, debounce, NOMBRE_BLOQUE } from "../util.js";
import { enlinea } from "../render/enlinea.js";
import { hidratar } from "../render/bloques.js";

const POR_PAGINA = 20;
const PRIORIDADES = ["muy alta", "alta", "media", "baja"];
const FORMATOS = [["validez", "i) validez y causalidad", "i) causalidad"], ["cotidiano", "ii) fenómeno cotidiano", "ii) fenómeno"], ["vf", "iii) verdadero/falso", "iii) verdadero"],
  ["antiguo", "definición o tema (antiguo)", "definición"], ["esquema", "esquema o gráfica", "esquema"], ["deduccion", "deducción literal", "deducción"], ["trazado", "trazado de rayos", "trazado"]];

export async function vistaSelectividad(main, id, query) {
  main.innerHTML = `<h1>Selectividad</h1><p class="cargando">Cargando el banco (1729 apartados)…</p>`;
  const [b, ind, ib] = await Promise.all([cargarBanco(), indiceSoluciones(), indiceBanco()]);
  if (id) return ficha(main, b, ib, id);

  const anios = [...new Set(b.items.map(i => i.anio))].sort((a, c) => c - a);
  const temas = [...new Set(b.items.flatMap(i => i.temas))].sort();
  const deducs = [...new Set(b.items.flatMap(i => i.deducciones_4_2 || []))].sort();
  const subtiposPorTema = {};
  for (const [k, v] of Object.entries(ib.subtipos)) (subtiposPorTema[k.slice(0, 3).replace("-", "")] ||= []).push([k, v.nombre]);
  const f = Object.fromEntries(query);
  const opt = (v, t, nombre) => h("option", { value: v, selected: (f[nombre] || "") === String(v) }, t);
  const sel = (nombre, etq, opciones) => h("label", { class: "campo" }, etq, h("select", { name: nombre, class: "entrada" }, ...opciones.map(([v, t]) => opt(v, t, nombre))));
  const selSubtipo = h("label", { class: "campo" }, "Subtipo", h("select", { name: "sub", class: "entrada" }, opt("", "Todos", "sub"),
    ...Object.entries(subtiposPorTema).map(([t, l]) => h("optgroup", { label: `Tema ${t}` }, ...l.map(([k, n]) => opt(k, n, "sub"))))));
  const basicos = h("div", { class: "filtros" },
    sel("desde", "Desde", [["", "2008"], ...anios.slice().reverse().map(a => [a, a])]),
    sel("hasta", "Hasta", [["", "2026"], ...anios.map(a => [a, a])]),
    sel("bloque", "Bloque", [["", "Todos"], ...["A", "B", "C", "D"].map(x => [x, `${x} · ${NOMBRE_BLOQUE[x]}`])]),
    sel("tema", "Tema", [["", "Todos"], ...temas.map(t => [t, t])]),
    sel("tipo", "Tipo", [["", "a) y b)"], ["a", "a) cuestión"], ["b", "b) problema"]]),
    sel("prio", "Prioridad", [["", "Todas"], ["ma", "Muy alta"], ["ma+a", "Muy alta y alta"], ...PRIORIDADES.slice(1).map(p => [p, p[0].toUpperCase() + p.slice(1)])]),
    sel("dif", "Dificultad", [["", "Todas"], ["1", "N1"], ["2", "N2"], ["3", "N3"], ["4", "N4"], ["3+", "N3 y N4"]]));
  const avanzados = h("div", { class: "filtros" },
    sel("conv", "Convocatoria", [["", "Todas"], ["ordinaria", "Ordinaria"], ["extraordinaria", "Extraordinaria"], ["reserva", "Reserva"], ["no identificada", "Sin identificar"]]),
    sel("encaje", "Encaje", [["", "Encaja (con o sin adaptación)"], ["encaja", "Solo encaja"], ["encaja con adaptación", "Con adaptación"], ["fuera", "Fuera de temario"]]),
    selSubtipo,
    sel("formato", "Formato del a)", [["", "Todos"], ...FORMATOS.map(([k, t]) => [k, t])]),
    sel("ded", "Deducción obligatoria", [["", "Indiferente"], ["si", "Pide alguna"], ...deducs.map(d => [d, d])]),
    sel("sol", "Solución", [["", "Con o sin"], ["si", "Con solución"]]),
    sel("fig", "Figura", [["", "Con o sin"], ["si", "Con figura"]]),
    sel("examen", "Modo examen", [["", "Indiferente"], ["si", "Solo aptos"]]),
    sel("orden", "Orden", [["", "Más recientes"], ["prio", "Prioridad"], ["dif", "Dificultad"], ["antiguos", "Más antiguos"]]));
  const hayAvanzado = ["conv", "encaje", "sub", "formato", "ded", "sol", "fig", "examen", "orden"].some(k => f[k]);
  const form = h("form", { class: "tarjeta", role: "search", "aria-label": "Filtros del banco" }, basicos,
    h("details", { class: "plegable", style: "margin-top:.75rem", open: hayAvanzado }, h("summary", {}, "Más filtros"), avanzados),
    h("label", { class: "campo" }, "Texto", h("input", { name: "q", class: "entrada", type: "search", value: f.q || "", placeholder: "satélite, espira, lente…" })),
    h("div", { class: "fila", style: "margin-top:.5rem" }, h("button", { type: "button", class: "btn btn-peq", onclick: () => { form.reset(); form.querySelectorAll("select").forEach(s => s.value = ""); form.q.value = ""; pagina = 1; filtra(); } }, "Quitar filtros")));
  const cuenta = h("p", { class: "marcador", "aria-live": "polite" });
  const notaSub = h("aside", { class: "caja caja-idea", hidden: true });
  const lista = h("ol", { class: "lista-items" });
  const pag = h("nav", { class: "paginacion", "aria-label": "Páginas" });
  main.replaceChildren(h("h1", {}, "Selectividad"),
    h("p", { class: "contenido-texto" }, "Todos los apartados de la PAU de Andalucía de 2008 a 2026, con su encaje en el temario 26-27, prioridad (según el mapa de frecuencias) y dificultad. Los que tienen solución se pueden resolver de golpe, paso a paso o intentándolo tú primero."),
    h("p", { class: "marcador" }, "La dificultad marcada con ≈ es una estimación automática; pasa a revisada cuando se escribe la solución."),
    h("p", {}, h("a", { class: "btn btn-primario", href: "#/examen" }, "Modo examen 26-27 →")),
    form, cuenta, notaSub, lista, pag);

  const ORD_P = Object.fromEntries(PRIORIDADES.map((p, i) => [p, i]));
  let pagina = +(f.pag || 1);
  function filtra() {
    const fd = Object.fromEntries(new FormData(form));
    const palabras = normTexto(fd.q || "").split(/\s+/).filter(Boolean);
    const out = b.items.filter(i => {
      const x = ib.items[i.id];
      const fm = normTexto(i.formato.join(" "));
      return (!fd.desde || i.anio >= +fd.desde) && (!fd.hasta || i.anio <= +fd.hasta) && (!fd.bloque || i.bloque === fd.bloque) &&
        (!fd.tema || i.temas.includes(fd.tema)) && (!fd.tipo || (fd.tipo === "a") === (i.tipo === "cuestión teórica")) &&
        (!fd.conv || i.tipo_convocatoria === fd.conv) &&
        (fd.encaje === "fuera" ? i.encaje.startsWith("fuera") : fd.encaje ? i.encaje === fd.encaje : !i.encaje.startsWith("fuera")) &&
        (!fd.prio || (fd.prio === "ma" ? x.prioridad === "muy alta" : fd.prio === "ma+a" ? ["muy alta", "alta"].includes(x.prioridad) : x.prioridad === fd.prio)) &&
        (!fd.dif || (fd.dif === "3+" ? x.dificultad >= 3 : x.dificultad === +fd.dif)) &&
        (!fd.sub || x.subtipo === fd.sub) &&
        (!fd.formato || (i.tipo === "cuestión teórica" && (fd.formato === "antiguo" ? i.encaje === "encaja con adaptación" : fm.includes(normTexto(FORMATOS.find(z => z[0] === fd.formato)[2]))))) &&
        (!fd.ded || (fd.ded === "si" ? (i.deducciones_4_2 || []).length > 0 : (i.deducciones_4_2 || []).includes(fd.ded))) &&
        (!fd.sol || ind.items[i.id]) && (!fd.fig || (i.figura || []).length) && (!fd.examen || x.apto_examen) &&
        (!palabras.length || palabras.every(p => normTexto(`${i.contexto || ""} ${i.enunciado}`).includes(p)));
    });
    if (fd.orden === "prio") out.sort((a, c) => ORD_P[ib.items[a.id].prioridad] - ORD_P[ib.items[c.id].prioridad] || c.anio - a.anio);
    else if (fd.orden === "dif") out.sort((a, c) => ib.items[a.id].dificultad - ib.items[c.id].dificultad || c.anio - a.anio);
    else if (fd.orden === "antiguos") out.sort((a, c) => a.anio - c.anio);
    const qs = new URLSearchParams(Object.entries(fd).filter(([, v]) => v));
    if (pagina > 1) qs.set("pag", pagina);
    try { history.replaceState(null, "", `#/selectividad${qs.toString() ? "?" + qs : ""}`); } catch (e) {}
    const total = Math.max(1, Math.ceil(out.length / POR_PAGINA));
    pagina = Math.min(pagina, total);
    cuenta.textContent = `${out.length} apartados · página ${pagina} de ${total}`;
    notaSub.hidden = !(fd.sub && ib.subtipos[fd.sub]?.nota);
    if (!notaSub.hidden) notaSub.innerHTML = `<div class="caja-titulo">Para el alumno</div><p>${enlinea(ib.subtipos[fd.sub].nota)}</p>`;
    lista.replaceChildren(...out.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA).map(i => {
      const x = ib.items[i.id];
      return h("li", { class: "tarjeta" }, h("a", { class: "item-resumen", href: `#/selectividad/${encodeURIComponent(i.id)}` },
        h("div", { class: "insignias", html: `<span class="insignia insignia-bloque" data-b="${i.bloque}">${i.bloque}</span><span class="insignia">${i.tipo === "cuestión teórica" ? "a)" : "b)"}</span><span class="insignia">${esc(ib.subtipos[x.subtipo]?.nombre || i.tema_principal)}</span><span class="insignia ${x.prioridad === "muy alta" ? "insignia-error" : x.prioridad === "alta" ? "insignia-aviso" : ""}">${esc(x.prioridad)}</span><span class="insignia">${x.dificultad_fuente === "revisada" ? "" : "≈"}N${x.dificultad}</span>${ind.items[i.id] ? '<span class="insignia insignia-ok">con solución</span>' : ""}${i.encaje !== "encaja" ? `<span class="insignia insignia-aviso">${esc(i.encaje)}</span>` : ""}` }),
        h("h3", {}, `${i.anio} · ${i.convocatoria}${i.tipo_convocatoria !== "no identificada" ? ` (${i.tipo_convocatoria})` : ""} · ${i.ejercicio} ${i.apartado}`),
        h("p", { html: enlinea(i.enunciado) })));
    }));
    const ir = (n, t) => h("button", { type: "button", class: "btn btn-peq", disabled: n < 1 || n > total, onclick: () => { pagina = n; filtra(); main.scrollIntoView(); } }, t);
    pag.replaceChildren(ir(pagina - 1, "← Anterior"), h("span", { class: "marcador" }, `${pagina} / ${total}`), ir(pagina + 1, "Siguiente →"));
  }
  form.addEventListener("change", () => { pagina = 1; filtra(); });
  form.addEventListener("input", debounce(e => { if (e.target.name === "q") { pagina = 1; filtra(); } }, 250));
  form.addEventListener("submit", e => e.preventDefault());
  filtra();
}

async function ficha(main, b, ib, id) {
  const it = b.porId.get(id);
  if (!it) { main.innerHTML = `<h1>Selectividad</h1><p class="error-carga">No existe el apartado ${esc(id)}.</p><p><a href="#/selectividad">Volver al banco</a></p>`; return; }
  document.title = `${id} · Física PAU`;
  const ex = b.examenes.get(it.examen_id);
  const x = ib.items[id];
  const hermanos = b.items.filter(y => y.examen_id === it.examen_id && y.ejercicio === it.ejercicio && y.id !== id);
  const ne = Array.isArray(it.nota_encaje) ? it.nota_encaje.join(" ") : it.nota_encaje;
  main.innerHTML = `<p class="migas marcador"><a href="#/selectividad">← Volver al banco</a></p>
    <h1>${esc(id)}</h1>
    ${ex ? `<p class="marcador">${esc(ex.modalidad || "")}${ex.nota ? ` · ${esc(ex.nota)}` : ""}</p>` : ""}
    ${ne ? `<aside class="caja caja-aviso"><div class="caja-titulo">Encaje en 26-27: ${esc(it.encaje)}</div><p>${enlinea(ne)}</p></aside>` : ""}
    ${ib.subtipos[x?.subtipo]?.nota ? `<aside class="caja caja-idea"><div class="caja-titulo">Para el alumno: ${esc(ib.subtipos[x.subtipo].nombre)}</div><p>${enlinea(ib.subtipos[x.subtipo].nota)}</p></aside>` : ""}
    ${x?.grupo ? `<aside class="caja"><div class="caja-titulo">Problema de 2008-2016</div><p>Este apartado y ${x.grupo.miembros.filter(m => m !== id).map(m => `<a href="#/selectividad/${encodeURIComponent(m)}">${esc(m)}</a>`).join(", ")} forman un único problema. En el formato 26-27 valen juntos un apartado b) de 1,5 puntos (${String(x.puntos_2627.total).replace(".", ",")} cada uno).</p></aside>` : ""}
    <div class="ph" data-tipo="${it.tipo === "cuestión teórica" ? "cuestion" : "problema"}" data-ref="${esc(id)}"></div>
    ${hermanos.length && !x?.grupo ? `<p class="marcador">Mismo ejercicio: ${hermanos.map(y => `<a href="#/selectividad/${encodeURIComponent(y.id)}">${esc(y.apartado)}</a>`).join(" · ")}</p>` : ""}`;
  await hidratar(main);
  main.querySelectorAll(".problema .marcador a[href^='#/selectividad/'], .cuestion .marcador a[href^='#/selectividad/']").forEach(a => a.closest("p")?.remove());
}
