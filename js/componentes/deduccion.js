// Tarjeta de deducción obligatoria (§4.2) con modo práctica: los pasos se destapan de uno en uno.
import { deducciones } from "../datos.js";
import { h, esc } from "../util.js";
import { enlinea, formula } from "../render/enlinea.js";
import { pts } from "./solucion.js";

export async function montarDeduccion(el, id) {
  const d = (await deducciones()).get(id);
  if (!d) throw new Error(`deducción ${id} desconocida`);
  const art = h("article", { class: "tarjeta deduccion", id: `d-${id}` });
  if (d.estado !== "lista") { art.innerHTML = `<h3>${esc(d.nombre)}</h3><p class="vacio">Pendiente: llegará con el tema ${esc(d.tema)}.</p>`; el.replaceChildren(art); return; }
  art.innerHTML = `<div class="problema-cab"><h3 style="margin:0">Deducción obligatoria: ${esc(d.nombre)}</h3><span class="insignia insignia-aviso">§4.2 · siempre se deduce</span></div>
    <p><strong>Cuándo:</strong> ${enlinea(d.cuando)}</p>
    <p><strong>Definición:</strong> ${enlinea(d.definicion)}</p>`;
  const lista = h("ol", { class: "deduccion-pasos" });
  d.pasos.forEach((p, i) => {
    const li = h("li", { html: `<div class="contenido">${enlinea(p.texto)} ${p.puntos ? `<span class="chip-puntos">${pts(p.puntos)}</span>` : ""}${p.latex ? `<div class="formula">${formula(p.latex, true)}</div>` : ""}</div>` });
    lista.append(li);
  });
  const practicar = h("button", { type: "button", class: "btn btn-peq", "aria-pressed": "false" }, "Practicar: tapar los pasos");
  practicar.onclick = () => {
    const activo = practicar.getAttribute("aria-pressed") !== "true";
    practicar.setAttribute("aria-pressed", String(activo));
    practicar.textContent = activo ? "Destapar todo" : "Practicar: tapar los pasos";
    lista.querySelectorAll("li").forEach((li, i) => {
      li.classList.toggle("tapado", activo);
      if (activo) { li.tabIndex = 0; li.setAttribute("role", "button"); li.setAttribute("aria-label", `Paso ${i + 1} tapado. Piensa cuál es y pulsa para destaparlo.`); }
      else { li.removeAttribute("tabindex"); li.removeAttribute("role"); li.removeAttribute("aria-label"); }
    });
  };
  const destapa = li => { if (!li?.classList.contains("tapado")) return; li.classList.remove("tapado"); li.removeAttribute("role"); li.removeAttribute("aria-label"); li.removeAttribute("tabindex"); };
  lista.addEventListener("click", e => destapa(e.target.closest("li")));
  lista.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); destapa(e.target.closest("li")); } });
  art.append(h("div", { class: "fila" }, practicar), lista);
  art.insertAdjacentHTML("beforeend", `
    <aside class="caja caja-mnemotecnia"><div class="caja-titulo">Mnemotecnia</div><p>${enlinea(d.mnemotecnia)}</p></aside>
    <p class="marcador"><strong>Puntos típicos${d.puntos_fuente === "oficial" ? " (modelo oficial 26-27)" : " (estimados)"}:</strong> ${enlinea(d.puntos_tipicos)}</p>
    <details class="plegable"><summary>Errores típicos</summary><ul>${d.errores.map(e => `<li>${enlinea(e)}</li>`).join("")}</ul></details>
    ${d.comprobacion ? `<p class="marcador"><strong>Comprobación:</strong> ${enlinea(d.comprobacion)}</p>` : ""}`);
  el.replaceChildren(art);
}
