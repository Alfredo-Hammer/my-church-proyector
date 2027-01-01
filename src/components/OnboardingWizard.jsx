import {useRef, useState} from "react";
import {
  IoArrowForward,
  IoArrowBack,
  IoCheckmarkCircle,
  IoCloudUploadOutline,
  IoClose,
  IoRefresh,
  IoAlertCircleOutline,
  IoSparkles,
} from "react-icons/io5";
import {HIMNARIOS, useHimnario, cambiarHimnario} from "../utils/himnario";

const COLOR_PRESETS = [
  "#6366f1", "#8b5cf6", "#fb923c", "#f59e0b", "#22c55e",
  "#14b8a6", "#3b82f6", "#ec4899", "#ef4444", "#ffffff",
];

const PASOS = ["bienvenida", "iglesia", "himnario", "logo", "apariencia", "pantalla", "listo"];

const inputCls = "gv-input";

export default function OnboardingWizard({onFinish}) {
  const [pasoIdx, setPasoIdx] = useState(0);
  const [nombreIglesia, setNombreIglesia] = useState("");
  const [pastor, setPastor] = useState("");
  const [eslogan, setEslogan] = useState("");
  const [colorPrimario, setColorPrimario] = useState("#6366f1");
  const [logoPreview, setLogoPreview] = useState(null);
  const [dragLogo, setDragLogo] = useState(false);
  const [monitores, setMonitores] = useState(null);
  const [detectando, setDetectando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const fileInputRef = useRef(null);
  const himnario = useHimnario();
  // Solo se lee dentro de finalizar() (un handler), nunca durante el render
  // — un ref evita un re-render de todo el wizard al elegir el archivo.
  const archivoLogoRef = useRef(null);

  const paso = PASOS[pasoIdx];

  const detectarMonitores = async () => {
    setDetectando(true);
    try {
      const info = await window.electron?.obtenerInfoMonitores?.();
      setMonitores(info?.total ? info : {total: 1});
    } catch {
      setMonitores({total: 1});
    } finally {
      setDetectando(false);
    }
  };

  const procesarLogo = (archivo) => {
    if (!archivo?.type?.startsWith("image/")) return;
    archivoLogoRef.current = archivo;
    const r = new FileReader();
    r.onload = (e) => setLogoPreview(e.target.result);
    r.readAsDataURL(archivo);
  };

  // Detectar monitores como reacción directa al clic que entra al paso
  // "pantalla" (no como un useEffect que reacciona al cambio de estado).
  const irAPaso = (i) => {
    const nuevoPaso = PASOS[Math.max(0, Math.min(i, PASOS.length - 1))];
    if (nuevoPaso === "pantalla" && !monitores && !detectando) detectarMonitores();
    setPasoIdx(Math.max(0, Math.min(i, PASOS.length - 1)));
  };
  const siguiente = () => irAPaso(pasoIdx + 1);
  const anterior = () => irAPaso(pasoIdx - 1);

  const finalizar = async (omitido = false) => {
    if (guardando) return;
    setGuardando(true);
    try {
      let logoUrl;
      if (!omitido && archivoLogoRef.current) {
        try {
          const buf = await archivoLogoRef.current.arrayBuffer();
          logoUrl = await window.electron?.guardarLogo?.(new Uint8Array(buf));
        } catch {
          /* si falla el logo, seguimos igual — no es bloqueante */
        }
      }

      const datos = {onboardingCompletado: "true"};
      if (!omitido) {
        if (nombreIglesia.trim()) datos.nombreIglesia = nombreIglesia.trim();
        if (pastor.trim()) datos.pastor = pastor.trim();
        if (eslogan.trim()) datos.eslogan = eslogan.trim();
        datos.colorPrimario = colorPrimario;
        if (logoUrl) datos.logoUrl = logoUrl;
      }

      await window.electron?.guardarConfiguracion?.(datos);
    } catch {
      /* si falla el guardado igual dejamos pasar al usuario a la app */
    } finally {
      setGuardando(false);
      onFinish?.();
    }
  };

  const puedeAvanzar = paso !== "iglesia" || nombreIglesia.trim().length > 0;

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 sm:p-6 bg-gv-fondo">
      <div className="relative w-full max-w-lg bg-gv-panel border border-gv-linea rounded-2xl shadow-2xl overflow-hidden">
        {/* Botón cerrar (omitir todo) */}
        {paso !== "listo" && (
          <button
            type="button"
            onClick={() => finalizar(true)}
            title="Omitir configuración inicial"
            aria-label="Omitir configuración inicial"
            className="absolute top-4 right-4 size-8 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-200 hover:bg-white/5 transition-colors z-10"
          >
            <IoClose />
          </button>
        )}

        {/* Barra de progreso */}
        <div className="flex gap-1.5 px-7 pt-7">
          {PASOS.map((s, i) => (
            <div
              key={s}
              className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                i <= pasoIdx ? "bg-gv-acento" : "bg-white/10"
              }`}
            />
          ))}
        </div>

        <div className="p-7 sm:p-8 min-h-[360px] flex flex-col">
          {/* ── Bienvenida ── */}
          {paso === "bienvenida" && (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-4">
              <div className="size-16 rounded-2xl border border-white/10 bg-white/5 flex items-center justify-center">
                <IoSparkles className="text-2xl text-gv-texto" />
              </div>
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-white mb-2">
                  Bienvenido a GloryView
                </h1>
                <p className="text-sm text-slate-400 max-w-sm mx-auto leading-relaxed">
                  Vamos a dejar todo listo para tu iglesia en un minuto: nombre,
                  logo, colores y la pantalla del proyector.
                </p>
              </div>
            </div>
          )}

          {/* ── Datos de la iglesia ── */}
          {paso === "iglesia" && (
            <div className="flex-1 flex flex-col gap-4">
              <div>
                <h2 className="text-lg font-semibold text-white">Tu iglesia</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Esto aparece en la pantalla de bienvenida del proyector.
                </p>
              </div>
              <div>
                <label htmlFor="onb-nombre" className="block text-xs font-medium text-slate-400 mb-1.5">
                  Nombre de la iglesia
                </label>
                <input
                  id="onb-nombre"
                  type="text"
                  value={nombreIglesia}
                  onChange={(e) => setNombreIglesia(e.target.value)}
                  placeholder="Ej: Casa de Dios"
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="onb-pastor" className="block text-xs font-medium text-slate-400 mb-1.5">
                  Pastor <span className="text-slate-600">(opcional)</span>
                </label>
                <input
                  id="onb-pastor"
                  type="text"
                  value={pastor}
                  onChange={(e) => setPastor(e.target.value)}
                  placeholder="Nombre del pastor"
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="onb-eslogan" className="block text-xs font-medium text-slate-400 mb-1.5">
                  Eslogan <span className="text-slate-600">(opcional)</span>
                </label>
                <input
                  id="onb-eslogan"
                  type="text"
                  value={eslogan}
                  onChange={(e) => setEslogan(e.target.value)}
                  placeholder="Ej: Bienvenidos a la Casa de Dios"
                  className={inputCls}
                />
              </div>
            </div>
          )}

          {/* ── Himnario en miskito ── */}
          {paso === "himnario" && (
            <div className="flex-1 flex flex-col gap-4">
              <div>
                <h2 className="text-lg font-semibold text-white">Himnario de tu iglesia</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Elegí el himnario en miskito que usan. Se muestra solo ese; Vida Cristiana está siempre.
                  Lo podés cambiar después en Configuración.
                </p>
              </div>
              <div role="radiogroup" aria-label="Himnario de tu iglesia" className="flex flex-col gap-2.5">
                {HIMNARIOS.map((h) => {
                  const activo = himnario.id === h.id;
                  return (
                    <button
                      key={h.id}
                      type="button"
                      role="radio"
                      aria-checked={activo}
                      onClick={() => cambiarHimnario(h.id)}
                      className={`flex items-center justify-between gap-3 text-left rounded-xl border px-4 py-3.5 transition-colors ${
                        activo
                          ? "border-gv-acento/60 bg-gv-acento/10"
                          : "border-gv-linea hover:border-gv-linea-fuerte bg-white/[0.03]"
                      }`}
                    >
                      <span>
                        <span className={`block text-sm font-semibold ${activo ? "text-white" : "text-slate-300"}`}>{h.nombre}</span>
                        <span className="block text-[11px] text-slate-500 mt-0.5">{h.himnos.length} himnos en miskito</span>
                      </span>
                      {activo && <IoCheckmarkCircle className="text-gv-texto text-lg shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── Logo ── */}
          {paso === "logo" && (
            <div className="flex-1 flex flex-col gap-4">
              <div>
                <h2 className="text-lg font-semibold text-white">Logo de la iglesia</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Opcional, podés agregarlo más tarde desde Configuración.
                </p>
              </div>
              <button
                type="button"
                onDragOver={(e) => { e.preventDefault(); setDragLogo(true); }}
                onDragLeave={() => setDragLogo(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragLogo(false);
                  const f = e.dataTransfer.files[0];
                  if (f) procesarLogo(f);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`flex-1 min-h-[180px] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-3 cursor-pointer transition-colors ${
                  dragLogo
                    ? "border-gv-acento/70 bg-gv-acento/5"
                    : "border-white/10 hover:border-white/20"
                }`}
              >
                {logoPreview ? (
                  <img
                    src={logoPreview}
                    alt="Logo"
                    className="size-24 rounded-2xl object-contain"
                  />
                ) : (
                  <IoCloudUploadOutline className="text-3xl text-slate-600" />
                )}
                <p className="text-xs text-slate-500 text-center px-6">
                  {logoPreview
                    ? "Logo cargado, hacé clic para cambiarlo"
                    : "Arrastrá una imagen aquí o hacé clic para elegirla"}
                </p>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                aria-label="Subir logo de la iglesia"
                className="hidden"
                onChange={(e) => { if (e.target.files[0]) procesarLogo(e.target.files[0]); }}
              />
            </div>
          )}

          {/* ── Apariencia ── */}
          {paso === "apariencia" && (
            <div className="flex-1 flex flex-col gap-4">
              <div>
                <h2 className="text-lg font-semibold text-white">Color de tu iglesia</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Se usa en el nombre de la pantalla de bienvenida del proyector.
                </p>
              </div>

              <div className="flex gap-1.5 flex-wrap">
                {COLOR_PRESETS.map((c) => (
                  <button
                    type="button"
                    key={c}
                    onClick={() => setColorPrimario(c)}
                    title={c}
                    aria-label={`Elegir color ${c}`}
                    className={`size-9 rounded-xl border-2 transition-all hover:scale-110 ${
                      colorPrimario === c
                        ? "border-white/70 scale-110 shadow"
                        : "border-transparent hover:border-white/25"
                    }`}
                    style={{backgroundColor: c}}
                  />
                ))}
              </div>

              <div className="mt-2 rounded-2xl bg-slate-950 border border-white/[0.06] p-6 flex items-center justify-center">
                <p
                  className="font-black text-2xl text-center"
                  style={{
                    backgroundImage: `linear-gradient(135deg, ${colorPrimario}, #ffffff, ${colorPrimario})`,
                    WebkitBackgroundClip: "text",
                    backgroundClip: "text",
                    color: "transparent",
                  }}
                >
                  {nombreIglesia.trim() || "Casa de Dios"}
                </p>
              </div>
            </div>
          )}

          {/* ── Pantalla del proyector ── */}
          {paso === "pantalla" && (
            <div className="flex-1 flex flex-col gap-4">
              <div>
                <h2 className="text-lg font-semibold text-white">Pantalla del proyector</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Así se va a mostrar lo que proyectás durante el culto.
                </p>
              </div>

              <div className="flex-1 flex flex-col items-center justify-center gap-4 rounded-2xl bg-slate-950 border border-white/[0.06] p-6">
                {detectando ? (
                  <div className="animate-spin rounded-full size-8 border-b-2 border-gv-suave" />
                ) : monitores?.total >= 2 ? (
                  <>
                    <IoCheckmarkCircle className="text-4xl text-emerald-400" />
                    <p className="text-sm text-slate-300 text-center max-w-xs">
                      Detectamos {monitores.total} pantallas: la proyección se
                      abrirá automáticamente a pantalla completa en la segunda.
                    </p>
                  </>
                ) : (
                  <>
                    <IoAlertCircleOutline className="text-4xl text-amber-400" />
                    <p className="text-sm text-slate-300 text-center max-w-xs">
                      Por ahora detectamos solo 1 pantalla. Podés seguir usando
                      GloryView así, el proyector se abre en una ventana que
                      podés mover a un segundo monitor o TV cuando lo conectes.
                    </p>
                  </>
                )}
                <button
                  type="button"
                  onClick={detectarMonitores}
                  disabled={detectando}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700/60 rounded-lg text-xs text-slate-300 transition-colors disabled:opacity-50"
                >
                  <IoRefresh className={detectando ? "animate-spin" : ""} />
                  Detectar de nuevo
                </button>
              </div>
            </div>
          )}

          {/* ── Listo ── */}
          {paso === "listo" && (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-4">
              <div className="size-16 rounded-full border border-white/10 bg-white/5 flex items-center justify-center">
                <IoCheckmarkCircle className="text-3xl text-gv-ok" />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-white mb-1">¡Todo listo!</h1>
                <p className="text-sm text-slate-400 max-w-xs mx-auto leading-relaxed">
                  Configuramos {nombreIglesia.trim() ? `"${nombreIglesia.trim()}"` : "tu iglesia"} en
                  GloryView. Puedes cambiar cualquier cosa después desde Configuración.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* ── Navegación ── */}
        <div className="flex items-center justify-between px-7 sm:px-8 pb-7 sm:pb-8">
          {pasoIdx > 0 && paso !== "listo" ? (
            <button
              type="button"
              onClick={anterior}
              className="flex items-center gap-1.5 px-3 py-2 text-sm text-slate-400 hover:text-white transition-colors"
            >
              <IoArrowBack className="text-xs" /> Atrás
            </button>
          ) : (
            <span />
          )}

          {paso === "listo" ? (
            <button
              type="button"
              onClick={() => finalizar(false)}
              disabled={guardando}
              className="gv-btn gv-btn-primario !h-10 !px-5 !text-sm"
            >
              {guardando ? "Guardando…" : "Empezar a usar GloryView"}
            </button>
          ) : (
            <button
              type="button"
              onClick={siguiente}
              disabled={!puedeAvanzar}
              className="gv-btn gv-btn-primario !h-10 !px-5 !text-sm"
            >
              {paso === "bienvenida" ? "Comenzar" : "Continuar"}
              <IoArrowForward className="text-xs" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
