import {describe, expect, it} from "vitest";
import {
  aPlano,
  escaparMarcado,
  formatoValido,
  htmlAMarcado,
  marcadoAHtml,
  parsearMarcado,
  planoAHtml,
  tieneFormato,
} from "./textoRico";

const desdeHtml = (html) => {
  const div = document.createElement("div");
  div.innerHTML = html;
  return htmlAMarcado(div);
};

describe("marcado → líneas y texto plano", () => {
  it("separa líneas, estilos y alineación", () => {
    const l = parsearMarcado("[:l][b]Santo[/b], santo\n[i]cursiva[/i] y [c=#ff0000]rojo[/c]");
    expect(l[0].align).toBe("left");
    expect(l[0].runs[0]).toMatchObject({text: "Santo", b: true});
    expect(l[0].runs[1]).toMatchObject({text: ", santo", b: false});
    expect(l[1].align).toBe("center");
    expect(l[1].runs.map((r) => r.text)).toEqual(["cursiva", " y ", "rojo"]);
    expect(l[1].runs[2].color).toBe("#ff0000");
  });

  it("el texto plano es el mismo sin las etiquetas", () => {
    expect(aPlano("[:r][b]Gloria[/b] a Dios\n\n[u]Aleluya[/u]")).toBe("Gloria a Dios\n\nAleluya");
  });

  it("los corchetes y barras del texto se escapan y vuelven iguales", () => {
    const original = "coro [x2] \\ fin";
    expect(aPlano(escaparMarcado(original))).toBe(original);
    expect(tieneFormato(escaparMarcado(original))).toBe(false);
  });

  it("ignora etiquetas desconocidas y colores inválidos (sin romper)", () => {
    // lo que no es una etiqueta válida queda como texto, sin efecto
    expect(aPlano("[x]hola[/x] [c=rojo]a[/c]")).toBe("[x]hola[/x] [c=rojo]a");
    expect(parsearMarcado("[c=javascript:1]a[/c]")[0].runs[0].color).toBeNull();
  });

  it("un formato sin cerrar no se pasa a la línea siguiente", () => {
    const l = parsearMarcado("[b]abierta\nnormal");
    expect(l[1].runs[0].b).toBe(false);
  });

  it("tieneFormato distingue texto normal de texto con formato", () => {
    expect(tieneFormato("solo texto\ncentrado")).toBe(false);
    expect(tieneFormato("[b]x[/b]")).toBe(true);
    expect(tieneFormato("[:j]x")).toBe(true);
  });

  it("formatoValido exige que coincida con el texto plano", () => {
    expect(formatoValido("[b]hola[/b]", "hola")).toBe(true);
    expect(formatoValido("[b]hola[/b]", "adiós")).toBe(false);
    expect(formatoValido("", "hola")).toBe(false);
  });
});

describe("editor (HTML) ⇄ marcado", () => {
  it("ida y vuelta conserva texto, estilos y alineación", () => {
    const marcado = "[:l][b]Uno[/b] dos\n\n[c=#38bdf8][i]tres[/i][/c]\n[:r][u]cuatro[/u]";
    expect(desdeHtml(marcadoAHtml(marcado))).toBe(marcado);
  });

  it("entiende lo que genera Chromium al escribir y dar Enter", () => {
    // primera línea suelta, luego un <div> por línea y una línea vacía
    expect(desdeHtml("Primera<div>Segunda</div><div><br></div><div>Tercera</div>")).toBe("Primera\nSegunda\n\nTercera");
  });

  it("lee negrita, cursiva, subrayado y color de etiquetas y estilos en línea", () => {
    expect(desdeHtml("<b>a</b><strong>b</strong><i>c</i><u>d</u>")).toBe("[b]ab[/b][i]c[/i][u]d[/u]");
    expect(desdeHtml('<span style="font-weight: bold; color: rgb(248, 113, 113)">x</span>')).toBe("[c=#f87171][b]x[/b][/c]");
    expect(desdeHtml('<font color="#ff0">y</font>')).toBe("[c=#ffff00]y[/c]");
  });

  it("lee la alineación por línea", () => {
    expect(desdeHtml('<div style="text-align: left">a</div><div style="text-align: center">b</div><div align="right">c</div>')).toBe(
      "[:l]a\nb\n[:r]c",
    );
  });

  it("quita las líneas vacías del final y los espacios duros", () => {
    expect(desdeHtml("hola mundo<div><br></div><div><br></div>")).toBe("hola mundo");
  });

  it("un texto plano cargado en el editor vuelve idéntico", () => {
    const plano = "Santo [x2]\n\nGloria \\ fin";
    expect(aPlano(desdeHtml(planoAHtml(plano)))).toBe(plano);
  });

  it("el HTML del editor se arma con el texto escapado", () => {
    expect(marcadoAHtml("<img src=x onerror=alert(1)>")).toBe("<div>&lt;img src=x onerror=alert(1)&gt;</div>");
  });
});

describe("overlay de OBS (copia del lector en servidor/obsHtml.js)", () => {
  // eslint-disable-next-line no-undef
  const {ricoMarcado} = require("../../servidor/obsHtml.js");
  const muestras = [
    "Santo, santo",
    "[:l][b]Santo[/b], santo\n[i]cursiva[/i] y [c=#ff0000]rojo[/c]",
    "[u]sub[/u][:r]x\n\n[:j]fin",
    "coro \\[x2\\] \\\\ listo",
    "[b]Gl[/b]oria\n[c=javascript:1]a[/c] [x]b[/x]",
  ];

  it("lee el mismo texto plano que la app", () => {
    for (const m of muestras) expect(ricoMarcado(m).plano).toBe(aPlano(m));
  });

  it("escapa el HTML y aplica estilos y alineación", () => {
    const r = ricoMarcado("[:r][b]<img src=x onerror=alert(1)>[/b]");
    expect(r.html).not.toContain("<img");
    expect(r.html).toContain("&lt;img");
    expect(r.html).toContain("text-align:right");
    expect(r.html).toContain("font-weight:900");
  });

  it("un color inválido se queda como texto y nunca entra a un estilo", () => {
    const html = ricoMarcado("[c=red;background:url(x)]a[/c]").html;
    expect(html).not.toMatch(/style="[^"]*background/);
    expect(html).toContain("[c=red;background:url(x)]a"); // visible como texto, sin efecto
  });
});
