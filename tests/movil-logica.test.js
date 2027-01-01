// App móvil: qué pasa al tocar Anterior, Siguiente o una tarjeta, y qué dice la
// barra "En pantalla".
const test = require("node:test");
const assert = require("node:assert/strict");
const {normalizarPartes, pasoBiblia, tocarTarjeta} = require("../app-gloryview/src/utils/pasoBiblia.js");
const {describirPantalla} = require("../app-gloryview/src/utils/pantalla.js");

// Registra lo que se le pidió a la compu
function compu({hayParte = false} = {}) {
  const pedidos = [];
  return {
    pedidos,
    moverParte: async (d) => { pedidos.push(["parte", d]); return hayParte; },
    proyectar: async (ver, parte) => { pedidos.push(["proyectar", ver, parte]); },
  };
}
const paso = (c, extra) => pasoBiblia({
  direccion: 1, hayPantalla: true, visto: 16, enVista: 16, totalVersos: 36, ...c, ...extra,
});

test("Siguiente con el versículo dividido pasa de parte y no de versículo", async () => {
  const c = compu({hayParte: true});
  await paso(c);
  assert.deepEqual(c.pedidos, [["parte", 1]]);
});

test("en la última parte, Siguiente y Anterior cambian de versículo (Anterior entra por el final)", async () => {
  const c = compu();
  await paso(c);
  await paso(c, {direccion: -1});
  assert.deepEqual(c.pedidos, [
    ["parte", 1], ["proyectar", 17, undefined],
    ["parte", -1], ["proyectar", 15, "ultima"],
  ]);
});

test("si en pantalla hay otro versículo, no se mueven las partes de ese otro", async () => {
  const c = compu({hayParte: true});
  await paso(c, {visto: 3});
  assert.deepEqual(c.pedidos, [["proyectar", 17, undefined]]);
});

test("no se sale del capítulo", async () => {
  const c = compu();
  await paso(c, {visto: 36, enVista: 36});
  await paso(c, {visto: 1, enVista: 1, direccion: -1});
  assert.deepEqual(c.pedidos.filter((p) => p[0] === "proyectar"), []);
});

const tocar = (c, extra) => tocarTarjeta({
  ver: 16, parte: 3, textos: ["a", "b", "c"], visto: 16, partes: {parte: 1, total: 3},
  proyectorAbierto: true, ...c, ...extra,
});

test("tocar otra parte del versículo que se ve la pasa sin volver a proyectar", async () => {
  const c = compu({hayParte: true});
  await tocar(c);
  assert.deepEqual(c.pedidos, [["parte", 1], ["parte", 1]]);
  await tocar(c, {parte: 1, partes: {parte: 2, total: 3}});
  assert.deepEqual(c.pedidos.at(-1), ["parte", -1]);
});

test("tocar una tarjeta de otro versículo, o con el proyector cerrado, la proyecta", async () => {
  const c = compu();
  await tocar(c, {visto: 10});
  await tocar(c, {proyectorAbierto: false});
  await tocar(c, {visto: 0, partes: {parte: 1, total: 1}, parte: 1});
  assert.deepEqual(c.pedidos, [["proyectar", 16, 3], ["proyectar", 16, 3], ["proyectar", 16, 1]]);
});

test("las partes que informa la compu se entienden, también si es una versión vieja", () => {
  assert.deepEqual(normalizarPartes({parte: 2, total: 3, texto: "", textos: ["a", "b", "c"]}),
    {parte: 2, total: 3, texto: "b", referencia: "", textos: ["a", "b", "c"]});
  assert.deepEqual(normalizarPartes({parte: 9, total: 2}), {parte: 2, total: 2, texto: "", referencia: "", textos: []});
  assert.deepEqual(normalizarPartes(null), {parte: 1, total: 1, texto: "", referencia: "", textos: []});
});

test("la barra «En pantalla» dice qué se ve", () => {
  const una = {parte: 1, total: 1, texto: ""};
  const biblia = {tipo: "biblia", origen: "biblia", titulo: "Juan", numero: "3:16", parrafo: "Porque…"};
  assert.equal(describirPantalla(biblia, {parte: 1, total: 2, texto: "Porque"}).parte, "parte 1/2");
  assert.equal(describirPantalla(biblia, una).parte, "");
  assert.equal(describirPantalla({tipo: "himno", numero: "7", titulo: "Santo", parrafo: "<b>Santo</b>"}, una).texto, "Santo");
  assert.equal(describirPantalla({tipo: "vacio"}, una).tipo, "Pantalla limpia");
  assert.equal(describirPantalla({...biblia, proyectorAbierto: false}, una).tipo, "Proyector cerrado");
});
