import {useEffect, useMemo, useState} from "react";
import {
  FaServer, FaCopy, FaCheck, FaWifi, FaVideo,
  FaCircle, FaDesktop, FaPhotoVideo, FaIdCard,
} from "react-icons/fa";
import {IoRefresh} from "react-icons/io5";

const getBaseURL = () => "http://localhost:3001";

function CopyBtn({texto}) {
  const [ok, setOk] = useState(false);
  const copiar = () => {
    navigator.clipboard?.writeText(texto).then(() => {
      setOk(true);
      setTimeout(() => setOk(false), 2000);
    });
  };
  return (
    <button type="button" onClick={copiar} title="Copiar" aria-label="Copiar" className="gv-btn-icono">
      {ok ? <FaCheck className="text-xs text-gv-ok" /> : <FaCopy className="text-xs" />}
    </button>
  );
}

function UrlRow({label, url, mono = true}) {
  return (
    <div className="flex items-center gap-3 border-b border-white/[0.05] py-2 last:border-0">
      <span className="gv-etiqueta w-24 shrink-0">{label}</span>
      <span className={`flex-1 break-all text-xs ${mono ? "font-mono text-gv-texto" : "text-gv-suave"}`}>{url}</span>
      <CopyBtn texto={url} />
    </div>
  );
}

// Una de las direcciones del overlay para OBS: etiqueta, explicación y copiar.
function OverlayUrl({icono: Icono, etiqueta, descripcion, url, urlEjemplo}) {
  return (
    <div>
      <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="gv-chip">
          {Icono && <Icono className="text-[9px]" />} {etiqueta}
        </span>
        <p className="gv-ayuda">{descripcion}</p>
      </div>
      <div className="flex items-center gap-2">
        <p className="gv-codigo flex-1">{url || urlEjemplo}</p>
        {url && <CopyBtn texto={url} />}
      </div>
    </div>
  );
}

const PASOS_OBS = [
  {
    n: "1",
    titulo: "Agregar fuente",
    desc: "En OBS, en el panel Fuentes haz clic en el botón + y selecciona",
    tag: "Browser Source",
  },
  {
    n: "2",
    titulo: "Pegar la URL",
    desc: "En el campo URL pega la dirección del overlay y configura la resolución",
    tag: "1920 × 1080",
  },
  {
    n: "3",
    titulo: "Opciones recomendadas",
    desc: "Activa la opción de apagar la fuente cuando no esté visible para ahorrar recursos",
    tag: "Shutdown when not visible",
  },
  {
    n: "4",
    titulo: "¡Listo!",
    desc: "El overlay detecta automáticamente el contenido proyectado y lo muestra en OBS",
    tag: "Sin configuración extra",
  },
];

export default function Servidor() {
  const [estado, setEstado] = useState({status: "idle", info: null, error: null});

  const cargar = async () => {
    setEstado({status: "loading", info: null, error: null});
    try {
      const res = await fetch(`${getBaseURL()}/api/connection-info`, {headers: {Accept: "application/json"}});
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) throw new Error(json?.error || `HTTP ${res.status}`);
      setEstado({status: "success", info: json, error: null});
    } catch (e) {
      setEstado({status: "error", info: null, error: e?.message || "No se pudo conectar al servidor."});
    }
  };

  useEffect(() => {cargar();}, []);

  const preferredUrl = useMemo(() => estado.info?.preferredUrl || "", [estado.info]);
  const obsUrl = preferredUrl ? `${preferredUrl}/obs` : "";
  const tercioInferiorUrl = preferredUrl ? `${preferredUrl}/obs/tercio-inferior` : "";

  const online = estado.status === "success";
  const cargando = estado.status === "loading";

  return (
    <div className="flex h-full flex-col overflow-hidden bg-gv-fondo text-gv-texto">
      {/* Encabezado de página */}
      <div className="flex shrink-0 items-center gap-2 border-b border-gv-linea bg-gv-panel/50 px-4 py-2.5">
        <FaServer className="shrink-0 text-sm text-teal-400" />
        <span className="text-sm font-semibold text-white">Servidor</span>
        <span className="hidden text-xs text-gv-tenue sm:inline">Integración OBS y acceso remoto</span>
        <div className="ml-auto flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-gv-suave">
            <FaCircle
              className={`text-[7px] ${online ? "text-gv-ok" : cargando ? "text-gv-tenue" : "text-gv-error"}`}
            />
            {online ? "Servidor activo" : cargando ? "Conectando…" : "Sin conexión"}
          </div>
          <button type="button" onClick={cargar} className="gv-btn gv-btn-suave">
            <IoRefresh className={cargando ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Actualizar</span>
          </button>
        </div>
      </div>

      {/* Contenido */}
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {cargando && (
          <div className="flex items-center justify-center py-16">
            <div className="flex flex-col items-center gap-3">
              <div className="size-8 animate-spin rounded-full border-b-2 border-gv-suave" />
              <p className="text-sm text-gv-tenue">Cargando información del servidor…</p>
            </div>
          </div>
        )}

        {estado.status === "error" && (
          <div className="mx-auto mb-3 max-w-5xl rounded-xl border border-gv-error/30 bg-gv-error/10 p-4 text-sm text-gv-error">
            {estado.error}
          </div>
        )}

        <div className="mx-auto flex max-w-5xl flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Información del servidor */}
            <div className="gv-card">
              <div className="gv-card-titulo mb-3">
                <span className="gv-icono-caja"><FaWifi className="text-sm" /></span>
                Información del servidor
              </div>

              {online ? (
                <div>
                  <UrlRow label="URL principal" url={preferredUrl} />
                  {Array.isArray(estado.info?.urls) &&
                    estado.info.urls.filter((u) => u !== preferredUrl).map((u) => (
                      <UrlRow key={u} label="URL alternativa" url={u} />
                    ))}
                  <UrlRow label="Puerto" url="3001" mono={false} />
                </div>
              ) : (
                <p className="text-xs text-gv-tenue">
                  El servidor corre en el puerto <span className="font-mono text-gv-suave">3001</span> de este equipo.
                  Inicia la app y presiona Actualizar.
                </p>
              )}

              <p className="gv-ayuda mt-3 flex items-center gap-1.5">
                <FaWifi className="text-[9px]" />
                El PC y los dispositivos deben estar en la misma red Wi-Fi.
              </p>
            </div>

            {/* Overlays para OBS */}
            <div className="gv-card">
              <div className="gv-card-titulo mb-3">
                <span className="gv-icono-caja"><FaVideo className="text-sm" /></span>
                <div>
                  <p className="leading-none">Overlay para OBS</p>
                  <p className="gv-ayuda mt-1 font-normal">Superposición en tiempo real</p>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <OverlayUrl
                  etiqueta="Con fondo"
                  descripcion="Muestra el fondo activo del proyector"
                  url={obsUrl}
                  urlEjemplo="http://[IP]:3001/obs"
                />
                <OverlayUrl
                  etiqueta="Solo texto"
                  descripcion="Transparente: para superponer sobre la cámara"
                  url={obsUrl && `${obsUrl}?solo-texto=1`}
                  urlEjemplo="http://[IP]:3001/obs?solo-texto=1"
                />
                <OverlayUrl
                  icono={FaPhotoVideo}
                  etiqueta="Multimedia"
                  descripcion="Solo imágenes y videos proyectados"
                  url={obsUrl && `${obsUrl}?solo-multimedia=1`}
                  urlEjemplo="http://[IP]:3001/obs?solo-multimedia=1"
                />
                <OverlayUrl
                  icono={FaIdCard}
                  etiqueta="Tercio inferior"
                  descripcion="Agrégala como fuente aparte; se controla desde su propia página"
                  url={tercioInferiorUrl}
                  urlEjemplo="http://[IP]:3001/obs/tercio-inferior"
                />
              </div>

              <ul className="gv-ayuda mt-4 space-y-0.5 rounded-lg bg-white/[0.03] p-3">
                <li>· Se actualiza cada 800 ms; el fondo cambia automáticamente</li>
                <li>· La referencia (libro · capítulo:versículo) aparece sobre el texto</li>
                <li>· «Con fondo» también muestra imágenes y videos proyectados a pantalla completa</li>
              </ul>
            </div>
          </div>

          {/* Instrucciones OBS */}
          <div className="gv-card">
            <div className="gv-card-titulo mb-4">
              <span className="gv-icono-caja"><FaDesktop className="text-sm" /></span>
              Cómo configurar OBS Studio
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {PASOS_OBS.map(({n, titulo, desc, tag}) => (
                <div key={n} className="flex flex-col gap-2 rounded-xl bg-white/[0.03] p-3">
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-xs font-semibold text-gv-suave">
                    {n}
                  </div>
                  <p className="text-xs font-semibold leading-tight text-gv-texto">{titulo}</p>
                  <p className="gv-ayuda flex-1">{desc}</p>
                  <span className="self-start rounded bg-white/5 px-2 py-0.5 font-mono text-[10px] text-gv-suave">{tag}</span>
                </div>
              ))}
            </div>

            <p className="gv-ayuda mt-4 rounded-lg bg-white/[0.03] p-3">
              <span className="font-medium text-gv-texto">Consejo:</span>{" "}
              Coloca el Browser Source como capa superior en OBS, con el proyector de video o la cámara debajo.
              El fondo transparente del overlay permite verlo superpuesto sin ocultar otras fuentes.
            </p>
          </div>

          {/* Solución de problemas */}
          <div className="gv-card">
            <p className="mb-3 text-xs font-semibold text-gv-suave">Solución de problemas</p>
            <div className="gv-ayuda grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2">
              <p>· PC y dispositivos en la misma red Wi-Fi (no datos móviles).</p>
              <p>· Sin VPN activa en ninguno de los dispositivos.</p>
              <p>· En Windows: permite GloryView en el Firewall (puerto 3001).</p>
              <p>· OBS en la misma red o en el mismo PC que GloryView.</p>
              <p>· Si cambiaste de red, presiona Actualizar para refrescar las IPs.</p>
              <p>· El servidor arranca automáticamente con la app; no necesita configuración.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
