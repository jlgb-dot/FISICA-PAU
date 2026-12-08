// Figura: SVG propio en línea (hereda las variables de color del tema) o módulo interactivo.
// Si existe la versión realista, se puede alternar con el esquema.
import { figuras, texto } from "../datos.js";
import { h, esc } from "../util.js";
import { botonAmpliar } from "./ampliar.js";

export async function montarFigura(el, id, extra = {}) {
  const f = (await figuras()).get(id);
  if (!f) throw new Error(`figura ${id} desconocida`);
  const marco = h("div", { class: "figura-marco" });
  const esquema = h("div", { class: "figura-esquema" });
  marco.append(esquema);

  if (f.tipo === "svg") {
    esquema.innerHTML = await texto(f.svg);
  } else {
    const mod = await import(`../../${f.modulo}`);
    mod.montar(esquema, { ...f.opciones, ...extra, id: f.id, titulo: f.titulo, alt: f.alt, descripcion: f.descripcion_larga });
  }

  const pie = h("figcaption", {}, h("strong", {}, f.titulo));
  const desc = h("details", {}, h("summary", {}, "Descripción de la figura"), h("p", {}, f.descripcion_larga));
  if (f.tipo === "svg") pie.append(" ", botonAmpliar());
  pie.append(desc);
  const fig = h("figure", { class: "figura", "data-figura": f.id }, marco, pie);

  if (f.realista?.existe) {
    const img = h("img", { src: f.realista.archivo, alt: f.realista.alt, loading: "lazy", hidden: true, style: "width:100%;border-radius:8px" });
    marco.append(img);
    const bE = h("button", { type: "button", "aria-pressed": "true" }, "Esquema");
    const bR = h("button", { type: "button", "aria-pressed": "false" }, "Realista");
    const pon = real => { esquema.hidden = real; img.hidden = !real; bE.setAttribute("aria-pressed", String(!real)); bR.setAttribute("aria-pressed", String(real)); };
    bE.onclick = () => pon(false); bR.onclick = () => pon(true);
    fig.prepend(h("div", { class: "segmentado alternar", role: "group", "aria-label": "Versión de la figura" }, bE, bR));
  }
  el.replaceChildren(fig);
}
