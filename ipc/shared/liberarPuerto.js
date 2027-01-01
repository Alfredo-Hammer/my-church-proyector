const { execFile } = require("child_process");

// Cierra el proceso que está ESCUCHANDO en un puerto (solo eso). Antes se
// terminaba cualquier proceso con una conexión a ese puerto, y OBS o un
// navegador abiertos contra GloryView podían morir al reiniciar la app.
// Sin shell y sin depender del idioma de netstat ("LISTENING"/"ESCUCHANDO"):
// una línea en escucha tiene dirección remota terminada en ":0".
function liberarPuerto(puerto) {
  const correr = (cmd, args) =>
    new Promise((resolve) => {
      execFile(cmd, args, { windowsHide: true }, (err, stdout) => resolve(String(stdout || "")));
    });
  return (async () => {
    let pids = [];
    if (process.platform === "win32") {
      const salida = await correr("netstat", ["-ano", "-p", "tcp"]);
      for (const linea of salida.split(/\r?\n/)) {
        const c = linea.trim().split(/\s+/);
        if (c.length >= 5 && c[1].endsWith(`:${puerto}`) && c[2].endsWith(":0")) pids.push(c[4]);
      }
    } else {
      pids = (await correr("lsof", ["-ti", `tcp:${puerto}`, "-sTCP:LISTEN"])).split(/\s+/);
    }
    pids = [...new Set(pids)].filter((p) => /^\d+$/.test(p) && Number(p) > 0 && Number(p) !== process.pid);
    for (const pid of pids) {
      if (process.platform === "win32") await correr("taskkill", ["/PID", pid, "/F"]);
      else {
        try {
          process.kill(Number(pid), "SIGKILL");
        } catch {
          // ya terminó
        }
      }
    }
    return pids;
  })();
}

module.exports = { liberarPuerto };
