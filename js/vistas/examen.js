// MODO EXAMEN 26-27: genera (o carga) un examen, cronometra, deja elegir a) y b) en los optativos
// y autocorrige con la rúbrica de la solución (o por subapartados) más las penalizaciones del §4.2.
import { cargarBanco, indiceBanco, indiceSoluciones, solucion } from "../datos.js";
import { estado, anotarFallo } from "../estado.js";
import { h, esc, anunciar, NOMBRE_BLOQUE } from "../util.js";
import { enlinea } from "../render/enlinea.js";
import { citaItem, pts, figurasOriginales } from "../componentes/solucion.js";

const BLOQUES = ["A", "B", "C", "D"];
const PESO = { "muy alta": 4, "alta": 3, "media": 2, "baja": 1 };
const PEN_B = [["vector", "Falta la flecha en un vector (más de una vez)"], ["escalar", "Flecha en un escalar (más de una vez)"], ["redondeo", "Redondeo intermedio que cambia más de un 5 %"],
  ["prefijo", "Prefijo mal usado"], ["factor10", "Resultado que difiere en un factor 10"], ["transcripcion", "Dato mal copiado del enunciado"]];
const f2 = x => String(+x.toFixed(2)).replace(".", ",");
let reloj = null;

export async function vistaExamen(main) {
  main.innerHTML = `<h1>Modo examen</h1><p class="cargando">Preparando…</p>`;
  const [b, ib, isol] = await Promise.all([cargarBanco(), indiceBanco(), indiceSoluciones()]);
  const ctx = { b, ib, isol, main };
  const act = estado.get("examen", null);
  if (!act) return pantallaConfig(ctx);
  if (act.fase === "examen") return pantallaExamen(ctx, act);
  return pantallaCorreccion(ctx, act);
}

// ---------------------------------------------------------------- configuración
function pantallaConfig(ctx) {
  const { b, main } = ctx;
  const reales = [...b.examenes.values()].filter(e => e.formato === "2026" || e.formato === "2025").sort((x, y) => y.anio - x.anio || x.id.localeCompare(y.id));
  const sel = (nombre, etq, ops, def = "") => h("label", { class: "campo" }, etq, h("select", { name: nombre, class: "entrada" }, ...ops.map(([v, t]) => h("option", { value: v, selected: v === def }, t))));
  const form = h("form", { class: "tarjeta" },
    h("div", { class: "filtros" },
      sel("tipo", "Examen", [["gen", "Generado con la estructura 26-27"], ...reales.map(e => [e.id, `Real: ${e.anio} · ${e.convocatoria}${e.tipo_convocatoria !== "no identificada" ? ` (${e.tipo_convocatoria})` : ""}`])]),
      sel("oblig", "Bloque obligatorio", [["", "Al azar"], ...BLOQUES.map(x => [x, `${x} · ${NOMBRE_BLOQUE[x]}`])]),
      sel("anios", "Ejercicios de", [["2019", "2019-2026"], ["2024", "2024-2026"], ["2008", "2008-2026"]], "2019"),
      sel("min", "Tiempo", [["90", "90 min"], ["60", "60 min"], ["120", "120 min"], ["0", "Sin límite"]], "90")),
    h("div", { class: "fila", style: "margin-top:.75rem" },
      h("label", { class: "rubrica" }, h("input", { type: "checkbox", name: "prio", checked: true }), " Dar más peso a lo que más cae (prioridad)"),
      h("label", { class: "rubrica" }, h("input", { type: "checkbox", name: "antiguos" }), " Incluir cuestiones de formato antiguo (definiciones, temas)"),
      h("label", { class: "rubrica" }, h("input", { type: "checkbox", name: "resueltos", checked: true }), " Solo ejercicios con solución escrita (para corregirte con sus criterios)")),
    h("div", { class: "fila", style: "margin-top:.75rem" }, h("button", { type: "submit", class: "btn btn-primario" }, "Empezar el examen")));
  form.tipo.onchange = () => { const real = form.tipo.value !== "gen"; [form.oblig, form.anios].forEach(x => x.disabled = real); form.prio.disabled = form.antiguos.disabled = form.resueltos.disabled = real; };
  form.onsubmit = e => {
    e.preventDefault();
    const fd = new FormData(form);
    const cfg = { tipo: fd.get("tipo"), oblig: fd.get("oblig") || "", desde: +(fd.get("anios") || 2019), min: +fd.get("min"), prio: !!fd.get("prio"), antiguos: !!fd.get("antiguos"), resueltos: !!fd.get("resueltos") };
    const ejercicios = cfg.tipo === "gen" ? generar(ctx, cfg) : cargarReal(ctx, cfg.tipo);
    estado.set("examen", { fase: "examen", cfg, ejercicios, elecciones: {}, inicio: Date.now(), pausado: 0, pausaDesde: null, correccion: {} });
    vistaExamen(main);
  };
  main.replaceChildren(h("h1", {}, "Modo examen"),
    h("div", { class: "contenido-texto", html: `<p>Como el examen real: <strong>4 ejercicios</strong>, uno por bloque. Uno es <strong>obligatorio</strong> (un a y un b); en los otros tres hay a1/a2 y b1/b2 y respondes <strong>uno de cada</strong>. a) vale 1 punto y b) 1,5. Escribe en papel; la web cronometra y después te ayuda a corregirte con los criterios y las penalizaciones oficiales.</p>
      <p class="marcador">Los ejercicios de 2008-2018 se reescalan al formato actual. Los problemas de 2008-2016 cuyos apartados a y b eran un mismo problema cuentan juntos como un b) de 1,5.</p>` }),
    form, historial());
}

function historial() {
  const H = estado.get("examenes", []);
  const sec = h("section", { class: "tarjeta" }, h("h2", { style: "margin-top:0" }, "Tus simulacros"));
  if (!H.length) { sec.append(h("p", { class: "vacio" }, "Aún no has hecho ninguno.")); return sec; }
  sec.append(h("ul", {}, ...H.slice().reverse().map(x => h("li", {}, `${new Date(x.fecha).toLocaleDateString("es-ES")} · ${x.titulo} · `, h("strong", {}, `${f2(x.nota)} / 10`),
    ` · ${Math.round(x.minutos)} min · ${BLOQUES.map(k => `${k} ${f2(x.porBloque[k] ?? 0)}`).join(" · ")}`))));
  const media = H.reduce((a, x) => a + x.nota, 0) / H.length;
  sec.append(h("p", { class: "marcador" }, `Media: ${f2(media)} sobre 10 en ${H.length} simulacro${H.length > 1 ? "s" : ""}.`));
  const pen = {}; H.forEach(x => Object.entries(x.penalizaciones || {}).forEach(([k, v]) => pen[k] = (pen[k] || 0) + v));
  const top = Object.entries(pen).sort((a, c) => c[1] - a[1]).filter(x => x[1] > 0);
  if (top.length) sec.append(h("p", { class: "marcador" }, `Dónde pierdes más décimas: ${top.slice(0, 3).map(([k, v]) => `${k} (${f2(v)})`).join(", ")}.`));
  return sec;
}

// ---------------------------------------------------------------- generación
function aleatorio(lista, pesos) {
  const tot = pesos.reduce((a, x) => a + x, 0);
  let r = Math.random() * tot;
  for (let i = 0; i < lista.length; i++) { r -= pesos[i]; if (r <= 0) return i; }
  return lista.length - 1;
}
function unidades(ctx, cfg, bloque, tipo) {
  const { b, ib, isol } = ctx;
  const vistos = new Set(), out = [];
  for (const it of b.items) {
    const x = ib.items[it.id];
    if (it.bloque !== bloque || it.anio < cfg.desde || it.encaje.startsWith("fuera")) continue;
    if ((tipo === "a") !== (it.tipo === "cuestión teórica")) continue;
    if (!x.apto_examen && !(cfg.antiguos && (x.motivo_no_apto || "").startsWith("formato antiguo"))) continue;
    if (x.grupo) {
      if (!x.grupo.completo || vistos.has(x.grupo.id)) continue;
      vistos.add(x.grupo.id); out.push({ ids: x.grupo.miembros, subtipo: x.subtipo, prioridad: x.prioridad });
    } else out.push({ ids: [it.id], subtipo: x.subtipo, prioridad: x.prioridad });
  }
  // Si con «solo resueltos» no quedaran al menos dos opciones, se usa todo el banco para ese hueco.
  const resueltos = cfg.resueltos ? out.filter(u => u.ids.every(id => isol.items[id])) : out;
  return resueltos.length >= 2 ? resueltos : out;
}
function elegir(pool, n, prio) {
  const res = [], usados = new Set();
  let resto = pool.slice();
  for (let k = 0; k < n && resto.length; k++) {
    const candidatos = resto.filter(u => !usados.has(u.subtipo)).length ? resto.filter(u => !usados.has(u.subtipo)) : resto;
    const i = aleatorio(candidatos, candidatos.map(u => prio ? PESO[u.prioridad] || 1 : 1));
    const u = candidatos[i]; res.push(u); usados.add(u.subtipo); resto = resto.filter(x => x !== u);
  }
  return res.map(u => ({ ids: u.ids }));
}
function generar(ctx, cfg) {
  const oblig = cfg.oblig || BLOQUES[Math.floor(Math.random() * 4)];
  return BLOQUES.map(bl => {
    const o = bl === oblig;
    return { bloque: bl, obligatorio: o, a: elegir(unidades(ctx, cfg, bl, "a"), o ? 1 : 2, cfg.prio), b: elegir(unidades(ctx, cfg, bl, "b"), o ? 1 : 2, cfg.prio) };
  });
}
function cargarReal(ctx, examenId) {
  const items = ctx.b.items.filter(i => i.examen_id === examenId);
  return BLOQUES.map(bl => {
    const del = items.filter(i => i.bloque === bl || i.ejercicio === `Bloque ${bl}`);
    const a = del.filter(i => i.apartado.startsWith("a")).map(i => ({ ids: [i.id] }));
    const bb = del.filter(i => i.apartado.startsWith("b")).map(i => ({ ids: [i.id] }));
    return { bloque: bl, obligatorio: del.some(i => i.eleccion === "ejercicio obligatorio"), a, b: bb };
  });
}

// ---------------------------------------------------------------- durante el examen
function transcurrido(act) {
  const ahora = act.pausaDesde || Date.now();
  return (ahora - act.inicio - act.pausado) / 1000;
}
function enunciadoUnidad(ctx, u, numerar) {
  const its = u.ids.map(id => ctx.b.porId.get(id));
  const ctxTxt = its[0].contexto ? `<p class="contexto">${enlinea(its[0].contexto)}</p>` : "";
  const partes = its.map((it, k) => `<p>${its.length > 1 ? `<strong>Parte ${it.apartado}) (0,75 pt).</strong> ` : ""}${enlinea(it.enunciado)}</p>`).join("");
  const datos = [...new Set(its.flatMap(it => it.datos || []))];
  const figs = figurasOriginales([...new Map(its.flatMap(it => it.figura || []).map(x => [x.archivo, x])).values()]);
  return `<div class="enunciado">${ctxTxt}${partes}${figs}${datos.length ? `<p class="datos-cabecera">${enlinea(datos.join("; "))}</p>` : ""}
    <p class="datos-cabecera">${esc(citaItem(its[0]))}${its[0].puntuacion !== its[0].puntuacion_2627 || its.length > 1 ? " · puntuación adaptada a 26-27" : ""}</p></div>`;
}

function pantallaExamen(ctx, act) {
  const { main } = ctx;
  const guardar = () => estado.set("examen", act);
  const limite = act.cfg.min * 60;
  const relojEl = h("span", { class: "reloj", role: "timer", "aria-live": "off" });
  const pausa = h("button", { type: "button", class: "btn btn-peq" });
  const avisos = new Set();
  const pinta = () => {
    const t = transcurrido(act);
    const resto = limite ? limite - t : t;
    const m = Math.floor(Math.abs(resto) / 60), s = Math.floor(Math.abs(resto) % 60);
    relojEl.textContent = `${limite && resto < 0 ? "−" : ""}${m}:${String(s).padStart(2, "0")}${limite ? (resto < 0 ? " fuera de tiempo" : " restantes") : " transcurridos"}`;
    relojEl.classList.toggle("reloj-aviso", !!limite && resto < 15 * 60);
    for (const [umbral, txt] of [[15 * 60, "Quedan 15 minutos."], [5 * 60, "Quedan 5 minutos."], [0, "Se ha acabado el tiempo. Termina la frase y pasa a corregir."]])
      if (limite && resto <= umbral && !avisos.has(umbral) && !act.pausaDesde) { avisos.add(umbral); anunciar(txt); }
    pausa.textContent = act.pausaDesde ? "Reanudar" : "Pausar";
  };
  pausa.onclick = () => {
    if (act.pausaDesde) { act.pausado += Date.now() - act.pausaDesde; act.pausaDesde = null; act.pausas = (act.pausas || 0) + 1; }
    else act.pausaDesde = Date.now();
    guardar(); pinta();
  };
  clearInterval(reloj); reloj = setInterval(() => { if (!document.body.contains(relojEl)) return clearInterval(reloj); pinta(); }, 1000);

  const sinOblig = !act.ejercicios.some(e => e.obligatorio);   // exámenes reales de 2025
  const cab = h("div", { class: "barra-examen" }, h("strong", {}, "Examen en curso"), relojEl, pausa);
  const cuerpo = h("div");
  act.ejercicios.forEach((ej, n) => {
    const card = h("section", { class: "tarjeta ejercicio", "data-b": ej.bloque });
    card.append(h("div", { class: "problema-cab" }, h("h2", { style: "margin:0" }, `${n + 1}. ${ej.bloque}) ${NOMBRE_BLOQUE[ej.bloque].toUpperCase()}`),
      h("span", { class: `insignia ${ej.obligatorio ? "insignia-error" : sinOblig ? "insignia-aviso" : ""}` }, ej.obligatorio ? "Obligatorio" : sinOblig ? "Formato 2025" : "Optativo")));
    for (const tipo of ["a", "b"]) {
      const us = ej[tipo];
      if (!us.length) continue;
      card.append(h("h3", {}, us.length > 1 ? `Responda ${tipo}1 o ${tipo}2` : `Apartado ${tipo}) · ${tipo === "a" ? "1 punto" : "1,5 puntos"}`));
      const clave = `${n}-${tipo}`;
      us.forEach((u, k) => {
        const etq = us.length > 1 ? `${tipo}${k + 1}` : tipo;
        const bloque = h("div", { class: "opcion-examen" });
        if (us.length > 1) {
          const r = h("input", { type: "radio", name: clave, value: k, checked: act.elecciones[clave] === k });
          r.onchange = () => { act.elecciones[clave] = k; guardar(); };
          bloque.append(h("label", { class: "rubrica" }, r, h("strong", {}, ` ${etq}) `), "Voy a responder este"));
        } else bloque.append(h("p", {}, h("strong", {}, `${etq})`)));
        bloque.insertAdjacentHTML("beforeend", enunciadoUnidad(ctx, u));
        card.append(bloque);
      });
    }
    cuerpo.append(card);
  });
  const fin = h("button", { type: "button", class: "btn btn-primario" }, "Terminar y corregir");
  const aviso = h("p", { class: "marcador", role: "status" });
  fin.onclick = () => {
    const faltan = act.ejercicios.flatMap((ej, n) => ["a", "b"].filter(t => ej[t].length > 1 && act.elecciones[`${n}-${t}`] == null).map(t => `${n + 1}${t}`));
    if (faltan.length && !fin.dataset.confirmar) {
      fin.dataset.confirmar = "1"; fin.textContent = "Corregir igualmente";
      aviso.textContent = `No has marcado qué opción respondes en ${faltan.join(", ")}. Si sigues, se corrige la primera (en el examen real, si respondes las dos, solo cuenta la primera).`;
      return;
    }
    act.ejercicios.forEach((ej, n) => ["a", "b"].forEach(t => { if (act.elecciones[`${n}-${t}`] == null) act.elecciones[`${n}-${t}`] = 0; }));
    if (act.pausaDesde) { act.pausado += Date.now() - act.pausaDesde; act.pausaDesde = null; }
    act.minutos = transcurrido(act) / 60; act.fase = "correccion"; guardar(); clearInterval(reloj);
    vistaExamen(main);
  };
  const abandonar = h("button", { type: "button", class: "btn" }, "Abandonar");
  abandonar.onclick = () => { if (abandonar.dataset.c) { clearInterval(reloj); estado.set("examen", null); vistaExamen(main); } else { abandonar.dataset.c = "1"; abandonar.textContent = "Pulsa otra vez para descartar el examen"; } };
  main.replaceChildren(h("h1", {}, "Modo examen"), cab,
    h("p", { class: "marcador" }, "Escribe en papel, con bolígrafo azul o negro y calculadora no programable. Marca qué opción respondes en cada optativo. Puedes salir de esta pestaña: el examen y el tiempo se guardan."),
    ...(sinOblig ? [h("p", { class: "marcador", role: "note" }, "Ojo: este examen usa el formato de 2025. En cada bloque respondes el a) y eliges un b); no hay ejercicio obligatorio. En 2026-27 será distinto: para entrenar el formato real, usa «Generado con la estructura 26-27».")] : []),
    cuerpo, aviso, h("div", { class: "fila" }, fin, abandonar));
  pinta();
}

// ---------------------------------------------------------------- corrección
async function pantallaCorreccion(ctx, act) {
  const { main, b, ib, isol } = ctx;
  const C = act.correccion;
  const guardar = () => estado.set("examen", act);
  const filas = [];       // { clave, max, valor(), esB, bloque, ids }
  const total = h("p", { class: "marcador-total", "aria-live": "polite" });
  const cuerpo = h("div");

  for (const [n, ej] of act.ejercicios.entries()) {
    const card = h("section", { class: "tarjeta ejercicio", "data-b": ej.bloque });
    card.append(h("h2", { style: "margin-top:0" }, `${n + 1}. Bloque ${ej.bloque} · ${NOMBRE_BLOQUE[ej.bloque]}${ej.obligatorio ? " (obligatorio)" : ""}`));
    for (const tipo of ["a", "b"]) {
      const u = ej[tipo][act.elecciones[`${n}-${tipo}`] ?? 0];
      if (!u) continue;
      const max = tipo === "a" ? 1 : 1.5;
      const clave = `${n}-${tipo}`;
      const sec = h("div", { class: "subapartado" });
      sec.append(h("h3", { style: "margin:0 0 .25rem" }, `Apartado ${tipo}) · ${pts(max)}`),
        h("details", { class: "plegable" }, h("summary", {}, "Ver el enunciado"), h("div", { html: enunciadoUnidad(ctx, u) })));
      const criterios = [];   // { k, txt, puntos }
      for (const id of u.ids) {
        const sol = isol.items[id] ? await solucion(id) : null;
        const x = ib.items[id];
        const escala = u.ids.length > 1 ? 0.75 / (sol ? sol.subapartados.reduce((a, s) => a + s.puntos, 0) : 1) : 1;
        if (sol && sol.orientacion) sol.subapartados.forEach(s => s.rubrica.forEach((r, i) => criterios.push({ k: `${id}|${s.ref}|${i}`, txt: `${s.ref}) ${r.criterio}`, puntos: r.puntos * escala, tipo: "check" })));
        else if (sol) sol.subapartados.forEach(s => s.pasos.filter(p => p.puntos > 0).forEach(p => criterios.push({ k: `${id}|${p.n}`, txt: `${s.ref}) ${p.criterio || p.titulo}`, puntos: p.puntos * escala, tipo: "check" })));
        else {
          const des = x.puntos_2627.desglose || { todo: x.puntos_2627.total };
          const sumaDes = Object.values(des).reduce((a, v) => a + v, 0);
          const factor = (u.ids.length > 1 ? 0.75 : max) / sumaDes;
          Object.entries(des).forEach(([ref, v]) => criterios.push({ k: `${id}|${ref}`, txt: ref === "todo" ? `Todo el apartado${u.ids.length > 1 ? ` (${id.split("-").pop()})` : ""}` : `${ref})${u.ids.length > 1 ? ` de la parte ${id.split("-").pop()}` : ""}`, puntos: v * factor, tipo: "nivel" }));
        }
        sec.append(h("p", { class: "marcador", html: `${sol ? "Corrige con los criterios de la solución" : "Sin solución escrita: puntúate por subapartado (completo, a medias o nada)"} · <a href="#/selectividad/${encodeURIComponent(id)}">${sol ? "ver la solución" : "ver la ficha"}</a> (vuelves aquí con «Selectividad › Modo examen»)` }));
      }
      const lista = h("div", { class: "rubrica" });
      for (const c of criterios) {
        if (c.tipo === "check") {
          const chk = h("input", { type: "checkbox", checked: !!C[c.k] });
          chk.onchange = () => { C[c.k] = chk.checked ? 1 : 0; guardar(); suma(); };
          lista.append(h("label", {}, chk, h("span", { html: `${enlinea(c.txt)} <span class="chip-puntos">${pts(c.puntos)}</span>` })));
        } else {
          const s = h("select", { class: "entrada", "aria-label": c.txt }, ...[["", "Sin marcar"], ["1", "Completo"], ["0.5", "A medias"], ["0", "Nada"]].map(([v, t]) => h("option", { value: v, selected: String(C[c.k] ?? "") === v }, t)));
          s.onchange = () => { C[c.k] = s.value === "" ? undefined : +s.value; guardar(); suma(); };
          lista.append(h("label", { class: "fila" }, h("span", { html: `${enlinea(c.txt)} <span class="chip-puntos">${pts(c.puntos)}</span>` }), s));
        }
      }
      sec.append(lista);
      let penB = null;
      if (tipo === "b") {
        penB = h("fieldset", { class: "rubrica penalizaciones" }, h("legend", {}, "Penalizaciones de este b) (§4.2)"));
        const nu = h("input", { type: "number", min: "0", max: "10", value: C[`${clave}|unidades`] || 0, class: "entrada", style: "width:5rem" });
        nu.oninput = () => { C[`${clave}|unidades`] = Math.max(0, +nu.value || 0); guardar(); suma(); };
        penB.append(h("label", { class: "fila" }, "Unidades que faltan o están mal (datos, intermedios y final):", nu, h("span", { class: "chip-coste" }, "−0,1 c/u, máx. −0,25")));
        for (const [k, t] of PEN_B) {
          const chk = h("input", { type: "checkbox", checked: !!C[`${clave}|${k}`] });
          chk.onchange = () => { C[`${clave}|${k}`] = chk.checked ? 1 : 0; guardar(); suma(); };
          penB.append(h("label", {}, chk, h("span", {}, t), h("span", { class: "chip-coste" }, "−0,1")));
        }
        sec.append(penB);
      }
      const sub = h("p", { class: "marcador" });
      sec.append(sub);
      filas.push({ clave, max, tipo, bloque: ej.bloque, ids: u.ids, sub, valor: () => {
        let v = criterios.reduce((a, c) => a + (C[c.k] ? (c.tipo === "check" ? c.puntos : c.puntos * C[c.k]) : 0), 0);
        let pen = 0, detalle = {};
        if (tipo === "b") {
          const un = Math.min(0.25, 0.1 * (C[`${clave}|unidades`] || 0)); if (un) detalle.unidades = un; pen += un;
          for (const [k] of PEN_B) if (C[`${clave}|${k}`]) { pen += 0.1; detalle[k] = 0.1; }
        }
        return { v: Math.max(0, Math.min(max, v) - pen), bruto: Math.min(max, v), detalle };
      } });
      card.append(sec);
    }
    cuerpo.append(card);
  }

  // Ortografía y redacción (nota global)
  const orto = h("fieldset", { class: "tarjeta rubrica" }, h("legend", {}, "Ortografía, redacción y presentación (sobre la nota global)"));
  const nf = h("input", { type: "number", min: "0", max: "30", class: "entrada", style: "width:5rem", value: C.faltas || 0 });
  nf.oninput = () => { C.faltas = Math.max(0, +nf.value || 0); guardar(); suma(); };
  const red = h("select", { class: "entrada" }, ...[0, 0.1, 0.2, 0.3, 0.4, 0.5].map(v => h("option", { value: v, selected: (C.redaccion || 0) === v }, v ? `−${f2(v)}` : "Sin penalización")));
  red.onchange = () => { C.redaccion = +red.value; guardar(); suma(); };
  orto.append(h("label", { class: "fila" }, "Faltas de ortografía distintas (una repetida cuenta una vez):", nf, h("span", { class: "chip-coste" }, "las 2 primeras gratis; −0,1 desde la 3.ª")),
    h("label", { class: "fila" }, "Redacción, coherencia y presentación:", red, h("span", { class: "chip-coste" }, "hasta −0,5")),
    h("p", { class: "marcador" }, "Tope de esta penalización: −1 punto en la nota global."));

  function calcular() {
    const porBloque = {}, penalizaciones = {};
    let suma = 0;
    for (const f of filas) {
      const r = f.valor(); suma += r.v; porBloque[f.bloque] = (porBloque[f.bloque] || 0) + r.v;
      f.sub.textContent = `Nota del apartado: ${pts(r.v)} de ${pts(f.max)}${r.bruto !== r.v ? ` (sin penalizaciones, ${pts(r.bruto)})` : ""}`;
      for (const [k, v] of Object.entries(r.detalle)) penalizaciones[k] = (penalizaciones[k] || 0) + v;
    }
    const ort = Math.min(1, Math.max(0, (C.faltas || 0) - 2) * 0.1 + (C.redaccion || 0));
    if (ort) penalizaciones.ortografia = ort;
    return { nota: Math.max(0, suma - ort), porBloque, penalizaciones, ort };
  }
  function suma() { const r = calcular(); total.textContent = `Nota: ${f2(r.nota)} / 10${r.ort ? ` (incluye −${f2(r.ort)} de ortografía y redacción)` : ""}`; }

  const guardarRes = h("button", { type: "button", class: "btn btn-primario" }, "Guardar el resultado");
  guardarRes.onclick = () => {
    const r = calcular();
    for (const f of filas) { const v = f.valor().v; if (v < f.max / 2) f.ids.forEach(id => anotarFallo(id, citaItem(b.porId.get(id)), `#/selectividad/${id}`)); }
    const H = estado.get("examenes", []);
    const titulo = act.cfg.tipo === "gen" ? `Generado (obligatorio ${act.ejercicios.find(e => e.obligatorio)?.bloque || "—"})` : `Real ${act.cfg.tipo}`;
    H.push({ fecha: Date.now(), titulo, nota: r.nota, porBloque: r.porBloque, penalizaciones: r.penalizaciones, minutos: act.minutos || 0, ids: filas.flatMap(f => f.ids) });
    estado.set("examenes", H.slice(-30));
    estado.set("examen", null);
    anunciar(`Guardado: ${f2(r.nota)} sobre 10`);
    main.replaceChildren(h("h1", {}, "Resultado"), h("section", { class: "tarjeta" },
      h("p", { class: "idea-frase" }, h("strong", {}, `${f2(r.nota)} / 10`), ` en ${Math.round(act.minutos || 0)} minutos`),
      h("p", {}, BLOQUES.map(k => `Bloque ${k}: ${f2(r.porBloque[k] || 0)} / 2,5`).join(" · ")),
      Object.keys(r.penalizaciones).length ? h("p", { class: "marcador" }, `Penalizaciones: ${Object.entries(r.penalizaciones).map(([k, v]) => `${k} −${f2(v)}`).join(", ")}.`) : "",
      h("p", { class: "marcador" }, "Los apartados por debajo de la mitad de su nota pasan a «Para repasar» en Progreso."),
      h("div", { class: "fila" }, h("a", { class: "btn btn-primario", href: "#/progreso" }, "Ver repaso"), h("button", { type: "button", class: "btn", onclick: () => vistaExamen(main) }, "Otro examen"))), historial());
  };
  main.replaceChildren(h("h1", {}, "Corrige tu examen"),
    h("p", { class: "contenido-texto" }, `Tiempo empleado: ${Math.round(act.minutos || 0)} minutos. Marca lo que tienes bien con el examen en la mano. Sé exigente: en la PAU un resultado sin unidades o una expresión sin deducir pierden puntos.`),
    h("div", { class: "barra-examen" }, total), cuerpo, orto, h("div", { class: "fila" }, guardarRes));
  suma();
}
