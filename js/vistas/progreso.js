// PROGRESO: lecciones, fallos para repasar (Leitner) y ajustes (tema, IA, exportar/importar).
import { ruta } from "../datos.js";
import { estado, fallosPendientes, repasar, aplicarTema } from "../estado.js";
import { h, esc, anunciar } from "../util.js";
import { estadoLeccion, SECCIONES } from "./aprender.js";

export async function vistaProgreso(main) {
  const r = await ruta();
  main.innerHTML = `<h1>Progreso</h1>`;
  if (!estado.persistente()) main.append(h("aside", { class: "caja caja-aviso aviso-almacen" }, "Este navegador no deja guardar datos (¿modo privado?). Tu progreso se perderá al cerrar la pestaña: usa «Exportar»."));

  // Lecciones
  const disp = r.tramos.flatMap(t => t.temas.flatMap(x => x.lecciones.filter(l => l.disponible).map(l => ({ ...l, bloque: t.bloque }))));
  const tl = h("section", { class: "tarjeta" }, h("h2", {}, "Lecciones"));
  for (const l of disp) {
    const st = estadoLeccion(l.id);
    const pct = Math.round(100 * (Math.min(st.vistas, SECCIONES.length) / SECCIONES.length * 0.5 + (st.test >= 80 ? 0.3 : 0) + (st.probs ? 0.2 : 0)));
    tl.append(h("p", { html: `<a href="#/aprender/${l.id}">${esc(l.id)} · ${esc(l.titulo)}</a> — ${st.completa ? "<strong>completada</strong>" : `${st.vistas}/${SECCIONES.length} secciones · test ${st.test ?? "—"} % · problema N2+ ${st.probs ? "✓" : "pendiente"}`}` }),
      h("div", { class: "barra", role: "progressbar", "aria-valuenow": pct, "aria-valuemin": 0, "aria-valuemax": 100, "aria-label": `Progreso de ${l.titulo}` }, h("span", { style: `width:${pct}%` })));
  }
  tl.append(h("p", { class: "marcador" }, "Una lección se completa con todas sus secciones vistas, el mini test al 80 % y al menos un problema de nivel 2 o más resuelto con la mitad de la nota en «Intenta tú primero»."));
  main.append(tl);

  // Simulacros
  const H = estado.get("examenes", []);
  const ts = h("section", { class: "tarjeta" }, h("h2", {}, "Simulacros de examen"));
  if (!H.length) ts.append(h("p", { class: "vacio" }, "Aún no has hecho ninguno. "), h("a", { class: "btn btn-peq", href: "#/examen" }, "Hacer un simulacro"));
  else {
    const f2 = x => String(+x.toFixed(2)).replace(".", ",");
    ts.append(h("ul", {}, ...H.slice(-5).reverse().map(x => h("li", {}, `${new Date(x.fecha).toLocaleDateString("es-ES")} · ${x.titulo} · `, h("strong", {}, `${f2(x.nota)} / 10`)))),
      h("p", { class: "marcador" }, `Media de ${H.length}: ${f2(H.reduce((a, x) => a + x.nota, 0) / H.length)} / 10. `, h("a", { href: "#/examen" }, "Ver todos o hacer otro")));
  }
  main.append(ts);

  // Repaso espaciado
  const ahora = Date.now();
  const f = fallosPendientes();
  const tocan = f.filter(x => x.proxima <= ahora), luego = f.filter(x => x.proxima > ahora);
  const tr = h("section", { class: "tarjeta" }, h("h2", {}, `Para repasar hoy (${tocan.length})`));
  const item = x => {
    const li = h("li", { style: "margin-bottom:.5rem" }, h("a", { href: x.ruta }, x.texto), h("span", { class: "insignia", style: "margin-left:.5rem" }, `caja ${x.caja}/5`));
    if (x.proxima <= ahora) {
      const ok = h("button", { type: "button", class: "btn btn-peq" }, "Ya lo sé"), mal = h("button", { type: "button", class: "btn btn-peq" }, "Sigo fallando");
      ok.onclick = () => { repasar(x.ref, true); vistaProgreso(main); anunciar("Sube de caja"); };
      mal.onclick = () => { repasar(x.ref, false); vistaProgreso(main); anunciar("Vuelve a la caja 1"); };
      li.append(" ", ok, " ", mal);
    } else li.append(h("span", { class: "marcador" }, ` · ${new Date(x.proxima).toLocaleDateString("es-ES")}`));
    return li;
  };
  tr.append(tocan.length ? h("ul", {}, ...tocan.map(item)) : h("p", { class: "vacio" }, "Nada pendiente hoy."));
  if (luego.length) tr.append(h("details", { class: "plegable" }, h("summary", {}, `Programados (${luego.length})`), h("ul", {}, ...luego.map(item))));
  tr.append(h("p", { class: "marcador" }, "Repaso espaciado de 5 cajas: 1, 3, 7, 14 y 30 días. Acertar sube de caja; fallar vuelve a la 1. En las tres semanas antes del examen, los intervalos se acortan a la mitad."));
  main.append(tr);

  // Ajustes
  const aj = h("section", { class: "tarjeta" }, h("h2", {}, "Ajustes"));
  const sel = (etq, ruta_, ops, alCambiar) => {
    const s = h("select", { class: "entrada" }, ...ops.map(([v, t]) => h("option", { value: v, selected: estado.get(ruta_) === v }, t)));
    s.onchange = () => { estado.set(ruta_, s.value); alCambiar?.(); anunciar("Ajuste guardado"); };
    return h("label", { class: "campo" }, etq, s);
  };
  const fecha = h("input", { type: "date", class: "entrada", value: estado.get("ajustes.fechaExamen", "") });
  fecha.onchange = () => estado.set("ajustes.fechaExamen", fecha.value);
  aj.append(h("div", { class: "filtros" },
    sel("Tema de color", "ajustes.tema", [["auto", "Como el sistema"], ["claro", "Claro"], ["oscuro", "Oscuro"]], aplicarTema),
    sel("Nivel de «¿Por qué?»", "ajustes.nivelPorque", [["nino", "12 años"], ["bach", "Bachillerato"], ["rigor", "Rigor extra"]]),
    sel("Pregunta libre con IA", "ajustes.ia", [["off", "Desactivada"], ["copiar", "Copiar al portapapeles"]]),
    h("label", { class: "campo" }, "Fecha del examen", fecha)));

  const exp = h("button", { type: "button", class: "btn" }, "Exportar progreso");
  exp.onclick = () => {
    const blob = new Blob([estado.exportar()], { type: "application/json" });
    const a = h("a", { href: URL.createObjectURL(blob), download: `progreso-fisica-pau-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.append(a); a.click(); a.remove();
  };
  const archivo = h("input", { type: "file", accept: "application/json,.json", class: "sr-only", id: "importar" });
  archivo.onchange = async () => {
    try { estado.importar(await archivo.files[0].text()); aplicarTema(); anunciar("Progreso importado"); vistaProgreso(main); }
    catch (e) { alertaTexto(aj, `No se pudo importar: ${e.message}`); }
  };
  const imp = h("label", { class: "btn", for: "importar", tabindex: "0", onkeydown: e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); archivo.click(); } } }, "Importar progreso");
  const borrar = h("button", { type: "button", class: "btn" }, "Borrar todo el progreso");
  borrar.onclick = () => {
    if (borrar.dataset.confirmar) { estado.borrar(); aplicarTema(); anunciar("Progreso borrado"); vistaProgreso(main); }
    else { borrar.dataset.confirmar = "1"; borrar.textContent = "Pulsa otra vez para confirmar (no se puede deshacer)"; }
  };
  aj.append(h("div", { class: "fila", style: "margin-top:1rem" }, exp, imp, archivo, borrar));
  main.append(aj);
}
function alertaTexto(donde, t) { donde.append(h("p", { class: "retro retro-mal", role: "alert" }, t)); }
