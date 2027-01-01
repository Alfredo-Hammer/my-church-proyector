// liberarPuerto cierra solo al que ESCUCHA en el puerto, nunca a un proceso que solo está conectado.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const {spawn} = require("child_process");
const {liberarPuerto} = require(path.join(__dirname, "..", "ipc/shared/liberarPuerto.js"));

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const env = {...process.env, ELECTRON_RUN_AS_NODE: "1"};

test("liberarPuerto mata al que escucha pero no al que solo está conectado", async () => {
  const escucha = spawn(
    process.execPath,
    [
      "-e",
      `require("net").createServer((s) => s.on("error", () => {})).listen(0, "127.0.0.1", function () {
         console.log(this.address().port);
       });`,
    ],
    {env, stdio: ["ignore", "pipe", "inherit"]},
  );
  const puerto = await new Promise((resolve) => escucha.stdout.once("data", (d) => resolve(Number(String(d).trim()))));

  const conectado = spawn(
    process.execPath,
    [
      "-e",
      `const s = require("net").connect(${puerto}, "127.0.0.1"); s.on("error", () => {}); setInterval(() => {}, 1000);`,
    ],
    {env, stdio: "ignore"},
  );
  await esperar(500);

  const pids = await liberarPuerto(puerto);
  await esperar(300);

  assert.deepEqual(pids, [String(escucha.pid)]);
  assert.equal(escucha.exitCode !== null || escucha.signalCode !== null, true, "el que escucha debía morir");
  assert.equal(conectado.exitCode === null && conectado.signalCode === null, true, "el conectado NO debía morir");
  conectado.kill("SIGKILL");
});
