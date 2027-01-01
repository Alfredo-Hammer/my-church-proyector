// Los overlays de OBS se generan como texto: si su script tiene un error de sintaxis, OBS queda en blanco.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const vm = require("vm");
const {generarObsHtml, generarTercioInferiorHtml} = require(path.join(__dirname, "..", "servidor/obsHtml.js"));

function scriptsDe(html) {
  return [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
}

for (const [nombre, generar] of [["/obs", generarObsHtml], ["/obs/tercio-inferior", generarTercioInferiorHtml]]) {
  test(`el script de ${nombre} compila`, () => {
    const scripts = scriptsDe(generar());
    assert.ok(scripts.length > 0, "debe tener script");
    for (const codigo of scripts) assert.doesNotThrow(() => new vm.Script(codigo));
  });
}

test("las URLs de multimedia del overlay se escapan en los atributos", () => {
  const html = generarObsHtml();
  assert.match(html, /function escA\(/);
  assert.doesNotMatch(html, /src="'\+url\+'"/);
  assert.doesNotMatch(html, /src="'\+src\+'"/);
});
