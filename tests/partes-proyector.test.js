// Modo lejos: lo que la app móvil lee en /api/proyector/partes.
const test = require("node:test");
const assert = require("node:assert");
const partes = require("../ipc/partesProyector");

test("guarda parte, total, texto y referencia de lo que muestra el proyector", () => {
  partes.fijarPartes({ parte: 2, total: 3, texto: "ni lo alto", referencia: "Romanos 8:39" });
  assert.deepStrictEqual(partes.obtenerPartes(), {
    parte: 2, total: 3, texto: "ni lo alto", referencia: "Romanos 8:39", textos: [],
  });
});

test("corrige valores fuera de rango y tipos raros", () => {
  partes.fijarPartes({ parte: 9, total: 2, texto: { a: 1 }, referencia: "x".repeat(5000) });
  const e = partes.obtenerPartes();
  assert.strictEqual(e.parte, 2);
  assert.strictEqual(e.texto, "");
  assert.strictEqual(e.referencia.length, 2000);
});

test("al proyectar algo nuevo se vuelve a 1/1 sin texto viejo", () => {
  partes.fijarPartes({ parte: 2, total: 2, texto: "viejo", referencia: "Juan 3:16" });
  partes.reiniciarPartes();
  assert.deepStrictEqual(partes.obtenerPartes(), { parte: 1, total: 1, texto: "", referencia: "", textos: [] });
});

test("guarda el texto de todas las partes, para mostrarlas en el celular", () => {
  partes.fijarPartes({ parte: 1, total: 2, texto: "uno", textos: ["uno", "dos"] });
  assert.deepStrictEqual(partes.obtenerPartes().textos, ["uno", "dos"]);
  partes.fijarPartes({ parte: 1, total: 2, textos: "no es una lista" });
  assert.deepStrictEqual(partes.obtenerPartes().textos, []);
  partes.reiniciarPartes();
});

test("preguntar cómo se dividiría: valida el pedido y da null con el proyector cerrado", async () => {
  let ruta;
  const app = { get() {}, post(r, fn) { if (r === "/api/proyector/dividir") ruta = fn; } };
  require("../servidor/rutas/proyector")(app, {});
  const pedir = async (body) => {
    const salida = { codigo: 200 };
    const res = { status(c) { salida.codigo = c; return this; }, json(j) { salida.json = j; return this; } };
    await ruta({ body }, res);
    return salida;
  };
  assert.strictEqual((await pedir({ textos: "no" })).codigo, 400);
  assert.strictEqual((await pedir({ textos: Array(21).fill("a") })).codigo, 400);
  assert.deepStrictEqual((await pedir({ textos: ["uno"] })).json, { ok: true, partes: null });
});

test("del número de parte que manda el celular solo pasan 'ultima' o un entero positivo", () => {
  let ruta;
  const app = { get() {}, post(r, fn) { if (r === "/api/control/biblia/proyectar") ruta = fn; } };
  const enviados = [];
  const mainWindow = { isDestroyed: () => false, webContents: { send: (canal, datos) => enviados.push(datos.parteInicial) } };
  require("../servidor/rutas/proyector")(app, { mainWindow });
  const res = { status() { return this; }, json() { return this; } };
  for (const parteInicial of [2, "ultima", 0, -1, 1.5, "2", { a: 1 }]) {
    ruta({ body: { libroId: "juan", capitulo: 3, versiculo: 16, parteInicial } }, res);
  }
  assert.deepStrictEqual(enviados, [2, "ultima", undefined, undefined, undefined, undefined, undefined]);
});
