// EXTRAS: deducciones obligatorias, checklist de décimas, formulario y constantes, cajas "para saber más".
import { deducciones, decimas, extras, formulario } from "../datos.js";
import { estado } from "../estado.js";
import { h, esc, normTexto, debounce } from "../util.js";
import { enlinea } from "../render/enlinea.js";
import { bloquesHTML, hidratar } from "../render/bloques.js";

export async function vistaExtras(main, sub, query) {
  main.innerHTML = `<h1>Extras</h1>
    <nav class="fila" aria-label="Apartados de extras" style="margin-bottom:1rem">
      <a class="btn btn-peq" href="#/extras/deducciones">Deducciones obligatorias</a>
      <a class="btn btn-peq" href="#/extras/decimas">Dónde se pierden décimas</a>
      <a class="btn btn-peq" href="#/extras/formulario">Formulario y constantes</a>
      <a class="btn btn-peq" href="#/extras/saber-mas">Para saber más</a></nav>`;
  const s = sub || "deducciones";
  main.querySelectorAll("nav a").forEach(a => { if (a.getAttribute("href").endsWith(s)) { a.setAttribute("aria-current", "page"); a.classList.add("btn-primario"); } });
  if (s === "deducciones") return deduccionesVista(main, query);
  if (s === "decimas") return decimasVista(main);
  if (s === "formulario") return formularioVista(main, query);
  const ext = await extras();
  for (const c of ext.para_saber_mas) main.append(h("aside", { class: "caja caja-para_saber_mas", html: `<div class="caja-titulo">${esc(c.titulo)} <span class="insignia insignia-aviso">${esc(c.estado)}</span></div>${bloquesHTML(c.bloques)}` }));
}

const CORTO = { vdv: "Velocidad por ΔV", radioB: "Radio de giro en B", FL: "Fuerza entre hilos", Emorb: "Energía en órbita", fase: "Diferencia de fase", vmax: "v máxima de vibración", amax: "a máxima de vibración", optica: "Trazado y signos (óptica)" };
async function deduccionesVista(main, query) {
  const ded = [...(await deducciones()).values()];
  main.append(h("p", { class: "contenido-texto", html: "Las Directrices 26-27 (§4.2) obligan a <strong>deducir siempre</strong> estas expresiones antes de aplicarlas, y en óptica a explicar el trazado y escribir el criterio de signos. Con <em>Practicar</em> tapas los pasos e intentas reconstruirlos." }));
  const TEMAS = { "02": "A · Gravitatorio", "03": "B · Eléctrico", "04": "B · Magnético", "06": "C · MAS", "07": "C · Ondas", "08": "C · Estacionarias", "09": "C · Luz", "10": "C · Óptica geométrica" };
  main.append(h("nav", { class: "fila", "aria-label": "Índice de deducciones", style: "margin-bottom:1rem" },
    ...ded.map(d => h("a", { class: "insignia", href: `#/extras/deducciones?d=${d.id}`, title: `${d.nombre} (${TEMAS[d.tema] || ""})` }, CORTO[d.id] || d.nombre))));
  for (const d of ded) main.append(h("div", { class: "ph", "data-tipo": "deduccion", "data-ref": d.id }));
  await hidratar(main);
  const id = query?.get("d");
  if (id) document.getElementById(`d-${id}`)?.scrollIntoView({ block: "start" });
}

async function decimasVista(main) {
  const dec = await decimas();
  const marcados = estado.get("checklist", {});
  const ul = h("ul", { class: "checklist tarjeta" });
  for (const it of dec.items) {
    const chk = h("input", { type: "checkbox", checked: !!marcados[it.id] });
    chk.onchange = () => estado.set(`checklist.${it.id}`, chk.checked);
    ul.append(h("li", {}, h("label", {}, chk, h("span", { html: enlinea(it.texto) }), h("span", { class: "chip-coste" }, it.coste))));
  }
  const reinicia = h("button", { type: "button", class: "btn" }, "Desmarcar todo");
  reinicia.onclick = () => { estado.set("checklist", {}); ul.querySelectorAll("input").forEach(i => i.checked = false); };
  main.append(h("h2", {}, dec.titulo), h("p", { class: "marcador" }, `Fuente: ${dec.fuente}. Úsala antes de entregar cada simulacro.`), ul, reinicia);
}

async function formularioVista(main, query) {
  const F = await formulario();
  main.append(h("p", { class: "contenido-texto", html: `${F.avisos.map(enlinea).join("<br>")}<br><span class="marcador">🔶 enlaza con la deducción. Las constantes son las de la cabecera de los exámenes.</span>` }));
  const q = h("input", { type: "search", class: "entrada", placeholder: "Busca: escape, Snell, De Broglie, μ₀…", "aria-label": "Buscar en el formulario", value: query?.get("q") || "" });
  const nav = h("nav", { class: "fila", "aria-label": "Secciones del formulario" });
  const cuerpo = h("div");
  main.append(h("div", { class: "buscador" }, q), nav, cuerpo);
  const filas = [];
  for (const s of F.secciones) {
    const sec = h("section", { class: "seccion", id: `f-${s.id}` });
    sec.append(h(s.nivel === 2 ? "h2" : "h3", { html: enlinea(s.titulo) }));
    if (s.nivel === 2) nav.append(h("a", { class: "insignia", href: `#/extras/formulario?s=${s.id}` }, s.titulo.split(/[.(]/)[0].replace(/^Valores derivados.*/, "Derivados").replace(/^Unidades y.*/, "Penalizaciones").trim().slice(0, 22)));
    for (const b of s.bloques) {
      if (b.t !== "tabla") { sec.append(h("div", { html: bloquesHTML([b]) })); continue; }
      const tb = h("tbody");
      b.filas.forEach((f, i) => {
        const tr = h("tr");
        f.forEach((c, j) => {
          const cel = h(j === 0 ? "th" : "td", j === 0 ? { scope: "row" } : {});
          cel.innerHTML = (j === 0 && b.deduccion[i] ? `<a href="#/extras/deducciones?d=${b.deduccion[i]}" title="Deducción obligatoria: ver la tarjeta" aria-label="Deducción obligatoria">🔶</a> ` : "") + enlinea(c);
          tr.append(cel);
        });
        tb.append(tr); filas.push({ tr, sec, txt: normTexto(f.join(" ") + " " + s.titulo) });
      });
      sec.append(h("div", { class: "tabla-scroll" }, h("table", {}, h("thead", {}, h("tr", {}, ...b.cabecera.map(c => h("th", { scope: "col", html: enlinea(c) })))), tb)));
    }
    cuerpo.append(sec);
  }
  const cuenta = h("p", { class: "marcador", "aria-live": "polite" });
  nav.after(cuenta);
  function busca() {
    const ps = normTexto(q.value).split(/\s+/).filter(Boolean);
    let n = 0;
    for (const f of filas) { const ok = !ps.length || ps.every(p => f.txt.includes(p)); f.tr.hidden = !ok; n += ok; }
    cuerpo.querySelectorAll("section").forEach(sec => { const tablas = sec.querySelectorAll("tbody tr"); if (tablas.length) sec.hidden = ps.length > 0 && ![...tablas].some(tr => !tr.hidden); else sec.hidden = ps.length > 0; });
    cuenta.textContent = ps.length ? `${n} fórmulas encontradas` : "";
  }
  q.oninput = debounce(busca, 150);
  busca();
  const s = query?.get("s");
  if (s) document.getElementById(`f-${s}`)?.scrollIntoView({ block: "start" });
}
