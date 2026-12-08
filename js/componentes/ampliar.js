// Ampliar figuras al tocarlas (sobre todo en móvil, donde el texto de los SVG queda muy pequeño).
// El nodo se MUEVE al visor y vuelve a su sitio al cerrar: así no se duplican los id internos del SVG.
import { h } from "../util.js";

const OBJETIVO = ".figura-esquema > svg[role='img'], .figura-marco > img, .enunciado .figura img";
let abierto = null;   // { dialogo, cerrar(desdeHistorial) }

function anchoNatural(nodo) {
  if (nodo.tagName.toLowerCase() === "img") return [nodo.naturalWidth || 800, nodo.naturalHeight || 600];
  const v = nodo.viewBox?.baseVal;
  return v?.width ? [v.width, v.height] : [600, 400];
}

export function ampliar(nodo, volverA) {
  if (abierto) return;
  const [vw, vh] = anchoNatural(nodo);
  const titulo = nodo.closest("figure")?.querySelector("figcaption strong, figcaption .figura-titulo")?.textContent || "Figura";
  const estiloPrevio = nodo.getAttribute("style");
  const hueco = h("div", { style: `height:${nodo.getBoundingClientRect().height}px` });
  const lienzo = h("div", { class: "visor-lienzo" });
  const zona = h("div", { class: "visor-zona", tabindex: "0", "aria-label": "Figura ampliada; desliza para moverte" }, lienzo);
  const boton = (texto, etiqueta, f) => h("button", { type: "button", class: "btn", "aria-label": etiqueta, onclick: f }, texto);
  let ancho = 0, ajuste = 0;
  const pon = a => {
    const cx = (zona.scrollLeft + zona.clientWidth / 2) / (zona.scrollWidth || 1);
    const cy = (zona.scrollTop + zona.clientHeight / 2) / (zona.scrollHeight || 1);
    ancho = Math.min(Math.max(a, ajuste), Math.max(vw * 3, ajuste * 4));
    nodo.style.width = `${ancho}px`; nodo.style.height = "auto"; nodo.style.maxWidth = "none";
    zona.scrollLeft = cx * zona.scrollWidth - zona.clientWidth / 2;
    zona.scrollTop = cy * zona.scrollHeight - zona.clientHeight / 2;
  };
  const cerrarB = boton("✕ Cerrar", "Cerrar la figura ampliada", () => abierto?.cerrar());
  const barra = h("div", { class: "visor-barra" }, h("span", { class: "visor-titulo" }, titulo),
    boton("−", "Alejar", () => pon(ancho / 1.35)), boton("+", "Acercar", () => pon(ancho * 1.35)),
    boton("Ajustar", "Ver la figura entera", () => pon(ajuste)), cerrarB);
  const dialogo = h("dialog", { class: "visor", "aria-label": titulo }, barra, zona);

  nodo.before(hueco);
  lienzo.append(nodo);
  document.body.append(dialogo);
  dialogo.showModal();

  const medir = () => { ajuste = Math.max(100, Math.min(zona.clientWidth - 16, (zona.clientHeight - 16) * vw / vh)); };
  medir();
  // Arranca a tamaño legible (al menos el del dibujo), aunque haya que deslizar.
  pon(Math.max(ajuste, Math.min(vw * 1.15, ajuste * 2.5)));
  zona.scrollLeft = (zona.scrollWidth - zona.clientWidth) / 2;
  cerrarB.focus();

  const alGirar = () => { medir(); pon(ancho); };
  let conHistorial = false;
  const cerrar = desdeHistorial => {
    if (!abierto) return;
    abierto = null;
    window.removeEventListener("resize", alGirar);
    window.removeEventListener("popstate", alVolver);
    window.removeEventListener("hashchange", alVolver);
    if (estiloPrevio == null) nodo.removeAttribute("style"); else nodo.setAttribute("style", estiloPrevio);
    hueco.replaceWith(nodo);
    dialogo.close(); dialogo.remove();
    (volverA || nodo.closest("figure")?.querySelector(".boton-ampliar"))?.focus({ preventScroll: true });
    if (conHistorial && !desdeHistorial) { try { history.back(); } catch (e) {} }
  };
  const alVolver = () => cerrar(true);
  abierto = { dialogo, cerrar };
  dialogo.addEventListener("cancel", e => { e.preventDefault(); cerrar(); });
  window.addEventListener("resize", alGirar);
  // El gesto «atrás» del móvil cierra el visor en vez de salir de la página.
  try { history.pushState({ visor: true }, ""); conHistorial = true; } catch (e) {}
  window.addEventListener("popstate", alVolver);
  window.addEventListener("hashchange", alVolver);
}

export function botonAmpliar() {
  return h("button", { type: "button", class: "btn btn-peq boton-ampliar" }, "⤢ Ampliar figura");
}

/** Un único escuchador para todas las figuras, presentes y futuras. */
export function activarAmpliacion() {
  document.addEventListener("click", e => {
    if (abierto) return;
    const b = e.target.closest?.(".boton-ampliar");
    if (b) {
      const nodo = [...b.closest("figure").querySelectorAll(OBJETIVO.replaceAll(".enunciado ", ""))].find(n => n.getClientRects().length)
        || b.closest("figure").querySelector("img");
      if (nodo) ampliar(nodo, b);
      return;
    }
    const nodo = e.target.closest?.(OBJETIVO);
    if (nodo) ampliar(nodo);
  });
}
