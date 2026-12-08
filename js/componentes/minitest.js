// Mini test de una lección: corrección inmediata con explicación y registro de fallos.
import { estado, anotarFallo } from "../estado.js";
import { h, anunciar } from "../util.js";
import { enlinea } from "../render/enlinea.js";

export function montarMinitest(el, preguntas, leccion) {
  const caja = h("div", { class: "minitest" });
  let aciertos = 0, respondidas = 0;
  const resumen = h("p", { class: "marcador marcador-total", "aria-live": "polite" });
  preguntas.forEach((q, n) => {
    const fs = h("fieldset");
    fs.append(h("legend", { html: `${n + 1}. ${enlinea(q.enunciado)}` }));
    const expl = h("div", { role: "status" });
    q.opciones.forEach((o, i) => {
      const inp = h("input", { type: "radio", name: `${q.id}`, value: i });
      const lab = h("label", { class: "opcion" }, inp, h("span", { html: enlinea(o) }));
      inp.onchange = () => {
        respondidas++;
        const bien = i === q.correcta;
        if (bien) aciertos++; else anotarFallo(q.id, q.enunciado.replace(/\$/g, ""), `#/aprender/${leccion}?s=minitest`);
        fs.querySelectorAll("input").forEach(x => x.disabled = true);
        fs.querySelectorAll(".opcion")[q.correcta].classList.add("correcta");
        if (!bien) lab.classList.add("incorrecta");
        expl.className = "retro " + (bien ? "retro-ok" : "retro-mal");
        expl.innerHTML = `<strong>${bien ? "Correcto." : "No."}</strong> ${enlinea(q.explicacion)}`;
        if (respondidas === preguntas.length) fin();
      };
      fs.append(lab);
    });
    fs.append(expl);
    caja.append(h("div", { class: "tarjeta pregunta-test" }, fs));
  });
  function fin() {
    const pct = Math.round(100 * aciertos / preguntas.length);
    const prev = estado.get(`lecciones.${leccion}.test`, {});
    estado.set(`lecciones.${leccion}.test`, { ultima: pct, mejor: Math.max(pct, prev.mejor || 0), fecha: Date.now() });
    resumen.textContent = `Resultado: ${aciertos} de ${preguntas.length} (${pct} %). ${pct >= 80 ? "Superado." : "Necesitas un 80 % para dar la lección por completada."}`;
    anunciar(resumen.textContent);
    el.dispatchEvent(new CustomEvent("progreso", { bubbles: true }));
  }
  const rep = h("button", { type: "button", class: "btn" }, "Repetir el test");
  rep.onclick = () => montarMinitest(el, preguntas, leccion);
  const prev = estado.get(`lecciones.${leccion}.test.mejor`);
  if (prev != null) resumen.textContent = `Tu mejor resultado: ${prev} %.`;
  el.replaceChildren(caja, resumen, h("div", { class: "fila" }, rep));
}
