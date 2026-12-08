// Texto en línea: Markdown mínimo (**negrita**, *cursiva*, `código`, saltos) + fórmulas KaTeX ($…$ y $$…$$).
import { esc } from "../util.js";

const OPC = { throwOnError: false, output: "htmlAndMathml", strict: "ignore" };

export function formula(latex, display = false) {
  if (!window.katex) return `<code>${esc(latex)}</code>`;
  try { return window.katex.renderToString(latex, { ...OPC, displayMode: display }); }
  catch (e) { return `<code>${esc(latex)}</code>`; }
}

function markdown(t) {
  return esc(t)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, "$1<em>$2</em>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\[([^\]]+)\]\((#\/[^)\s]*)\)/g, '<a href="$2">$1</a>')
    .replace(/\n/g, "<br>")
    // B⃗ del banco → flecha de KaTeX (el carácter combinante no existe en muchas fuentes). Va la última:
    // el SVG de KaTeX lleva saltos de línea que el paso anterior convertiría en <br>.
    .replace(/([A-Za-zα-ωΑ-Ωıȷ])\u20D7/g, (_, l) => formula(`\\vec{${l === "ı" ? "\\imath" : l === "ȷ" ? "\\jmath" : l}}`));
}

/** Devuelve HTML seguro: el texto se escapa y las fórmulas pasan por KaTeX.
 *  Las fórmulas se apartan antes del Markdown para que una negrita pueda contenerlas. */
export function enlinea(texto) {
  if (texto == null) return "";
  const formulas = [];
  const s = String(texto).replace(/\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g, (_, bloque, linea) =>
    `\u0001${formulas.push(bloque != null ? formula(bloque, true) : formula(linea, false)) - 1}\u0001`);
  return markdown(s).replace(/\u0001(\d+)\u0001/g, (_, i) => formulas[+i]);
}
