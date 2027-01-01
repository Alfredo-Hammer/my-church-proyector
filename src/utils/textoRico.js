// Texto con formato para la letra de los himnos (negrita, cursiva, subrayado,
// color y alineación por línea).
//
// La letra "de verdad" (`letra`, texto plano) NO cambia: la app móvil, la
// búsqueda y los APK viejos siguen leyéndola igual. El formato vive aparte, en
// un "marcado" con la misma estructura de líneas que el texto plano:
//
//   [b]negrita[/b]  [i]cursiva[/i]  [u]subrayado[/u]  [c=#ff0000]color[/c]
//   [:l] [:r] [:j]  al inicio de una línea = izquierda / derecha / justificado
//                   (sin prefijo = centrado, que es el estándar del proyector)
//   \[  \\          un corchete o una barra literal
//
// Se parsea a objetos y se dibuja con React: nunca se inserta HTML.

const ALINEACIONES = {l: "left", r: "right", j: "justify", c: "center"};
const PREFIJO_ALINEACION = {left: "[:l]", right: "[:r]", justify: "[:j]"};
const COLOR_HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const ETIQUETA = /^\[(\/?)(b|i|u|c)(?:=(#[0-9a-f]{3,6}))?\]/i;

export const COLORES_TEXTO = [
  {nombre: "Blanco", valor: "#ffffff"},
  {nombre: "Amarillo", valor: "#fde047"},
  {nombre: "Naranja", valor: "#fb923c"},
  {nombre: "Rojo", valor: "#f87171"},
  {nombre: "Rosa", valor: "#f472b6"},
  {nombre: "Verde", valor: "#4ade80"},
  {nombre: "Celeste", valor: "#38bdf8"},
  {nombre: "Violeta", valor: "#a78bfa"},
];

const nuevoEstilo = () => ({b: false, i: false, u: false, color: null});

// ── Marcado → líneas ────────────────────────────────────────────────────────

function parsearLinea(linea) {
  let align = "center";
  let i = 0;
  const prefijo = /^\[:([lrjc])\]/.exec(linea);
  if (prefijo) {
    align = ALINEACIONES[prefijo[1]];
    i = prefijo[0].length;
  }
  const runs = [];
  const estilo = nuevoEstilo();
  let buffer = "";
  const volcar = () => {
    if (buffer) runs.push({text: buffer, ...estilo});
    buffer = "";
  };
  while (i < linea.length) {
    const ch = linea[i];
    if (ch === "\\" && i + 1 < linea.length) {
      buffer += linea[i + 1];
      i += 2;
      continue;
    }
    if (ch === "[") {
      const m = ETIQUETA.exec(linea.slice(i));
      if (m) {
        volcar();
        const cierra = m[1] === "/";
        const clave = m[2].toLowerCase();
        if (clave === "c") {
          estilo.color = cierra ? null : COLOR_HEX.test(m[3] || "") ? m[3].toLowerCase() : null;
        } else {
          estilo[clave] = !cierra;
        }
        i += m[0].length;
        continue;
      }
    }
    buffer += ch;
    i += 1;
  }
  volcar();
  return {align, runs};
}

/** Marcado → [{align, runs: [{text, b, i, u, color}]}] (una entrada por línea). */
export function parsearMarcado(marcado) {
  return String(marcado ?? "")
    .split("\n")
    .map(parsearLinea);
}

/** Marcado → texto plano (lo que se guarda en `letra`). */
export function aPlano(marcado) {
  return parsearMarcado(marcado)
    .map((l) => l.runs.map((r) => r.text).join(""))
    .join("\n");
}

/** ¿El marcado trae algún formato (más allá del texto centrado normal)? */
export function tieneFormato(marcado) {
  return parsearMarcado(marcado).some(
    (l) => l.align !== "center" || l.runs.some((r) => r.b || r.i || r.u || r.color),
  );
}

/** El formato solo se usa si corresponde exactamente a este texto plano. */
export function formatoValido(marcado, plano) {
  return Boolean(marcado) && aPlano(marcado) === String(plano ?? "");
}

// ── Líneas → marcado ────────────────────────────────────────────────────────

export function escaparMarcado(texto) {
  return String(texto ?? "").replace(/\\/g, "\\\\").replace(/\[/g, "\\[");
}

const mismoEstilo = (a, b) => a.b === b.b && a.i === b.i && a.u === b.u && a.color === b.color;

function serializarLinea({align, runs}) {
  // Une tramos vecinos con el mismo estilo
  const tramos = [];
  for (const r of runs) {
    if (!r.text) continue;
    const ultimo = tramos[tramos.length - 1];
    if (ultimo && mismoEstilo(ultimo, r)) ultimo.text += r.text;
    else tramos.push({...r});
  }
  const cuerpo = tramos
    .map((r) => {
      let abre = "";
      let cierra = "";
      if (r.color && COLOR_HEX.test(r.color)) {
        abre += `[c=${r.color.toLowerCase()}]`;
        cierra = "[/c]" + cierra;
      }
      if (r.b) {
        abre += "[b]";
        cierra = "[/b]" + cierra;
      }
      if (r.i) {
        abre += "[i]";
        cierra = "[/i]" + cierra;
      }
      if (r.u) {
        abre += "[u]";
        cierra = "[/u]" + cierra;
      }
      return abre + escaparMarcado(r.text) + cierra;
    })
    .join("");
  return (PREFIJO_ALINEACION[align] || "") + cuerpo;
}

export function lineasAMarcado(lineas) {
  return lineas.map(serializarLinea).join("\n");
}

// ── Marcado ⇄ HTML del editor ───────────────────────────────────────────────

const escaparHtml = (t) =>
  String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Marcado → HTML para cargar en el editor (el contenido sale de nuestro propio parser). */
export function marcadoAHtml(marcado) {
  return parsearMarcado(marcado)
    .map(({align, runs}) => {
      const estilo = align !== "center" ? ` style="text-align:${align}"` : "";
      const contenido = runs
        .map((r) => {
          let h = escaparHtml(r.text);
          if (r.color) h = `<span style="color:${r.color}">${h}</span>`;
          if (r.u) h = `<u>${h}</u>`;
          if (r.i) h = `<i>${h}</i>`;
          if (r.b) h = `<b>${h}</b>`;
          return h;
        })
        .join("");
      return `<div${estilo}>${contenido || "<br>"}</div>`;
    })
    .join("");
}

function normalizarColor(valor) {
  const v = String(valor || "").trim().toLowerCase();
  if (!v) return null;
  if (COLOR_HEX.test(v)) {
    return v.length === 4 ? `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}` : v;
  }
  const rgb = /^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/.exec(v);
  if (rgb) {
    const h = (n) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, "0");
    return `#${h(rgb[1])}${h(rgb[2])}${h(rgb[3])}`;
  }
  return null;
}

function alineacionDe(el) {
  const a = (el.style?.textAlign || el.getAttribute?.("align") || "").toLowerCase();
  if (a === "left" || a === "start") return "left";
  if (a === "right" || a === "end") return "right";
  if (a === "justify") return "justify";
  if (a === "center") return "center";
  return null;
}

function aplicarEstiloElemento(el, base) {
  const e = {...base};
  const tag = el.tagName;
  if (tag === "B" || tag === "STRONG") e.b = true;
  if (tag === "I" || tag === "EM") e.i = true;
  if (tag === "U") e.u = true;
  if (tag === "FONT" && el.getAttribute("color")) e.color = normalizarColor(el.getAttribute("color"));
  const s = el.style;
  if (s) {
    const peso = String(s.fontWeight || "");
    if (peso === "bold" || peso === "bolder" || (peso && Number(peso) >= 600)) e.b = true;
    else if (peso === "normal" || (peso && Number(peso) <= 500)) e.b = false;
    if (s.fontStyle === "italic") e.i = true;
    else if (s.fontStyle === "normal") e.i = false;
    const deco = `${s.textDecorationLine || ""} ${s.textDecoration || ""}`;
    if (deco.includes("underline")) e.u = true;
    if (s.color) e.color = normalizarColor(s.color);
  }
  return e;
}

const ES_BLOQUE = /^(DIV|P|LI|H[1-6]|BLOCKQUOTE)$/;

/**
 * HTML del editor (contentEditable) → marcado. Entiende lo que genera Chromium:
 * <div> por línea, <br> para líneas vacías, <b>/<i>/<u>, <font color> y estilos en línea.
 * `colorBase` es el color normal del editor: se toma como "sin color" (así el
 * botón "Sin color" puede volver al color por defecto del proyector).
 */
export function htmlAMarcado(raiz, {colorBase} = {}) {
  const lineas = [];
  let alinActual = "center";
  let actual = {align: alinActual, runs: []};
  const cerrarLinea = () => {
    lineas.push(actual);
    actual = {align: alinActual, runs: []};
  };

  const recorrer = (nodo, estilo) => {
    for (const hijo of nodo.childNodes) {
      if (hijo.nodeType === 3) {
        const texto = hijo.nodeValue.replace(/ /g, " ").replace(/[\r\n]+/g, "");
        if (texto) {
          const color = colorBase && estilo.color === colorBase.toLowerCase() ? null : estilo.color;
          actual.runs.push({text: texto, ...estilo, color});
        }
        continue;
      }
      if (hijo.nodeType !== 1) continue;
      if (hijo.tagName === "BR") {
        cerrarLinea();
        continue;
      }
      const estiloHijo = aplicarEstiloElemento(hijo, estilo);
      if (ES_BLOQUE.test(hijo.tagName)) {
        if (actual.runs.length) cerrarLinea();
        const alinPrevia = alinActual;
        alinActual = alineacionDe(hijo) || alinActual;
        actual.align = alinActual;
        const antes = lineas.length;
        recorrer(hijo, estiloHijo);
        if (actual.runs.length || lineas.length === antes) cerrarLinea();
        alinActual = alinPrevia;
        actual.align = alinActual;
      } else {
        recorrer(hijo, estiloHijo);
      }
    }
  };

  recorrer(raiz, nuevoEstilo());
  if (actual.runs.length) cerrarLinea();
  while (lineas.length && !lineas[lineas.length - 1].runs.length) lineas.pop();
  return lineasAMarcado(lineas);
}

/** Texto plano → HTML para el editor (cada línea un <div>, sin formato). */
export function planoAHtml(texto) {
  return marcadoAHtml(escaparMarcado(texto));
}

// ── Estilos para dibujar ────────────────────────────────────────────────────

/**
 * Estilo en línea de un tramo. La negrita usa peso 900 y un contorno fino: la
 * letra del proyector ya es "semi-negrita", que en Arial se ve igual que la
 * negrita, y sin el contorno el botón no cambiaría nada a la vista.
 */
export function estiloDeTramo(r) {
  const estilo = {};
  if (r.b) {
    estilo.fontWeight = 900;
    estilo.WebkitTextStroke = "0.025em currentColor";
  }
  if (r.i) estilo.fontStyle = "italic";
  if (r.u) {
    estilo.textDecoration = "underline";
    estilo.textUnderlineOffset = "0.12em";
  }
  if (r.color) estilo.color = r.color;
  return estilo;
}

/** Corta un texto en palabras conservando el espacio que las separa (para animar palabra por palabra). */
export function palabrasDeTramo(texto) {
  return String(texto).split(/(\s+)/).filter((p) => p !== "");
}
