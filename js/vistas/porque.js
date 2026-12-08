// ¿POR QUÉ?: buscador, lista por tema, tres niveles y pregunta libre opcional (copiar al portapapeles).
import { todasPorque, ruta } from "../datos.js";
import { estado } from "../estado.js";
import { h, esc, normTexto, debounce, anunciar } from "../util.js";
import { montarPorque } from "../componentes/porque.js";

export async function vistaPorque(main, id, query) {
  const [lista, r] = await Promise.all([todasPorque(), ruta()]);
  const nombres = new Map(r.tramos.flatMap(t => t.temas.map(x => [x.id, x.titulo])));
  nombres.set("01b", "Dinámica").set("01c", "Trabajo y energía");
  main.innerHTML = `<h1>¿Por qué?</h1><p class="contenido-texto">Preguntas que se hace cualquiera al estudiar, respondidas a tres niveles: para un chaval de 12 años, de bachillerato y con rigor extra.</p>`;
  const q = h("input", { type: "search", class: "entrada", placeholder: "Busca: potencial, ingravidez, signo…", "aria-label": "Buscar preguntas", value: query.get("q") || "" });
  const temas = [...new Set(lista.map(w => w.tema))];
  const sel = h("select", { class: "entrada", "aria-label": "Filtrar por tema" }, h("option", { value: "" }, "Todos los temas"), ...temas.map(t => h("option", { value: t }, `${t} · ${nombres.get(t) || ""}`)));
  const res = h("div");
  const cuenta = h("p", { class: "marcador", "aria-live": "polite" });
  main.append(h("div", { class: "buscador" }, q, sel), cuenta, res);

  const indice = lista.map(w => ({ w, txt: normTexto([w.pregunta, ...w.etiquetas, ...Object.values(w.niveles).flat().map(b => b.texto || b.latex || (b.items || []).join(" "))].join(" ")) }));
  function busca() {
    const palabras = normTexto(q.value).split(/\s+/).filter(Boolean);
    const out = indice.filter(x => !sel.value || x.w.tema === sel.value).map(x => ({ ...x, p: palabras.reduce((a, p) => a + (x.txt.includes(p) ? 1 : 0) + (normTexto(x.w.pregunta).includes(p) ? 2 : 0), 0) }))
      .filter(x => !palabras.length || x.p > 0).sort((a, b) => b.p - a.p);
    res.replaceChildren();
    cuenta.textContent = `${out.length} pregunta${out.length === 1 ? "" : "s"}`;
    for (const x of out) { const d = h("div"); montarPorque(d, x.w); res.append(d); }
    if (!out.length) res.append(h("p", { class: "vacio" }, "Nada con esas palabras. Prueba con otras o hazla como pregunta libre."));
  }
  q.oninput = debounce(busca, 200); sel.onchange = busca;
  busca();
  if (id) document.getElementById(id)?.scrollIntoView();

  // Pregunta libre con IA (desactivada por defecto; se activa en Progreso › Ajustes)
  const libre = h("section", { class: "tarjeta" });
  if (estado.get("ajustes.ia", "off") === "copiar") {
    const ta = h("textarea", { class: "entrada", placeholder: "Escribe tu pregunta: ¿por qué…?", "aria-label": "Tu pregunta" });
    const nivel = h("select", { class: "entrada", "aria-label": "Nivel de la respuesta" }, h("option", { value: "los tres niveles" }, "Los tres niveles"), h("option", { value: "nivel de 12 años" }, "12 años"), h("option", { value: "nivel de bachillerato" }, "Bachillerato"), h("option", { value: "rigor extra" }, "Rigor extra"));
    const btn = h("button", { type: "button", class: "btn btn-primario" }, "Copiar para pegar en Claude");
    const ok = h("p", { class: "marcador", role: "status" });
    btn.onclick = async () => {
      const prompt = `Eres profesor de Física de 2.º de Bachillerato y preparas la PAU de Física de Andalucía 2026-27. Responde en español de España, con tono cercano y sin saltos lógicos, a ${nivel.value} (12 años: sin fórmulas y con un ejemplo cotidiano; bachillerato: con la fórmula y su lectura; rigor extra: matices y límites de validez). Ajusta el alcance a las Directrices y Orientaciones 2026-27 y avisa si algo no se exige. Usa las constantes de examen (G = 6,67·10⁻¹¹ N m² kg⁻², g = 9,8 m s⁻², R_T = 6370 km, M_T = 5,98·10²⁴ kg, K = 9·10⁹ N m² C⁻², h = 6,63·10⁻³⁴ J s, c = 3·10⁸ m s⁻¹, e = 1,6·10⁻¹⁹ C).\n\nPregunta: ${ta.value.trim()}`;
      try { await navigator.clipboard.writeText(prompt); ok.textContent = "Copiado. Pégalo en Claude. La respuesta no está revisada: contrástala con la lección."; }
      catch (e) { ta.value = prompt; ta.select(); ok.textContent = "No he podido copiar automáticamente: el texto está seleccionado, cópialo con Ctrl+C (o mantén pulsado)."; }
      anunciar(ok.textContent);
    };
    libre.append(h("h2", { style: "margin-top:0" }, "Pregunta libre"), h("p", { class: "marcador" }, "La web prepara tu pregunta con el contexto de la PAU y la copia para que la pegues en Claude. No se guarda nada."), ta, h("div", { class: "fila", style: "margin-top:.5rem" }, nivel, btn), ok);
  } else {
    libre.append(h("p", { class: "marcador", html: `¿No encuentras tu duda? Puedes activar la <strong>pregunta libre con IA</strong> en <a href="#/progreso">Progreso › Ajustes</a>.` }));
  }
  main.append(libre);
}
