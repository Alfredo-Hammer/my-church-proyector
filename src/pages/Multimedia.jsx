import React, {useState, useEffect, useRef} from "react";
import {useMediaPlayer} from "../contexts/MediaPlayerContext";
import {
  FaUpload,
  FaPlay,
  FaPause,
  FaStop,
  FaVolumeUp,
  FaVideoSlash,
  FaMusic,
  FaImage,
  FaTrash,
  FaExpand,
  FaFolder,
  FaStar,
  FaRegStar,
  FaCheckCircle,
  FaExclamationTriangle,
  FaTimes,
  FaTimesCircle,
  FaInfoCircle,
  FaLink,
  FaSearch,
  FaFilter,
  FaTh,
  FaList,
  FaSync,
  FaEye,
  FaCopy,
  FaYoutube,
  FaStepBackward,
  FaStepForward,
  FaListUl,
} from "react-icons/fa";

// Los avisos llevan nombres de archivo, títulos y errores escritos por el usuario
// o por servicios externos: se escapa todo y solo se permiten las etiquetas de
// formato que usan los propios mensajes (<strong> y saltos de línea).
const mensajeSeguro = (mensaje) =>
  String(mensaje ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/&lt;(\/?)strong&gt;/gi, "<$1strong>")
    .replace(/&lt;br\s*\/?&gt;/gi, "<br/>");

const Interruptor = ({activo, onChange, etiqueta, descripcion}) => (
  <button
    type="button"
    role="switch"
    aria-checked={activo}
    onClick={() => onChange(!activo)}
    className="flex items-center gap-3 text-left"
  >
    <span
      className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors ${
        activo ? "bg-teal-500" : "bg-slate-700"
      }`}
    >
      <span
        className={`absolute top-0.5 size-4 rounded-full bg-white shadow transition-all ${
          activo ? "left-[18px]" : "left-0.5"
        }`}
      />
    </span>
    <span className="min-w-0">
      <span className="block text-sm leading-tight text-slate-100">{etiqueta}</span>
      {descripcion && (
        <span className="block text-[11px] leading-tight text-slate-500">{descripcion}</span>
      )}
    </span>
  </button>
);

const NotificationItem = ({notification}) => {
  const getIcon = () => {
    switch (notification.type) {
      case "success":
        return <FaCheckCircle className="text-green-400" />;
      case "error":
        return <FaTimesCircle className="text-red-400" />;
      case "warning":
        return <FaExclamationTriangle className="text-yellow-400" />;
      default:
        return <FaInfoCircle className="text-blue-400" />;
    }
  };

  const getBgColor = () => {
    switch (notification.type) {
      case "success":
        return "bg-green-900/90 border-green-500/50";
      case "error":
        return "bg-red-900/90 border-red-500/50";
      case "warning":
        return "bg-yellow-900/90 border-yellow-500/50";
      default:
        return "bg-blue-900/90 border-blue-500/50";
    }
  };

  return (
    <div
      className={`${getBgColor()} backdrop-blur-sm border rounded-lg p-4 shadow-lg`}
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 mt-0.5">{getIcon()}</div>
        <div className="flex-1 min-w-0">
          <div
            className="text-sm text-white"
            dangerouslySetInnerHTML={{__html: mensajeSeguro(notification.message)}}
          />
        </div>
      </div>
    </div>
  );
};

const Multimedia = () => {
  // ✨ FUNCIÓN PARA OBTENER LA URL BASE CORRECTA
  const getBaseURL = () => {
    // En producción, el servidor Express siempre está en localhost:3001
    // Esto funciona porque main.js inicia el servidor antes de cargar la UI
    return "http://localhost:3001";
  };

  const encodePathSegments = (rawPath) => {
    const pathStr = String(rawPath || "");
    if (!pathStr) return "";
    return pathStr
      .split("/")
      .map((seg) => encodeURIComponent(seg))
      .join("/");
  };

  const guessContentTypeFromUrl = (rawUrl) => {
    const urlStr = String(rawUrl || "").toLowerCase();
    if (urlStr.includes(".mp3") || urlStr.endsWith("mp3")) return "audio/mpeg";
    if (urlStr.includes(".wav") || urlStr.endsWith("wav")) return "audio/wav";
    if (urlStr.includes(".webm") || urlStr.endsWith("webm"))
      return "video/webm";
    if (
      urlStr.includes(".mp4") ||
      urlStr.endsWith("mp4") ||
      urlStr.includes(".m4v") ||
      urlStr.endsWith("m4v")
    ) {
      return "video/mp4";
    }
    if (urlStr.includes(".png") || urlStr.endsWith("png")) return "image/png";
    if (
      urlStr.includes(".jpg") ||
      urlStr.endsWith("jpg") ||
      urlStr.includes(".jpeg") ||
      urlStr.endsWith("jpeg")
    ) {
      return "image/jpeg";
    }
    return null;
  };

  const isProbablyNetworkError = (error) => {
    const name = String(error?.name || "");
    const message = String(error?.message || "");
    // En Chromium/Electron los fallos de red suelen ser TypeError("Failed to fetch")
    // o mensajes tipo NetworkError / ERR_*
    return (
      name === "TypeError" ||
      /Failed to fetch/i.test(message) ||
      /NetworkError/i.test(message) ||
      /ERR_/i.test(message)
    );
  };

  // ✨ Usar el reproductor global del contexto
  const {
    currentMedia,
    lastPlayedMedia,
    isPlaying,
    volume,
    setVolume,
    currentTime,
    duration,
    seek,
    playMedia: playMediaGlobal,
    togglePlayPause,
    stop: stopGlobal,
    setProyectingMedia,
    autoAvanzar,
    setAutoAvanzar,
    repetirLista,
    setRepetirLista,
    setLista,
    registrarMotor,
    avanzar,
  } = useMediaPlayer();

  // Estados principales
  const [mediaFiles, setMediaFiles] = useState([]);
  const [loading, setLoading] = useState(false);

  // Estados para URLs e historial
  const [urlInput, setUrlInput] = useState("");
  const [urlTitle, setUrlTitle] = useState("");
  const [urlHistory, setUrlHistory] = useState([]);
  const [showUrlModal, setShowUrlModal] = useState(false);

  // Estados para UI
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [viewMode, setViewMode] = useState("list");
  const [notifications, setNotifications] = useState([]);

  // Estado de conectividad a internet
  const [hayInternet, setHayInternet] = useState(navigator.onLine);

  // ✨ VERIFICAR Y CONFIGURAR ELECTRON API AL INICIO
  useEffect(() => {
    console.log("🔌 [Multimedia] Verificando conexión con Electron...");

    // Verificar métodos disponibles
    const metodosDisponibles = {
      obtenerMultimedia:
        !!window.electron?.obtenerMultimedia ||
        !!window.electronAPI?.obtenerMultimedia,
      proyectarMultimedia:
        !!window.electron?.proyectarMultimedia ||
        !!window.electronAPI?.proyectarMultimedia,
      limpiarProyector:
        !!window.electron?.limpiarProyector ||
        !!window.electronAPI?.limpiarProyector,
      incrementarReproducido:
        !!window.electron?.incrementarReproducido ||
        !!window.electronAPI?.incrementarReproducido,
    };

    console.log("📋 [Multimedia] Métodos IPC disponibles:", metodosDisponibles);

    if (!metodosDisponibles.proyectarMultimedia) {
      showError(
        "⚠️ Funciones de proyección no disponibles. Verifica la conexión con Electron.",
      );
    }

    // Cargar historial de URLs desde localStorage (solo historial, accesos rápidos vienen de DB)
    const savedHistory =
      localStorage.getItem("multimedia-url-history:v1") ||
      localStorage.getItem("multimedia-url-history");
    if (savedHistory) {
      try { setUrlHistory(JSON.parse(savedHistory)); } catch { /* ignore */ }
    }
    // Limpiar claves legadas de quick links (ya no se usan, la DB es la fuente de verdad)
    localStorage.removeItem("multimedia-quick-links");
    localStorage.removeItem("multimedia-quick-links:v1");

    loadMediaFromDB();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Monitorear conectividad a internet
  useEffect(() => {
    const handleOnline = () => {
      setHayInternet(true);
      showSuccess("✅ Conexión a Internet restaurada", 3000);
    };

    const handleOffline = () => {
      setHayInternet(false);
      showWarning(
        "⚠️ Sin conexión a Internet. Contenido en línea (YouTube) no disponible.",
        5000,
      );
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ✨ FUNCIONES MEJORADAS PARA NOTIFICACIONES
  const addNotification = (message, type = "info", duration = 5000) => {
    const id = Date.now() + Math.random();
    const notification = {id, message, type, duration};
    setNotifications((prev) => [...prev, notification]);
    setTimeout(() => removeNotification(id), duration);
    return id;
  };

  const removeNotification = (id) => {
    setNotifications((prev) => prev.filter((notif) => notif.id !== id));
  };

  const showSuccess = (message, duration = 3000) =>
    addNotification(message, "success", duration);
  const showWarning = (message, duration = 4000) =>
    addNotification(message, "warning", duration);
  const showError = (message, duration = 5000) =>
    addNotification(message, "error", duration);
  const showInfo = (message, duration = 4000) =>
    addNotification(message, "info", duration);

  // ✨ FUNCIÓN DE VERIFICACIÓN Y CORRECCIÓN DE URL
  const verificarYCorregirUrl = async (url) => {
    try {
      const response = await fetch(url, {method: "HEAD"});
      if (response.ok) {
        return url;
      }
    } catch (error) {
      console.warn(
        "⚠️ [Multimedia] URL principal falló, intentando corrección:",
        error,
      );
    }

    // Si falla, intentar con el endpoint de corrección
    const ultimoSegmento = String(url || "")
      .split("/")
      .pop();
    const sinQuery = String(ultimoSegmento || "")
      .split("?")[0]
      .split("#")[0];
    let nombreArchivoEncoded = "";
    try {
      nombreArchivoEncoded = encodeURIComponent(decodeURIComponent(sinQuery));
    } catch {
      nombreArchivoEncoded = encodeURIComponent(sinQuery);
    }

    const urlCorregida = `${getBaseURL()}/multimedia-fixed/${nombreArchivoEncoded}`;

    try {
      const response = await fetch(urlCorregida, {method: "HEAD"});
      if (response.ok) {
        console.log("✅ [Multimedia] URL corregida exitosa:", urlCorregida);
        return urlCorregida;
      }
    } catch (error) {
      console.error("❌ [Multimedia] Falló también la URL corregida:", error);
    }

    return url; // Devolver la original si todo falla
  };

  // ✨ FUNCIÓN DE VALIDACIÓN COMPLETA DE MULTIMEDIA
  const validarMultimediaAntes = async (media) => {
    console.log("🔍 [Validación] ========== INICIO VALIDACIÓN ==========");
    console.log(
      "🔍 [Validación] Validando multimedia antes de reproducir:",
      media,
    );

    try {
      // 1. Verificar que tenemos datos básicos
      if (!media) {
        console.error("❌ [Validación] No se proporcionó objeto multimedia");
        throw new Error("No se proporcionó objeto multimedia");
      }

      if (!media.nombre && !media.url && !media.ruta_archivo) {
        console.error("❌ [Validación] Multimedia sin nombre, URL o ruta");
        throw new Error("Multimedia sin nombre, URL o ruta de archivo");
      }

      // 2. Construir URL como lo haríamos normalmente
      let mediaUrl;

      if (
        media.url &&
        (media.url.startsWith("http://") || media.url.startsWith("https://"))
      ) {
        mediaUrl = media.url;
        console.log("✅ [Validación] URL detectada directamente:", mediaUrl);
      } else if (media.url) {
        const urlLimpia = media.url.replace(/^\/+/, "");
        if (urlLimpia.startsWith("multimedia/")) {
          mediaUrl = `${getBaseURL()}/${encodePathSegments(urlLimpia)}`;
        } else {
          mediaUrl = `${getBaseURL()}/multimedia/${encodePathSegments(urlLimpia)}`;
        }
      } else if (media.ruta_archivo) {
        if (
          media.ruta_archivo.startsWith("http://") ||
          media.ruta_archivo.startsWith("https://")
        ) {
          mediaUrl = media.ruta_archivo;
        } else {
          const archivoLimpio = media.ruta_archivo.replace(/^.*[\\/]/, "");
          if (media.ruta_archivo.includes("/multimedia/")) {
            const parteDespuesMultimedia =
              media.ruta_archivo.split("/multimedia/")[1];
            mediaUrl = `${getBaseURL()}/multimedia/${encodePathSegments(parteDespuesMultimedia)}`;
          } else {
            mediaUrl = `${getBaseURL()}/multimedia/${encodeURIComponent(archivoLimpio)}`;
          }
        }
      } else if (media.nombre) {
        mediaUrl = `${getBaseURL()}/multimedia/${encodeURIComponent(media.nombre)}`;
      } else {
        throw new Error("No se pudo determinar la URL del archivo");
      }

      console.log("🔍 [Validación] URL construida:", mediaUrl);

      // 3. ✨ VERIFICACIÓN ESPECIAL PARA YOUTUBE
      // Si es YouTube o URL externa, no validar archivo local
      if (
        media.isYoutube ||
        isYouTubeUrl(mediaUrl) ||
        isYouTubeUrl(media.url) ||
        isYouTubeUrl(media.ruta_archivo) ||
        media.tipo === "youtube" ||
        (mediaUrl &&
          (mediaUrl.includes("youtube.com") || mediaUrl.includes("youtu.be")))
      ) {
        console.log(
          "📺 [Validación] ✅ Es video de YouTube, saltando validación de archivo local",
        );
        console.log(
          "📺 [Validación] Retornando válido para YouTube con URL:",
          mediaUrl,
        );

        // ✅ Para YouTube, confiar en la URL sin validar conectividad
        // Esto evita bloqueos por firewall o problemas de red
        return {
          valid: true,
          url: mediaUrl,
          isYoutube: true,
          contentType: "video/youtube",
        };
      }

      // 4. Para archivos locales, verificar que el archivo existe
      const urlValidada = await verificarYCorregirUrl(mediaUrl);

      // 5. Hacer una verificación final con HEAD request (con timeout de 10 segundos)
      // Nota: en algunos entornos (Windows + antivirus/proxy) el HEAD puede fallar
      // aunque el GET/stream sí funcione. Por eso hacemos fallback a GET Range.
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 segundos timeout

      try {
        let response = await fetch(urlValidada, {
          method: "HEAD",
          signal: controller.signal,
        });

        // Si HEAD no es soportado por el servidor (405/501), probar GET mínimo
        if (!response.ok && [405, 501].includes(response.status)) {
          response = await fetch(urlValidada, {
            method: "GET",
            headers: {Range: "bytes=0-0"},
            signal: controller.signal,
          });
        }

        clearTimeout(timeoutId);

        if (!response.ok) {
          throw new Error(`Archivo no accesible: HTTP ${response.status}`);
        }

        console.log("✅ [Validación] Multimedia validada exitosamente");
        return {
          valid: true,
          url: urlValidada,
          contentType: response.headers.get("content-type"),
          size: response.headers.get("content-length"),
        };
      } catch (error) {
        clearTimeout(timeoutId);

        // Si el timeout fue excedido, asumir que el archivo es muy grande pero válido
        if (error.name === "AbortError") {
          console.warn(
            "⚠️ [Validación] Timeout en validación (archivo grande), permitiendo reproducción",
          );
          return {
            valid: true,
            url: urlValidada,
            contentType: "video/mp4", // Asumir video
            warning: "Archivo muy grande, validación omitida",
          };
        }

        // Si falla la validación por un error de red (no HTTP), permitir intentar reproducir.
        // Esto evita falsos negativos en Windows (HEAD bloqueado) cuando el <audio>/<video>
        // aún puede hacer streaming con GET.
        if (isProbablyNetworkError(error)) {
          console.warn(
            "⚠️ [Validación] Fallo de red validando (HEAD/Range). Intentando reproducir igualmente:",
            error,
          );
          return {
            valid: true,
            url: urlValidada,
            contentType: guessContentTypeFromUrl(urlValidada),
            warning:
              "No se pudo validar por red; se intentará reproducir igualmente",
          };
        }

        throw error;
      }
    } catch (error) {
      console.error("❌ [Validación] Error validando multimedia:", error);
      return {
        valid: false,
        error: error.message,
        url: null,
      };
    }
  };


  // ✨ FUNCIÓN MEJORADA PARA CARGAR MULTIMEDIA DESDE DB
  const loadMediaFromDB = async () => {
    try {
      setLoading(true);
      console.log("📦 [Multimedia] Cargando multimedia desde DB...");

      let multimedia = [];

      // Intentar diferentes métodos IPC
      if (window.electron?.["db-obtener-multimedia"]) {
        multimedia = await window.electron["db-obtener-multimedia"]();
      } else if (window.electronAPI?.obtenerMultimedia) {
        multimedia = await window.electronAPI.obtenerMultimedia();
      } else if (window.electron?.obtenerMultimedia) {
        multimedia = await window.electron.obtenerMultimedia();
      } else {
        console.warn(
          "⚠️ [Multimedia] No se encontró método para obtener multimedia",
        );
        multimedia = [];
      }

      console.log(
        "✅ [Multimedia] Multimedia cargada:",
        multimedia?.length || 0,
      );
      console.log("📋 [Multimedia] Lista completa de archivos:");
      multimedia?.forEach((media, index) => {
        console.log(
          `  ${index + 1}. ${media.nombre || media.name || "Sin nombre"}`,
        );
        console.log(`     - ID: ${media.id}`);
        console.log(`     - Tipo: ${media.tipo || media.type}`);
        console.log(`     - URL: ${media.url}`);
        console.log(`     - Ruta: ${media.ruta_archivo}`);
        console.log(`     - Extension: ${media.extension}`);
        console.log("     - Objeto completo:", media);
      });

      // Migrar URLs antiguas (localStorage) a la BD para que también aparezcan en la app móvil.
      // Esto evita que la sección Multimedia del móvil quede vacía si el usuario solo usaba URLs.
      let multimediaDespues = multimedia || [];
      try {
        // Nota: históricamente se han guardado URLs en distintas claves de localStorage.
        // - multimedia-urls (legacy)
        // - multimedia-quick-links (accesos rápidos)
        // - multimedia-url-history (historial)
        // Si una URL existe solo en localStorage, la app móvil NO la verá (móvil usa la BD).
        if (window.electron?.agregarMultimedia) {
          const existentes = new Set(
            (Array.isArray(multimediaDespues) ? multimediaDespues : []).flatMap(
              (m) =>
                [m?.url, m?.ruta_archivo].flatMap((v) => {
                  const s = String(v || "").trim();
                  return s ? [s] : [];
                }),
            ),
          );

          const inferirTipoDesdeUrl = (rawUrl) => {
            const urlStr = String(rawUrl || "").trim();
            if (!urlStr) return "video";
            if (isYouTubeUrl(urlStr)) return "youtube";

            const extension = urlStr
              .split(".")
              .pop()
              ?.toLowerCase()
              .split("?")[0];
            if (
              ["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(extension)
            ) {
              return "imagen";
            }
            if (
              ["mp3", "wav", "ogg", "aac", "flac", "m4a"].includes(extension)
            ) {
              return "audio";
            }
            if (["mp4", "webm", "avi", "mov", "mkv"].includes(extension)) {
              return "video";
            }
            return "video";
          };

          const normalizarUrlParaBD = (rawUrl) => {
            const urlStr = String(rawUrl || "").trim();
            if (!urlStr) return {urlOriginal: "", urlFinal: "", tipo: "video"};

            if (isYouTubeUrl(urlStr)) {
              const videoId = extractVideoId(urlStr);
              if (!videoId) {
                return {urlOriginal: urlStr, urlFinal: "", tipo: "youtube"};
              }
              const embed = `https://www.youtube.com/embed/${videoId}?autoplay=0&controls=1&rel=0&modestbranding=1&fs=1`;
              return {urlOriginal: urlStr, urlFinal: embed, tipo: "youtube"};
            }

            return {
              urlOriginal: urlStr,
              urlFinal: urlStr,
              tipo: inferirTipoDesdeUrl(urlStr),
            };
          };

          const intentarInsertarSiNoExiste = async ({
            nombre,
            rawUrl,
            favorito,
          }) => {
            const {urlOriginal, urlFinal, tipo} = normalizarUrlParaBD(rawUrl);
            if (!urlOriginal || !urlFinal) return;

            const key1 = String(urlFinal).trim();
            const key2 = String(urlOriginal).trim();
            if (existentes.has(key1) || existentes.has(key2)) return;

            try {
              await window.electron.agregarMultimedia({
                nombre: String(nombre || "URL").trim() || "URL",
                tipo,
                tamaño: null,
                ruta_archivo: urlOriginal,
                url: urlFinal,
                favorito: Boolean(favorito),
                tags: [],
              });
              existentes.add(key1);
              existentes.add(key2);
            } catch (e) {
              console.warn("⚠️ [Multimedia] No se pudo guardar URL en BD:", e);
            }
          };

          // 1) Migrar multimedia-urls (legacy) a BD y eliminarlo (ya queda en BD)
          const savedUrls = localStorage.getItem("multimedia-urls:v1");
          if (savedUrls) {
            const urlsGuardadas = JSON.parse(savedUrls);
            const urlsArray = Array.isArray(urlsGuardadas) ? urlsGuardadas : [];
            await Promise.all(
              urlsArray.map((item) =>
                intentarInsertarSiNoExiste({
                  nombre: item?.nombre || item?.name || "URL",
                  rawUrl: item?.originalUrl || item?.url,
                  favorito: Boolean(item?.favorito),
                }),
              ),
            );
            localStorage.removeItem("multimedia-urls:v1");
          }

          // 2) Migrar accesos rápidos a BD (NO se eliminan: siguen siendo UI local)
          const savedQuickLinks = localStorage.getItem(
            "multimedia-quick-links:v1",
          );
          if (savedQuickLinks) {
            const quickLinks = JSON.parse(savedQuickLinks);
            const quickLinksArray = Array.isArray(quickLinks) ? quickLinks : [];
            await Promise.all(
              quickLinksArray.map((link) =>
                intentarInsertarSiNoExiste({
                  nombre: link?.name || link?.title || "URL",
                  rawUrl: link?.url,
                  favorito: false,
                }),
              ),
            );
          }

          // Recargar lista desde BD para reflejar migraciones/sincronización
          try {
            multimediaDespues =
              await window.electron["db-obtener-multimedia"]?.();
            if (!Array.isArray(multimediaDespues))
              multimediaDespues = multimedia || [];
          } catch {
            multimediaDespues = multimedia || [];
          }
        }
      } catch (e) {
        console.warn("⚠️ [Multimedia] Error migrando URLs antiguas:", e);
      }

      // Usar solo BD (las URLs ya migradas quedan aquí)
      const mediaCompleta = [...(multimediaDespues || [])];
      setMediaFiles(mediaCompleta);

      console.log(
        "📊 [Multimedia] Media completa combinada:",
        mediaCompleta.length,
      );
      console.log(
        "📊 [Multimedia] URLs en media completa:",
        mediaCompleta.filter((m) => m.isUrl).length,
      );
      console.log(
        "📊 [Multimedia] Todos los items con isUrl:",
        mediaCompleta.filter((m) => m.isUrl),
      );

      // IMPORTANTE: no auto-reproducir al navegar a esta página.
      // El usuario debe iniciar la reproducción manualmente.
    } catch (error) {
      console.error("❌ [Multimedia] Error al cargar multimedia:", error);
      showError(`❌ Error cargando biblioteca: ${error.message}`);
      setMediaFiles([]);
    } finally {
      setLoading(false);
    }
  };

  // ✨ FUNCIÓN MEJORADA PARA REPRODUCIR MEDIA
  const playMedia = async (media) => {
    try {
      // ✅ VALIDAR SI ES YOUTUBE Y HAY INTERNET
      const esYoutube =
        media.isYoutube ||
        isYouTubeUrl(media.url) ||
        isYouTubeUrl(media.ruta_archivo) ||
        media.tipo === "youtube";

      if (esYoutube && !hayInternet) {
        showError(
          "⚠️ <strong>Se requiere conexión a Internet</strong><br/>Los videos de YouTube necesitan una conexión activa para reproducirse.",
          6000,
        );
        return;
      }

      // ✨ VALIDAR ANTES DE REPRODUCIR
      const validacion = await validarMultimediaAntes(media);
      console.log("🔍 [Multimedia] Resultado de validación:", validacion);

      if (!validacion.valid) {
        const esYoutube =
          media.isYoutube ||
          isYouTubeUrl(media.url) ||
          isYouTubeUrl(media.ruta_archivo) ||
          media.tipo === "youtube";

        let mensajeError;
        if (esYoutube) {
          mensajeError = `❌ No se puede reproducir video de YouTube: ${validacion.error}`;
          showError(
            `${mensajeError}<br/>📺 Verifique su conexión a internet y que la URL de YouTube sea válida`,
          );
        } else {
          mensajeError = `❌ Archivo no disponible: ${validacion.error}`;
          showError(
            `${mensajeError}<br/>📁 Verifique que el archivo existe en multimedia/<br/>💡 Use el botón "Debug: Ver Archivos Disponibles" para revisar archivos disponibles`,
          );
        }

        console.error("❌ [Multimedia] Validación falló:", mensajeError);
        return; // No continuar si la validación falla
      }

      console.log(
        "✅ [Multimedia] Validación exitosa, procediendo a reproducir",
      );

      // Incrementar contador si no es URL
      if (!media.isUrl && media.id) {
        try {
          if (window.electron?.["db-incrementar-reproducido"]) {
            await window.electron["db-incrementar-reproducido"](media.id);
          } else if (window.electronAPI?.incrementarReproducido) {
            await window.electronAPI.incrementarReproducido(media.id);
          }
        } catch (error) {
          console.warn(
            "⚠️ [Multimedia] No se pudo incrementar contador:",
            error,
          );
        }
      }

      // Actualizar el media con la URL validada
      const mediaConUrlValidada = {
        ...media,
        url: validacion.url,
        validatedUrl: validacion.url,
        // Importante: los items provenientes de la BD normalmente no traen isYoutube,
        // pero la UI (preview/controles) lo usaba para decidir entre <iframe> y <video>.
        // Propagamos aquí para que la reproducción no falle.
        isYoutube: Boolean(
          validacion?.isYoutube ||
          media?.isYoutube ||
          media?.tipo === "youtube" ||
          isYouTubeUrl(validacion?.url) ||
          isYouTubeUrl(media?.url) ||
          isYouTubeUrl(media?.ruta_archivo),
        ),
      };

      // ✨ Usar el reproductor global del contexto
      playMediaGlobal(mediaConUrlValidada);
      showSuccess(`▶️ Reproduciendo: ${getMediaName(media)}`);
    } catch (error) {
      console.error("❌ [Multimedia] Error al reproducir media:", error);
      showError(`❌ Error reproduciendo: ${error.message}`);
    }
  };

  // ✨ Función personalizada para controlar play/pause
  // Para videos: controla el elemento <video> local
  // Para audio: usa el contexto global
  const handleTogglePlayPause = () => {
    const effectiveMedia = currentMedia || lastPlayedMedia;
    if (!effectiveMedia) return;

    // Si no hay media seleccionada "actual" pero sí última reproducción,
    // el primer click debe seleccionar y reproducir ese contenido.
    if (!currentMedia) {
      playMedia(effectiveMedia);
      return;
    }

    // Usar el contexto global para todos los tipos de media
    togglePlayPause();
  };

  // ✨ FUNCIÓN DE PRUEBA SIMPLIFICADA PARA PROYECCIÓN
  // ✨ FUNCIÓN NUEVA: PROYECTAR USANDO PATRÓN DE FONDOS
  const projectToScreenNew = async (media) => {
    try {
      console.log(
        "🚀 [Multimedia] ========== NUEVA PROYECCIÓN CON VALIDACIÓN ==========",
      );
      console.log("📺 [Multimedia] Proyectando multimedia:", media);

      // ✨ VALIDAR ANTES DE PROYECTAR
      console.log("🔍 [Multimedia] Validando multimedia antes de proyectar...");
      const validacion = await validarMultimediaAntes(media);

      if (!validacion.valid) {
        const esYoutube =
          media.isYoutube ||
          isYouTubeUrl(media.url) ||
          isYouTubeUrl(media.ruta_archivo) ||
          media.tipo === "youtube";

        let mensajeError;
        if (esYoutube) {
          mensajeError = `❌ No se puede proyectar video de YouTube: ${validacion.error}`;
          showError(
            `${mensajeError}<br/>📺 Verifique su conexión a internet y que la URL de YouTube sea válida`,
          );
        } else {
          mensajeError = `❌ No se puede proyectar: ${validacion.error}`;
          showError(
            `${mensajeError}<br/>📁 Verifique que el archivo existe en multimedia/<br/>💡 Use el botón "Debug: Ver Archivos Disponibles" para revisar archivos disponibles`,
          );
        }

        console.error(
          "❌ [Multimedia] Validación de proyección falló:",
          mensajeError,
        );
        return; // No continuar si la validación falla
      }

      console.log(
        "✅ [Multimedia] Validación exitosa, procediendo a proyectar",
      );
      console.log("🔗 [Multimedia] URL validada:", validacion.url);

      // 🔍 DIAGNÓSTICO CRÍTICO: ¿QUÉ DATOS ESTAMOS RECIBIENDO?
      console.log("🔍 [Multimedia] === DIAGNÓSTICO DE DATOS ===");
      console.log("🔍 [Multimedia] Tipo de objeto media:", typeof media);
      console.log(
        "🔍 [Multimedia] ¿Es null/undefined?:",
        media === null || media === undefined,
      );
      if (media) {
        console.log(
          "🔍 [Multimedia] Tiene propiedades:",
          Object.keys(media).length > 0,
        );
        console.log(
          "🔍 [Multimedia] Propiedades disponibles:",
          Object.keys(media),
        );
        console.log(
          "🔍 [Multimedia] Valores de propiedades:",
          Object.entries(media),
        );
      }
      console.log("🔍 [Multimedia] === FIN DIAGNÓSTICO ===");

      // Validar datos básicos
      if (!media) {
        throw new Error("No se recibió objeto multimedia");
      }

      // ✨ USAR LA URL YA VALIDADA (NO CONSTRUIR DE NUEVO)
      const mediaUrl = validacion.url;
      console.log("🔗 [Multimedia] Usando URL pre-validada:", mediaUrl);

      // Preparar datos para multimedia activa
      const multimediaData = {
        tipo: getMediaType(media),
        url: mediaUrl,
        nombre: getMediaName(media),
        multimediaData: media,
        timestamp: new Date().toISOString(),
      };

      console.log(
        "🎬 [Multimedia] Datos preparados para multimedia activa:",
        multimediaData,
      );

      // ✨ VALIDACIÓN PREVIA ANTES DEL ENVÍO
      if (!multimediaData.tipo || multimediaData.tipo === "unknown") {
        throw new Error(`Tipo de archivo no válido: ${multimediaData.tipo}`);
      }

      if (!multimediaData.url) {
        throw new Error("URL del archivo no está disponible");
      }

      if (
        !multimediaData.url.startsWith("http://") &&
        !multimediaData.url.startsWith("https://")
      ) {
        throw new Error(`URL no es completa: ${multimediaData.url}`);
      }

      console.log(
        "✅ [Multimedia] Validación previa exitosa, estableciendo multimedia activa...",
      );

      // ✨ ABRIR PROYECTOR PRIMERO
      console.log("🖥️ [Multimedia] Abriendo proyector...");
      if (window.electron?.abrirProyector) {
        try {
          await window.electron.abrirProyector();
          console.log("✅ [Multimedia] Proyector abierto");
        } catch (error) {
          console.warn("⚠️ [Multimedia] No se pudo abrir proyector:", error);
        }
      }

      // Dar tiempo para que se abra la ventana
      await new Promise((resolve) => setTimeout(resolve, 500));

      // ✨ ESTABLECER MULTIMEDIA ACTIVA EN BD (SIGUIENDO PATRÓN DE FONDOS)
      if (window.electron?.establecerMultimediaActiva) {
        console.log("🎬 [Multimedia] Estableciendo multimedia activa en BD...");
        const resultado =
          await window.electron.establecerMultimediaActiva(multimediaData);

        if (resultado) {
          console.log(
            "✅ [Multimedia] Multimedia activa establecida exitosamente",
          );

          showSuccess(`📺 Proyectando: ${multimediaData.nombre}`, 3000);

          // Marcar este contenido como "realmente en el proyector" para que la
          // vista previa del escritorio se silencie (evita el eco de audio
          // duplicado). Antes de esto, reproducir solo mutea si está proyectando.
          setProyectingMedia(multimediaData);

          // Iniciar reproducción automáticamente vía el reproductor global:
          // si es audio, suena localmente en el escritorio (el proyector la
          // muestra muteada, sin duplicar); para video/YouTube solo manda el
          // comando remoto de play. Así no hay que darle play a mano en el
          // proyector, sin importar si el escritorio ya estaba reproduciendo.
          setTimeout(() => {
            try {
              playMediaGlobal(multimediaData);

              // Sincronizar volumen actual (0..1). Para YouTube esto también hace unMute si corresponde.
              if (
                typeof volume === "number" &&
                !Number.isNaN(volume) &&
                window.electron?.send
              ) {
                window.electron.send("proyector-control-multimedia", {
                  action: "volume",
                  volume: Math.max(0, Math.min(1, volume / 100)),
                });
              }
            } catch (error) {
              console.warn(
                "⚠️ [Multimedia] No se pudo iniciar reproducción:",
                error,
              );
            }
          }, 400);
        } else {
          throw new Error("Error estableciendo multimedia activa en BD");
        }
      } else {
        throw new Error("Función establecerMultimediaActiva no disponible");
      }
    } catch (error) {
      console.error("❌ [Multimedia] Error en proyección:", error);
      showError(`❌ Error proyectando: ${error.message}`);
    }
  };

  // ✨ FUNCIÓN MEJORADA PARA PROYECTAR EN PANTALLA
  // eslint-disable-next-line no-unused-vars
  const projectToScreen = async (media) => {
    try {
      console.log(
        "🚀 [Multimedia] ========== INICIANDO PROYECCIÓN REAL ==========",
      );
      console.log("📺 [Multimedia] Proyectando en pantalla:", media);

      // 🔍 DIAGNÓSTICO CRÍTICO: ¿QUÉ DATOS ESTAMOS RECIBIENDO?
      console.log("🔍 [Multimedia] === DIAGNÓSTICO DE DATOS ===");
      console.log("🔍 [Multimedia] Tipo de objeto media:", typeof media);
      console.log(
        "🔍 [Multimedia] ¿Es null/undefined?:",
        media === null || media === undefined,
      );
      if (media) {
        console.log(
          "🔍 [Multimedia] Tiene propiedades:",
          Object.keys(media).length > 0,
        );
        console.log(
          "🔍 [Multimedia] Propiedades disponibles:",
          Object.keys(media),
        );
        console.log(
          "🔍 [Multimedia] Valores de propiedades:",
          Object.entries(media),
        );
      }
      console.log("🔍 [Multimedia] === FIN DIAGNÓSTICO ===");

      console.log("📺 [Multimedia] Estructura completa del objeto media:");
      console.log("📺 [Multimedia] - media.id:", media.id);
      console.log("📺 [Multimedia] - media.nombre:", media.nombre);
      console.log("📺 [Multimedia] - media.name:", media.name);
      console.log("📺 [Multimedia] - media.tipo:", media.tipo);
      console.log("📺 [Multimedia] - media.type:", media.type);
      console.log("📺 [Multimedia] - media.url:", media.url);
      console.log("📺 [Multimedia] - media.ruta_archivo:", media.ruta_archivo);
      console.log("📺 [Multimedia] - media.extension:", media.extension);
      console.log("📺 [Multimedia] - media.isYoutube:", media.isYoutube);
      console.log("📺 [Multimedia] - Todas las propiedades:");
      Object.keys(media).forEach((key) => {
        console.log(`    ${key}:`, media[key]);
      });

      // ✨ CONSTRUIR URL COMPLETA CORRECTAMENTE
      let mediaUrl;

      if (media.url) {
        // Si la URL ya es completa (http://)
        if (
          media.url.startsWith("http://") ||
          media.url.startsWith("https://")
        ) {
          mediaUrl = media.url;
          console.log("🔗 [Multimedia] URL ya es completa:", mediaUrl);
        } else {
          // Si es una URL relativa, agregar el servidor multimedia
          mediaUrl = `${getBaseURL()}/multimedia${
            media.url.startsWith("/") ? media.url : "/" + media.url
          }`;
          console.log(
            "🔗 [Multimedia] URL construida desde URL relativa:",
            mediaUrl,
          );
        }
      } else if (media.ruta_archivo) {
        // Construir desde ruta_archivo - asegurar que use la ruta multimedia
        if (
          media.ruta_archivo.startsWith("http://") ||
          media.ruta_archivo.startsWith("https://")
        ) {
          mediaUrl = media.ruta_archivo;
          console.log(
            "🔗 [Multimedia] URL tomada de ruta_archivo completa:",
            mediaUrl,
          );
        } else {
          const archivoLimpio = media.ruta_archivo.replace(/^.*[\\/]/, ""); // Solo el nombre del archivo
          mediaUrl = `${getBaseURL()}/multimedia/${archivoLimpio}`;
          console.log(
            "🔗 [Multimedia] URL construida desde nombre de archivo:",
            mediaUrl,
          );
        }
      } else if (media.nombre) {
        // Como último recurso, intentar con el nombre del archivo
        mediaUrl = `${getBaseURL()}/multimedia/${media.nombre}`;
      } else {
        throw new Error("No se pudo determinar la URL del archivo");
      }

      // ✨ VERIFICAR Y CORREGIR URL TAMBIÉN AQUÍ
      mediaUrl = await verificarYCorregirUrl(mediaUrl);

      console.log("🔗 [Multimedia] URL original:", media.url);
      console.log("🔗 [Multimedia] Ruta archivo:", media.ruta_archivo);
      console.log("🔗 [Multimedia] Nombre:", media.nombre);
      console.log("🔗 [Multimedia] URL completa construida:", mediaUrl);

      // Preparar datos para el proyector
      const mediaData = {
        tipo: getMediaType(media),
        url: mediaUrl,
        nombre: getMediaName(media),
        multimediaData: media,
      };

      console.log(
        "📺 [Multimedia] Datos preparados con URL completa:",
        mediaData,
      );
      console.log("📺 [Multimedia] - Tipo detectado:", getMediaType(media));
      console.log("📺 [Multimedia] - Nombre detectado:", getMediaName(media));
      console.log("📺 [Multimedia] - URL final:", mediaUrl);
      console.log(
        "📺 [Multimedia] - ¿Es YouTube?:",
        media.isYoutube || isYouTubeUrl(mediaUrl),
      );

      // ✨ VALIDACIÓN PREVIA ANTES DEL ENVÍO
      if (!mediaData.tipo || mediaData.tipo === "unknown") {
        throw new Error(`Tipo de archivo no válido: ${mediaData.tipo}`);
      }

      if (!mediaData.url) {
        throw new Error("URL del archivo no está disponible");
      }

      if (
        !mediaData.url.startsWith("http://") &&
        !mediaData.url.startsWith("https://")
      ) {
        throw new Error(`URL no es completa: ${mediaData.url}`);
      }

      console.log(
        "✅ [Multimedia] Validación previa exitosa, procediendo con envío...",
      );

      // ✨ ABRIR PROYECTOR USANDO EL MISMO MÉTODO QUE PRESENTATIONMANAGER
      console.log("� [Multimedia] Abriendo proyector...");
      if (window.electron?.abrirProyector) {
        try {
          await window.electron.abrirProyector();
          console.log("✅ [Multimedia] Proyector abierto");
        } catch (error) {
          console.warn("⚠️ [Multimedia] No se pudo abrir proyector:", error);
        }
      }

      // Dar tiempo para que se abra la ventana
      await new Promise((resolve) => setTimeout(resolve, 500));

      // ✨ ENVÍO CON MÚLTIPLES MÉTODOS - SEGUIR PATRÓN DE PRESENTATIONMANAGER
      let proyectionExitosa = false;
      let errorDetails = [];

      // ✨ MÉTODOS DE PROYECCIÓN MEJORADOS - SEGUIR PATRÓN DE PRESENTATIONMANAGER

      // Método 1: Envío directo al proyector (más efectivo)
      if (window.electron?.send && !proyectionExitosa) {
        try {
          console.log("📺 [Multimedia] Método 1: Envío directo al proyector");
          console.log("📺 [Multimedia] Canal: proyectar-multimedia-data");
          console.log("📺 [Multimedia] Datos a enviar:", mediaData);

          window.electron.send("proyectar-multimedia-data", mediaData);
          console.log(
            "✅ [Multimedia] Datos enviados por canal proyectar-multimedia-data",
          );

          // Esperar un poco para que se procese
          await new Promise((resolve) => setTimeout(resolve, 800));
          proyectionExitosa = true;
          console.log("✅ [Multimedia] Envío directo exitoso");
        } catch (error) {
          console.error("❌ [Multimedia] Error en envío directo:", error);
          errorDetails.push(`envío directo: ${error.message}`);
        }
      }

      // Método 2: proyectarMultimedia
      if (window.electron?.proyectarMultimedia && !proyectionExitosa) {
        try {
          console.log("📺 [Multimedia] Método 2: proyectarMultimedia");
          const resultado =
            await window.electron.proyectarMultimedia(mediaData);
          console.log(
            "📺 [Multimedia] Respuesta proyectarMultimedia:",
            resultado,
          );

          if (resultado?.success) {
            proyectionExitosa = true;
            console.log("✅ [Multimedia] proyectarMultimedia exitoso");
          } else {
            errorDetails.push(
              `proyectarMultimedia: ${
                resultado?.error || "Sin respuesta exitosa"
              }`,
            );
          }
        } catch (error) {
          console.error("❌ [Multimedia] Error en proyectarMultimedia:", error);
          errorDetails.push(`proyectarMultimedia: ${error.message}`);
        }
      }

      // Método 3: enviarMultimedia (método directo)
      if (window.electron?.enviarMultimedia && !proyectionExitosa) {
        try {
          console.log("📺 [Multimedia] Método 3: enviarMultimedia");
          window.electron.enviarMultimedia(mediaData);

          // Esperar un poco para verificar
          await new Promise((resolve) => setTimeout(resolve, 500));
          proyectionExitosa = true;
          console.log("✅ [Multimedia] enviarMultimedia ejecutado");
        } catch (error) {
          console.error("❌ [Multimedia] Error en enviarMultimedia:", error);
          errorDetails.push(`enviarMultimedia: ${error.message}`);
        }
      }

      // Método 4: invoke directo
      if (window.electron?.invoke && !proyectionExitosa) {
        try {
          console.log("📺 [Multimedia] Método 4: invoke");
          const resultado = await window.electron.invoke(
            "proyectar-multimedia",
            mediaData,
          );
          console.log("📺 [Multimedia] Respuesta invoke:", resultado);

          if (resultado?.success) {
            proyectionExitosa = true;
            console.log("✅ [Multimedia] invoke exitoso");
          } else {
            errorDetails.push(
              `invoke: ${resultado?.error || "Sin respuesta exitosa"}`,
            );
          }
        } catch (error) {
          console.error("❌ [Multimedia] Error en invoke:", error);
          errorDetails.push(`invoke: ${error.message}`);
        }
      }

      // ✨ EVALUACIÓN DE RESULTADOS
      const tipoArchivo = getMediaType(media);

      if (proyectionExitosa) {
        showSuccess(`📺 Proyectando: ${getMediaName(media)} (${tipoArchivo})`);
        console.log("✅ [Multimedia] Proyección exitosa");

        // Actualizar estado de multimedia proyectada
        setProyectingMedia(media);

        // Incrementar contador si es posible
        if (window.electron?.incrementarReproducido && media.id) {
          try {
            await window.electron.incrementarReproducido(media.id);
          } catch (error) {
            console.warn("⚠️ Error incrementando contador:", error);
          }
        }
      } else {
        throw new Error(
          `Todos los métodos fallaron: ${errorDetails.join(", ")}`,
        );
      }
    } catch (error) {
      console.error("❌ [Multimedia] Error general:", error);
      showError(`❌ Error: ${error.message}`);
    }
  };
  // ✨ FUNCIÓN MEJORADA PARA LIMPIAR PROYECTOR
  const clearProjector = async () => {
    try {
      console.log("🧹 [Multimedia] Limpiando proyector...");

      let limpiezaExitosa = false;

      // Intentar diferentes métodos IPC
      if (window.electron?.limpiarProyector) {
        await window.electron.limpiarProyector();
        limpiezaExitosa = true;
      } else if (window.electronAPI?.limpiarProyector) {
        await window.electronAPI.limpiarProyector();
        limpiezaExitosa = true;
      } else if (window.electron?.invoke) {
        await window.electron.invoke("limpiar-proyector");
        limpiezaExitosa = true;
      } else if (window.electron?.send) {
        window.electron.send("limpiar-proyector");
        limpiezaExitosa = true;
      }

      if (limpiezaExitosa) {
        showInfo("🧹 Proyector limpiado");
        stopGlobal(); // Detener reproducción global
        // Limpiar estado de multimedia proyectada
        setProyectingMedia(null);
      } else {
        throw new Error("No se pudo conectar con el proyector");
      }
    } catch (error) {
      console.error("❌ [Multimedia] Error limpiando proyector:", error);
      showError(`❌ Error limpiando proyector: ${error.message}`);
    }
  };

  // ✨ NUEVA FUNCIÓN OPTIMIZADA PARA ARCHIVOS GRANDES
  const handleFileUploadOptimizado = async () => {
    try {
      setLoading(true);
      showInfo("📂 Abriendo selector de archivos...");

      console.log("📂 [Upload-Optimizado] Iniciando selección de archivos...");

      // Abrir diálogo de selección de archivos
      const resultado = await window.electron.seleccionarArchivosMultimedia();

      if (!resultado.success) {
        if (resultado.canceled) {
          console.log("❌ [Upload-Optimizado] Selección cancelada");
          showInfo("❌ Selección cancelada");
        } else {
          throw new Error(resultado.error || "Error al seleccionar archivos");
        }
        setLoading(false);
        return;
      }

      const filePaths = resultado.filePaths;
      console.log("✅ [Upload-Optimizado] Archivos seleccionados:", filePaths);

      showInfo(
        `📤 Procesando ${filePaths.length} archivo(s)... (método optimizado)`,
      );

      // Procesar archivos por ruta (sin base64)
      const resultadoProceso =
        await window.electron.procesarArchivosPorRuta(filePaths);

      if (!resultadoProceso.success) {
        throw new Error(resultadoProceso.error || "Error procesando archivos");
      }

      console.log(
        "📊 [Upload-Optimizado] Resultados:",
        resultadoProceso.resultados,
      );

      // Contar éxitos y errores
      const exitosos = resultadoProceso.resultados.filter((r) => r.success);
      const duplicados = resultadoProceso.resultados.filter((r) => r.duplicado);
      const fallidos = resultadoProceso.resultados.filter(
        (r) => !r.success && !r.duplicado,
      );

      // Mostrar notificaciones individuales
      exitosos.forEach((r) => {
        showSuccess(`<strong>${r.nombre}</strong><br/>✅ Cargado exitosamente`);
      });

      duplicados.forEach((r) => {
        showInfo(`<strong>${r.nombre}</strong><br/>Ya está en la biblioteca`);
      });

      fallidos.forEach((r) => {
        showError(`<strong>${r.nombre}</strong><br/>❌ ${r.error}`);
      });

      // Mostrar resumen
      if (exitosos.length > 0) {
        await loadMediaFromDB();
        showInfo(
          `📊 Procesamiento completado:<br/>✅ ${exitosos.length} archivo(s) agregado(s)<br/>❌ ${fallidos.length} error(es)`,
        );
      }
    } catch (error) {
      console.error("❌ [Upload-Optimizado] Error:", error);
      showError(`❌ Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // ✨ FUNCIÓN MEJORADA PARA ELIMINAR MULTIMEDIA
  const deleteMedia = async (id) => {
    try {
      console.log("🗑️ [Multimedia] Iniciando eliminación, ID:", id);

      const mediaToDelete = mediaFiles.find((m) => m.id === id);
      console.log("🗑️ [Multimedia] Archivo a eliminar:", mediaToDelete);

      if (!mediaToDelete) {
        showError("❌ No se encontró el archivo a eliminar");
        return;
      }

      // Confirmar eliminación con el usuario
      const confirmacion = window.confirm(
        `¿Estás seguro de que deseas eliminar "${getMediaName(mediaToDelete)}"?`,
      );

      if (!confirmacion) {
        console.log("🚫 [Multimedia] Eliminación cancelada por el usuario");
        showInfo("❌ Eliminación cancelada");
        return;
      }

      if (mediaToDelete.isUrl) {
        console.log("🔗 [Multimedia] Eliminando URL de la lista local");
        setMediaFiles((prev) => prev.filter((media) => media.id !== id));
        if (currentMedia?.id === id) {
          stopGlobal(); // Detener reproducción global
        }
        showSuccess(
          `<strong>${getMediaName(
            mediaToDelete,
          )}</strong><br/>🗑️ Removido de la lista`,
        );
        return;
      }

      const fileName = getMediaName(mediaToDelete);
      console.log("📄 [Multimedia] Nombre del archivo:", fileName);

      let resultado = null;
      try {
        console.log("🔍 [Multimedia] Verificando métodos IPC disponibles...");
        console.log(
          "  - window.electron['db-eliminar-multimedia']:",
          !!window.electron?.["db-eliminar-multimedia"],
        );
        console.log(
          "  - window.electronAPI?.eliminarMultimedia:",
          !!window.electronAPI?.eliminarMultimedia,
        );
        console.log(
          "  - window.electron?.eliminarMultimedia:",
          !!window.electron?.eliminarMultimedia,
        );

        if (window.electron?.["db-eliminar-multimedia"]) {
          console.log(
            "📞 [Multimedia] Usando window.electron['db-eliminar-multimedia']",
          );
          resultado = await window.electron["db-eliminar-multimedia"](id);
          console.log("📥 [Multimedia] Resultado recibido:", resultado);
        } else if (window.electronAPI?.eliminarMultimedia) {
          console.log(
            "📞 [Multimedia] Usando window.electronAPI.eliminarMultimedia",
          );
          resultado = await window.electronAPI.eliminarMultimedia(id);
          console.log("📥 [Multimedia] Resultado recibido:", resultado);
        } else if (window.electron?.eliminarMultimedia) {
          console.log(
            "📞 [Multimedia] Usando window.electron.eliminarMultimedia",
          );
          resultado = await window.electron.eliminarMultimedia(id);
          console.log("📥 [Multimedia] Resultado recibido:", resultado);
        } else {
          console.error(
            "❌ [Multimedia] No se encontró ningún método IPC disponible",
          );
          showError("❌ No hay conexión con Electron. Reinicia la aplicación.");
          return;
        }
      } catch (error) {
        console.error("❌ [Multimedia] Error eliminando archivo:", error);
        console.error("📋 [Multimedia] Stack trace:", error.stack);
        resultado = {success: false, error: error.message};
      }

      console.log("📊 [Multimedia] Resultado final:", resultado);
      console.log("📊 [Multimedia] Tipo de resultado:", typeof resultado);
      console.log("📊 [Multimedia] Propiedad success:", resultado?.success);
      console.log("📊 [Multimedia] Propiedad changes:", resultado?.changes);

      // ✨ VALIDACIÓN MEJORADA: Considerar exitoso si:
      // 1. resultado.success === true, O
      // 2. resultado.changes > 0 (significa que se eliminó algo), O
      // 3. resultado existe y no tiene error
      const exitoso =
        resultado?.success === true ||
        (resultado?.changes !== undefined && resultado.changes > 0) ||
        (resultado && !resultado.error);

      console.log("📊 [Multimedia] ¿Operación exitosa?:", exitoso);

      if (exitoso) {
        console.log(
          "✅ [Multimedia] Eliminación exitosa, actualizando estado...",
        );
        setMediaFiles((prev) => prev.filter((media) => media.id !== id));
        if (currentMedia?.id === id) {
          stopGlobal(); // Detener reproducción global
        }
        showSuccess(
          `<strong>${fileName}</strong><br/>🗑️ Eliminado exitosamente`,
        );
        console.log("✅ [Multimedia] Estado actualizado correctamente");
      } else {
        console.error("❌ [Multimedia] Eliminación falló:", resultado);
        showError(
          `<strong>${fileName}</strong><br/>❌ Error al eliminar: ${
            resultado?.error || "Error desconocido"
          }`,
        );
      }
    } catch (error) {
      console.error(
        "❌ [Multimedia] Error general al eliminar archivo:",
        error,
      );
      console.error("📋 [Multimedia] Stack trace:", error.stack);
      showError(`❌ Error al eliminar archivo: ${error.message}`);
    }
  };

  // ✨ FUNCIÓN MEJORADA PARA FAVORITOS
  const toggleFavorite = async (media) => {
    try {
      const nuevoFavorito = !media.favorito;

      // Para URLs, guardar en localStorage
      if (media.isUrl) {
        setMediaFiles((prev) => {
          const updated = prev.map((item) =>
            item.id === media.id ? {...item, favorito: nuevoFavorito} : item,
          );

          // Guardar en localStorage
          const urlsOnly = updated.filter((m) => m.isUrl);
          localStorage.setItem("multimedia-urls:v1", JSON.stringify(urlsOnly));

          return updated;
        });

        showInfo(
          `${nuevoFavorito ? "⭐ Agregado a" : "🗑️ Removido de"} favoritos`,
        );
        return;
      }

      // Para archivos en BD
      let resultado = null;
      try {
        if (window.electron?.["db-actualizar-favorito-multimedia"]) {
          resultado = await window.electron[
            "db-actualizar-favorito-multimedia"
          ](media.id, nuevoFavorito);
        } else if (window.electronAPI?.actualizarFavoritoMultimedia) {
          resultado = await window.electronAPI.actualizarFavoritoMultimedia(
            media.id,
            nuevoFavorito,
          );
        }
      } catch (error) {
        console.error("❌ [Multimedia] Error actualizando favorito:", error);
        resultado = {success: false, error: error.message};
      }

      if (resultado?.success) {
        setMediaFiles((prev) =>
          prev.map((item) =>
            item.id === media.id ? {...item, favorito: nuevoFavorito} : item,
          ),
        );
        showInfo(
          `${nuevoFavorito ? "⭐ Agregado a" : "🗑️ Removido de"} favoritos`,
        );
      } else {
        showError(
          `❌ Error actualizando favorito: ${
            resultado?.error || "Error desconocido"
          }`,
        );
      }
    } catch (error) {
      showError(`❌ Error actualizando favorito: ${error.message}`);
    }
  };

  // Actualizar las funciones de YouTube
  const extractVideoId = (url) => {
    const regex =
      /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/;
    const match = url.match(regex);
    return match ? match[1] : null;
  };

  const isYouTubeUrl = (url) => {
    return /(?:youtube\.com|youtu\.be)/.test(url);
  };

  const convertYouTubeToEmbedUrl = (url) => {
    const videoId = extractVideoId(url);
    if (videoId) {
      return `https://www.youtube.com/embed/${videoId}?autoplay=0&controls=1&rel=0&modestbranding=1&fs=1`;
    }
    return url;
  };

  // Obtener thumbnail de YouTube
  const getYouTubeThumbnail = (url) => {
    const videoId = extractVideoId(url);
    if (videoId) {
      return `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;
    }
    return null;
  };

  // La reproducción visual (video/YouTube) y su sincronización con el
  // proyector viven en <PersistentMediaPreview>, montado una sola vez en
  // App.js — así el video sigue reproduciéndose aunque se navegue a otra
  // página. Ese componente se posiciona (position:fixed) encima del recuadro
  // de abajo (id="multimedia-preview-portal-target") cuando estamos en esta
  // página; el div de acá es solo el marcador de posición/tamaño.

  // Agregar esta función antes de handleUrlSubmit
  const saveUrlToHistory = async (url, title) => {
    const historyItem = {
      id: Date.now(),
      url: url,
      title: title,
      timestamp: new Date().toISOString(),
      isYoutube: isYouTubeUrl(url),
    };

    const newHistory = [historyItem, ...urlHistory].slice(0, 50); // Mantener solo los últimos 50
    setUrlHistory(newHistory);
    localStorage.setItem(
      "multimedia-url-history:v1",
      JSON.stringify(newHistory),
    );
  };

  // Actualizar la función handleUrlSubmit
  const handleUrlSubmit = async () => {
    if (!urlInput.trim()) {
      showWarning("Por favor ingresa una URL válida");
      return;
    }

    if (!urlTitle.trim()) {
      showWarning("Por favor ingresa un título para la URL");
      return;
    }

    try {
      const url = urlInput.trim();
      const title = urlTitle.trim();
      let finalUrl = url;
      let type = "video";

      // Validar URL
      new URL(url);

      // Manejar URLs de YouTube
      if (isYouTubeUrl(url)) {
        const videoId = extractVideoId(url);
        if (videoId) {
          finalUrl = `https://www.youtube.com/embed/${videoId}?autoplay=0&controls=1&rel=0&modestbranding=1&fs=1`;
          type = "youtube";
        } else {
          showError("URL de YouTube inválida");
          return;
        }
      } else {
        // Determinar tipo de contenido para otras URLs
        const extension = url.split(".").pop()?.toLowerCase().split("?")[0];
        if (["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(extension)) {
          type = "imagen";
        } else if (
          ["mp3", "wav", "ogg", "aac", "flac", "m4a"].includes(extension)
        ) {
          type = "audio";
        } else if (["mp4", "webm", "avi", "mov", "mkv"].includes(extension)) {
          type = "video";
        }
      }

      // Guardar también en BD para que aparezca en la app móvil (/api/multimedia)
      let guardadoEnBD = false;
      try {
        if (window.electron?.agregarMultimedia) {
          const result = await window.electron.agregarMultimedia({
            nombre: title,
            tipo: type,
            tamaño: null,
            ruta_archivo: url,
            url: finalUrl,
            favorito: false,
            tags: [],
          });
          guardadoEnBD =
            result?.success === true ||
            (typeof result === "number" && !Number.isNaN(result));
        }
      } catch (e) {
        console.warn("⚠️ [Multimedia] No se pudo guardar URL en BD:", e);
      }

      // Guardar en historial de URLs (solo para referencia)
      await saveUrlToHistory(url, title);

      // Refrescar biblioteca desde BD (la URL ya fue guardada arriba)
      await loadMediaFromDB();

      if (guardadoEnBD) {
        showSuccess(`<strong>URL agregada:</strong><br/>📺 ${title}`);
      } else {
        showWarning(
          `<strong>No se pudo guardar en la base de datos.</strong><br/>Verifica la conexión con Electron e intenta de nuevo.`,
          6500,
        );
      }
      setUrlInput("");
      setUrlTitle("");
      setShowUrlModal(false);
    } catch (error) {
      showError("URL inválida. Por favor verifica la dirección.");
    }
  };

  // Funciones auxiliares - ahora usan el contexto global
  // togglePlayPause viene del contexto
  // stopMedia viene del contexto como stopGlobal

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    showSuccess("📋 Copiado al portapapeles");
  };

  // Funciones de utilidad
  const getMediaIcon = (type) => {
    switch (type) {
      case "video":
        return <FaVideoSlash className="text-red-400" />;
      case "youtube":
        return <FaYoutube className="text-red-500" />;
      case "audio":
        return <FaMusic className="text-green-400" />;
      case "image":
      case "imagen":
        return <FaImage className="text-blue-400" />;
      default:
        return <FaFolder className="text-gray-400" />;
    }
  };

  const formatFileSize = (size) => {
    const bytes = Number(size);
    if (!Number.isFinite(bytes)) return "0.00";
    return (bytes / 1024 / 1024).toFixed(2);
  };

  const formatTime = (seconds) => {
    const total = Number(seconds);
    if (!Number.isFinite(total) || total < 0) return "0:00";
    const m = Math.floor(total / 60);
    const s = Math.floor(total % 60)
      .toString()
      .padStart(2, "0");
    return `${m}:${s}`;
  };

  const getMediaName = (media) =>
    media.nombre || media.name || "Archivo sin nombre";

  const mediaForPlayer = currentMedia || lastPlayedMedia;

  const isMediaForPlayerYouTube =
    !!mediaForPlayer && getMediaType(mediaForPlayer) === "youtube";

  // ✨ FUNCIÓN MEJORADA PARA DETECTAR TIPO DE MULTIMEDIA CON YOUTUBE
  function getMediaType(media) {
    // Primero verificar si es YouTube por la propiedad isYoutube
    if (media.isYoutube) {
      return "youtube";
    }

    // Si no tiene isYoutube, verificar por URL
    if (media.url && isYouTubeUrl(media.url)) {
      return "youtube";
    }

    // Si no es YouTube, retornar el tipo original
    return media.tipo || media.type || "unknown";
  }

  const getMediaSize = (media) =>
    formatFileSize(media.tamaño ?? media.size ?? 0);

  // "12.30 MB" para archivos; nada para YouTube/enlaces (antes decía 0.00 MB)
  const etiquetaTamano = (media) => {
    if (media.isUrl || getMediaType(media) === "youtube") return "";
    const mb = getMediaSize(media);
    return Number(mb) > 0 ? `${mb} MB` : "";
  };

  // Filtros biblioteca
  const filteredMedia = mediaFiles.filter((media) => {
    const matchesSearch = getMediaName(media)
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchesFilter =
      filterType === "all" || getMediaType(media) === filterType;
    return matchesSearch && matchesFilter;
  });

  // ── Lista de reproducción: el orden de la biblioteca visible ──
  // (solo audio, video y YouTube; las imágenes no "suenan")
  const esReproducible = (media) =>
    ["audio", "video", "youtube"].includes(getMediaType(media));
  const listaReproducible = filteredMedia.filter(esReproducible);
  const clavesLista = listaReproducible.map((m) => m.id).join(",");

  useEffect(() => {
    setLista(listaReproducible);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clavesLista, setLista]);

  // El reproductor global avanza solo al terminar una pista; para reproducir
  // o proyectar usa estas funciones (con sus validaciones) mientras la página
  // está abierta, y se las quita al salir.
  const motorPaginaRef = useRef({});
  motorPaginaRef.current = {reproducir: playMedia, proyectar: projectToScreenNew};
  useEffect(
    () =>
      registrarMotor({
        reproducir: (m) => motorPaginaRef.current.reproducir(m),
        proyectar: (m) => motorPaginaRef.current.proyectar(m),
      }),
    [registrarMotor],
  );

  const idActual = (currentMedia || lastPlayedMedia)?.id;
  const indiceActual = listaReproducible.findIndex((m) => m.id === idActual);
  const proximos =
    indiceActual === -1
      ? listaReproducible.slice(0, 8)
      : [
          ...listaReproducible.slice(indiceActual + 1),
          ...(repetirLista ? listaReproducible.slice(0, indiceActual) : []),
        ].slice(0, 8);
  const haySiguiente =
    listaReproducible.length > 0 &&
    (indiceActual === -1 || indiceActual < listaReproducible.length - 1 || repetirLista);
  const hayAnterior =
    listaReproducible.length > 0 && (indiceActual > 0 || (indiceActual !== -1 && repetirLista));

  return (
    <div className="bg-[#080c14] text-slate-100 h-full min-h-0 overflow-hidden flex flex-col">
      {/* ✨ CONTENEDOR DE NOTIFICACIONES */}
      <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm">
        {notifications.map((notification) => (
          <NotificationItem key={notification.id} notification={notification} />
        ))}
      </div>

      {/* ── Header (mismo patrón que Anuncios / Diapositivas) ── */}
      <div className="shrink-0 px-4 py-2.5 border-b border-slate-800 flex items-center justify-between gap-3 bg-slate-900/50 flex-wrap gap-y-2">
        <div className="flex items-center gap-2">
          <FaPlay className="text-teal-400" />
          <span className="text-sm font-semibold text-white">Multimedia</span>
          <span className="text-xs text-slate-500">
            {mediaFiles.length}{" "}
            {mediaFiles.length === 1 ? "archivo" : "archivos"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowUrlModal(true)}
            className="flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-semibold transition-colors"
            title="YouTube o un enlace a un video, audio o imagen"
          >
            <FaLink className="text-[10px]" /> Agregar enlace
          </button>
          <button
            type="button"
            onClick={handleFileUploadOptimizado}
            disabled={loading}
            className="flex items-center gap-1.5 h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 border border-indigo-500/30 text-white text-xs font-semibold transition-colors"
            title="Videos, audio o imágenes de tu computadora"
          >
            <FaUpload className="text-[10px]" />
            {loading ? "Subiendo…" : "Subir archivos"}
          </button>
        </div>
      </div>

      {/* Aviso sin Internet */}
      {!hayInternet && (
        <div className="shrink-0 px-4 py-1.5 bg-amber-500/10 border-b border-amber-500/20 flex items-center gap-2">
          <FaExclamationTriangle className="text-amber-400 text-xs" />
          <p className="text-xs text-amber-300">
            Sin conexión a Internet: YouTube y los enlaces no se podrán
            reproducir hasta que vuelva la conexión.
          </p>
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-y-auto">
        <div className="max-w-[1800px] mx-auto px-3 xl:px-4 py-4 xl:py-6 h-full min-h-0 flex flex-col">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 xl:gap-6 items-stretch flex-1 min-h-0">
            {/* Biblioteca Multimedia (izquierda, vertical) */}
            <div className="order-2 xl:order-1 xl:col-span-4 2xl:col-span-3 min-h-0">
              <div className="bg-slate-900/50 rounded-xl p-3 xl:p-4 border border-slate-800 h-full flex flex-col min-h-0">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-x-3 min-w-0">
                    <div className="bg-teal-500/10 p-2 rounded-lg">
                      <FaFolder className="text-teal-400 text-sm" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm font-semibold text-white truncate">
                        Biblioteca
                      </h2>
                      <p className="text-xs text-white/60 truncate">
                        {filteredMedia.length} de {mediaFiles.length}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={loadMediaFromDB}
                    className="text-slate-400 hover:text-white p-2 hover:bg-white/10 rounded-lg transition-colors"
                    title="Actualizar biblioteca"
                  >
                    <FaSync className="text-sm" />
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    <FaFilter className="text-white/40" />
                    <select
                      value={filterType}
                      onChange={(e) => setFilterType(e.target.value)}
                      className="bg-white/10 border border-white/10 rounded-lg px-2.5 py-1.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-400/60"
                      aria-label="Filtrar tipo de multimedia"
                    >
                      <option value="all" className="bg-gray-800">
                        Todos
                      </option>
                      <option value="video" className="bg-gray-800">
                        Videos
                      </option>
                      <option value="youtube" className="bg-gray-800">
                        YouTube
                      </option>
                      <option value="audio" className="bg-gray-800">
                        Audio
                      </option>
                      <option value="imagen" className="bg-gray-800">
                        Imágenes
                      </option>
                    </select>
                  </div>

                  <div className="flex-1 relative">
                    <FaSearch className="absolute left-3 top-2.5 text-white/30 text-sm" />
                    <input
                      type="text"
                      placeholder="Buscar..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 bg-white/10 border border-white/10 rounded-lg text-sm text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-indigo-400/60"
                      aria-label="Buscar multimedia"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setViewMode("list")}
                      className={`p-2 rounded-lg transition-colors ${
                        viewMode === "list"
                          ? "bg-indigo-600 text-white"
                          : "bg-white/10 text-white/60 hover:text-white"
                      }`}
                      title="Vista lista"
                    >
                      <FaList />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("grid")}
                      className={`p-2 rounded-lg transition-colors ${
                        viewMode === "grid"
                          ? "bg-indigo-600 text-white"
                          : "bg-white/10 text-white/60 hover:text-white"
                      }`}
                      title="Vista grid"
                    >
                      <FaTh />
                    </button>
                  </div>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-1">
                  {loading && mediaFiles.length === 0 ? (
                    <div className="text-center py-10">
                      <div className="animate-spin rounded-full size-10 border-4 border-transparent border-t-indigo-400 border-r-indigo-400 mx-auto mb-3"></div>
                      <p className="text-white/60 text-sm">
                        Cargando biblioteca…
                      </p>
                    </div>
                  ) : filteredMedia.length === 0 ? (
                    <div className="text-center py-10">
                      <FaVideoSlash className="text-5xl text-white/25 mx-auto mb-3" />
                      <h3 className="text-base font-semibold text-white/60 mb-1">
                        {searchTerm
                          ? "No se encontraron resultados"
                          : "Biblioteca vacía"}
                      </h3>
                      <p className="text-white/40 text-sm">
                        {searchTerm
                          ? "Intenta con otros términos"
                          : "Sube un video, audio o imagen, o agrega un enlace de YouTube"}
                      </p>
                      {!searchTerm && (
                        <button
                          type="button"
                          onClick={handleFileUploadOptimizado}
                          disabled={loading}
                          className="mt-4 inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold transition-colors"
                        >
                          <FaUpload className="text-[10px]" /> Subir archivos
                        </button>
                      )}
                    </div>
                  ) : (
                    <div
                      className={`${
                        viewMode === "grid"
                          ? "grid grid-cols-1 sm:grid-cols-2 gap-3"
                          : "space-y-2"
                      }`}
                    >
                      {filteredMedia.map((media) => {
                        const isCurrentlyPlaying =
                          currentMedia?.id === media.id;

                        return (
                          <div
                            key={media.id}
                            className={`${
                              viewMode === "grid"
                                ? `bg-white/[0.04] rounded-lg overflow-hidden hover:bg-white/[0.08] transition-colors group cursor-pointer ${
                                    isCurrentlyPlaying
                                      ? "ring-2 ring-teal-400/70"
                                      : ""
                                  }`
                                : `flex items-center p-2 rounded-lg transition-colors hover:bg-white/[0.07] ${
                                    isCurrentlyPlaying
                                      ? "bg-teal-500/10 ring-1 ring-teal-400/40"
                                      : "bg-white/[0.03]"
                                  }`
                            }`}
                            onClick={() => playMedia(media)}
                            onKeyDown={(e) =>
                              e.key === "Enter" && playMedia(media)
                            }
                            role="button"
                            tabIndex={0}
                            aria-label={`Reproducir ${media.nombre}`}
                          >
                            {viewMode === "grid" ? (
                              <>
                                <div className="aspect-video bg-gray-800 relative overflow-hidden">
                                  {getMediaType(media) === "video" ? (
                                    <>
                                      <video
                                        src={media.url}
                                        className="w-full h-full object-cover"
                                        muted
                                        aria-label={`Video: ${media.nombre}`}
                                      />
                                      <div className="absolute inset-0 bg-gray-950/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                        <FaPlay className="text-white text-3xl" />
                                      </div>
                                    </>
                                  ) : getMediaType(media) === "youtube" ? (
                                    <div className="w-full h-full relative bg-gray-950">
                                      <img
                                        src={getYouTubeThumbnail(
                                          media.url || media.originalUrl,
                                        )}
                                        alt={getMediaName(media)}
                                        className="w-full h-full object-cover"
                                        onError={(e) => {
                                          e.target.style.display = "none";
                                          e.target.nextSibling.style.display =
                                            "flex";
                                        }}
                                      />
                                      <div className="hidden size-full bg-gradient-to-br from-red-600/20 to-red-800/20 items-center justify-center">
                                        <FaYoutube className="text-red-400 text-4xl" />
                                      </div>
                                      <div className="absolute inset-0 bg-gray-950/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                        <FaPlay className="text-white text-3xl" />
                                      </div>
                                    </div>
                                  ) : getMediaType(media) === "audio" ? (
                                    <div className="w-full h-full bg-gradient-to-br from-green-600/20 to-green-800/20 flex items-center justify-center">
                                      <FaMusic className="text-green-400 text-4xl" />
                                    </div>
                                  ) : (
                                    <img
                                      src={media.url}
                                      alt={getMediaName(media)}
                                      className="w-full h-full object-cover"
                                    />
                                  )}

                                  <div className="absolute top-2 left-2 flex gap-1 flex-wrap">
                                    {isCurrentlyPlaying && (
                                      <div className="bg-emerald-600 text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 animate-pulse">
                                        <FaPlay className="text-[10px]" />
                                        REPRODUCIENDO
                                      </div>
                                    )}
                                    {media.favorito && (
                                      <div className="bg-yellow-500 text-black px-2 py-1 rounded-full text-xs font-bold">
                                        <FaStar />
                                      </div>
                                    )}
                                    {media.isUrl && (
                                      <div className="bg-blue-500 text-white px-2 py-1 rounded-full text-xs font-bold">
                                        URL
                                      </div>
                                    )}
                                    {getMediaType(media) === "youtube" && (
                                      <div className="bg-red-500 text-white px-2 py-1 rounded-full text-xs font-bold">
                                        YT
                                      </div>
                                    )}
                                    {getMediaType(media) === "youtube" &&
                                      !hayInternet && (
                                        <div className="bg-orange-500 text-white px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                                          <FaExclamationTriangle className="text-[10px]" />
                                          SIN INTERNET
                                        </div>
                                      )}
                                  </div>

                                  {etiquetaTamano(media) && (
                                    <div className="absolute bottom-2 right-2 bg-gray-950/70 text-white px-2 py-1 rounded text-xs">
                                      {etiquetaTamano(media)}
                                    </div>
                                  )}
                                </div>

                                <div className="p-3">
                                  <h3 className="font-semibold text-white truncate mb-1">
                                    {getMediaName(media)}
                                  </h3>
                                  <div className="flex items-center justify-between text-sm text-gray-400">
                                    <span className="capitalize">
                                      {getMediaType(media)}
                                    </span>
                                    {media.reproducido > 0 && (
                                      <span className="flex items-center gap-1">
                                        <FaEye className="text-xs" />
                                        {media.reproducido}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </>
                            ) : (
                              <>
                                <div className="flex items-center gap-x-3 flex-1 min-w-0">
                                  <div className="w-16 h-10 bg-gray-800 rounded-lg overflow-hidden flex items-center justify-center flex-shrink-0 relative">
                                    {getMediaType(media) === "imagen" ||
                                    getMediaType(media) === "image" ? (
                                      <img
                                        src={media.url}
                                        alt={getMediaName(media)}
                                        className="w-full h-full object-cover"
                                        onError={(e) => {
                                          e.currentTarget.style.display =
                                            "none";
                                        }}
                                      />
                                    ) : getMediaType(media) === "youtube" ? (
                                      <>
                                        <img
                                          src={getYouTubeThumbnail(
                                            media.url || media.originalUrl,
                                          )}
                                          alt={getMediaName(media)}
                                          className="w-full h-full object-cover"
                                          onError={(e) => {
                                            e.currentTarget.style.display =
                                              "none";
                                          }}
                                        />
                                        <div className="absolute inset-0 bg-gray-950/25 flex items-center justify-center">
                                          <FaYoutube className="text-red-500" />
                                        </div>
                                      </>
                                    ) : getMediaType(media) === "video" ? (
                                      <>
                                        <video
                                          src={media.url}
                                          className="w-full h-full object-cover"
                                          muted
                                          playsInline
                                          preload="metadata"
                                        />
                                        <div className="absolute inset-0 bg-gray-950/25 flex items-center justify-center">
                                          <FaPlay className="text-white/90 text-sm" />
                                        </div>
                                      </>
                                    ) : (
                                      getMediaIcon(getMediaType(media))
                                    )}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <h3 className="font-medium text-white truncate text-sm">
                                      {getMediaName(media)}
                                    </h3>
                                    <div className="flex items-center gap-2 text-xs text-gray-400">
                                      <span className="capitalize">
                                        {getMediaType(media)}
                                      </span>
                                      {etiquetaTamano(media) && (
                                        <span>{etiquetaTamano(media)}</span>
                                      )}
                                      {media.favorito && (
                                        <FaStar className="text-yellow-400" />
                                      )}
                                      {getMediaType(media) === "youtube" && (
                                        <FaYoutube className="text-red-500" />
                                      )}
                                    </div>
                                  </div>
                                </div>
                                <div className="flex gap-x-1">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      toggleFavorite(media);
                                    }}
                                    className={`p-2 rounded transition-colors ${
                                      media.favorito
                                        ? "text-yellow-400"
                                        : "text-gray-400 hover:text-yellow-400"
                                    }`}
                                    title={
                                      media.favorito
                                        ? "Quitar de favoritos"
                                        : "Agregar a favoritos"
                                    }
                                  >
                                    {media.favorito ? (
                                      <FaStar />
                                    ) : (
                                      <FaRegStar />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      projectToScreenNew(media);
                                    }}
                                    className="p-2 text-emerald-400 hover:bg-emerald-900/30 rounded transition-colors"
                                    title="Proyectar"
                                  >
                                    <FaExpand />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      deleteMedia(media.id);
                                    }}
                                    className="p-2 text-red-400 hover:bg-red-900/30 rounded transition-colors"
                                    title="Eliminar"
                                  >
                                    <FaTrash />
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Reproductor y "A continuación" (derecha) */}
            <div className="order-1 xl:order-2 xl:col-span-8 2xl:col-span-9 min-h-0 overflow-y-auto custom-scrollbar">
              <div className="grid gap-4 2xl:grid-cols-[minmax(0,1fr)_340px] items-start">
                {/* ── Reproductor ── */}
                <section className="min-w-0 rounded-xl border border-slate-800 bg-slate-900/50 overflow-hidden">
                  {mediaForPlayer ? (
                    <>
                      {/* Título y datos */}
                      <div className="flex items-start justify-between gap-3 px-4 pt-4">
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-400">
                            {currentMedia
                              ? isPlaying
                                ? "Reproduciendo ahora"
                                : "En pausa"
                              : "Última reproducción"}
                          </p>
                          <h2 className="mt-0.5 text-lg font-semibold text-white truncate">
                            {getMediaName(mediaForPlayer)}
                          </h2>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 capitalize text-slate-300">
                              {getMediaType(mediaForPlayer)}
                            </span>
                            {etiquetaTamano(mediaForPlayer) && (
                              <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-slate-300">
                                {etiquetaTamano(mediaForPlayer)}
                              </span>
                            )}
                            {isMediaForPlayerYouTube && (
                              <span className="flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-red-300">
                                <FaYoutube /> YouTube
                              </span>
                            )}
                            {mediaForPlayer.isUrl && !isMediaForPlayerYouTube && (
                              <span className="flex items-center gap-1 rounded-full border border-blue-500/30 bg-blue-500/10 px-2 py-0.5 text-blue-300">
                                <FaLink /> Enlace
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleFavorite(mediaForPlayer)}
                          className={`shrink-0 rounded-lg p-2 transition-colors hover:bg-white/5 ${
                            mediaForPlayer.favorito
                              ? "text-yellow-400"
                              : "text-slate-500 hover:text-yellow-400"
                          }`}
                          title={
                            mediaForPlayer.favorito
                              ? "Quitar de favoritos"
                              : "Agregar a favoritos"
                          }
                        >
                          {mediaForPlayer.favorito ? <FaStar /> : <FaRegStar />}
                        </button>
                      </div>

                      {/* Vista previa (16:9, sin pasarse de la mitad del alto de la ventana) */}
                      <div className="px-4 pt-3">
                        <div
                          id="multimedia-preview-container"
                          className={`relative mx-auto flex aspect-video w-full max-w-[calc(50vh*1.7778)] items-center justify-center overflow-hidden rounded-lg border border-slate-800 ${
                            isMediaForPlayerYouTube ||
                            getMediaType(mediaForPlayer) === "video"
                              ? "bg-transparent"
                              : "bg-slate-950"
                          }`}
                        >
                          {/* Marcador vacío: <PersistentMediaPreview> (montado en
                              App.js) se posiciona encima de este recuadro con
                              position:fixed, sin desmontarse al navegar. */}
                          {isMediaForPlayerYouTube ||
                          getMediaType(mediaForPlayer) === "video" ? (
                            <div
                              id="multimedia-preview-portal-target"
                              className="h-full w-full"
                            />
                          ) : getMediaType(mediaForPlayer) === "audio" ? (
                            <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-teal-600/15 via-slate-950 to-slate-950 p-6 text-center">
                              <div
                                className={`flex size-20 items-center justify-center rounded-full border border-teal-400/30 bg-teal-500/10 ${
                                  currentMedia && isPlaying ? "animate-pulse" : ""
                                }`}
                              >
                                <FaMusic className="text-3xl text-teal-300" />
                              </div>
                              <p className="max-w-md truncate text-sm font-medium text-slate-200">
                                {getMediaName(mediaForPlayer)}
                              </p>
                              <p className="text-xs text-slate-500">
                                Audio — suena en este equipo
                              </p>
                            </div>
                          ) : getMediaType(mediaForPlayer) === "imagen" ? (
                            <img
                              src={
                                mediaForPlayer.validatedUrl || mediaForPlayer.url
                              }
                              alt={getMediaName(mediaForPlayer)}
                              className="max-h-full max-w-full object-contain"
                              onError={(e) => {
                                console.error("❌ Error cargando imagen:", e);
                                showError(
                                  `Error cargando imagen: ${getMediaName(
                                    mediaForPlayer,
                                  )}<br/>📁 Verifique que el archivo existe en multimedia/`,
                                );
                              }}
                            />
                          ) : null}
                        </div>
                      </div>

                      {/* Barra de avance */}
                      {esReproducible(mediaForPlayer) && (
                        <div className="flex items-center gap-3 px-4 pt-3">
                          <span className="w-10 text-right text-xs tabular-nums text-slate-400">
                            {formatTime(currentMedia ? currentTime : 0)}
                          </span>
                          <input
                            type="range"
                            min="0"
                            max={duration > 0 ? duration : 1}
                            step="0.1"
                            value={
                              currentMedia && duration > 0
                                ? Math.min(currentTime, duration)
                                : 0
                            }
                            disabled={!currentMedia || !(duration > 0)}
                            onChange={(e) => seek(Number(e.target.value))}
                            className="flex-1 accent-teal-400 disabled:opacity-40"
                            aria-label="Posición de la reproducción"
                          />
                          <span className="w-10 text-xs tabular-nums text-slate-400">
                            {formatTime(duration)}
                          </span>
                        </div>
                      )}

                      {/* Controles */}
                      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => avanzar(-1)}
                            disabled={!hayAnterior}
                            className="rounded-full border border-white/10 bg-white/5 p-2.5 text-slate-200 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
                            title="Anterior"
                            aria-label="Anterior"
                          >
                            <FaStepBackward />
                          </button>
                          <button
                            type="button"
                            onClick={handleTogglePlayPause}
                            className="rounded-full bg-white p-3.5 text-slate-900 transition-colors hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                            title={isPlaying ? "Pausar" : "Reproducir"}
                            aria-label={isPlaying ? "Pausar" : "Reproducir"}
                          >
                            {isPlaying ? (
                              <FaPause className="text-lg" />
                            ) : (
                              <FaPlay className="text-lg" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={stopGlobal}
                            className="rounded-full border border-white/10 bg-white/5 p-2.5 text-slate-200 transition-colors hover:bg-white/10"
                            title="Detener"
                            aria-label="Detener"
                          >
                            <FaStop />
                          </button>
                          <button
                            type="button"
                            onClick={() => avanzar(1)}
                            disabled={!haySiguiente}
                            className="rounded-full border border-white/10 bg-white/5 p-2.5 text-slate-200 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
                            title="Siguiente"
                            aria-label="Siguiente"
                          >
                            <FaStepForward />
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => projectToScreenNew(mediaForPlayer)}
                            className="flex h-9 items-center gap-2 rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-500"
                            title="Proyectar en pantalla completa"
                          >
                            <FaExpand /> Proyectar
                          </button>
                          <button
                            type="button"
                            onClick={clearProjector}
                            className="flex h-9 items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 text-xs font-semibold text-slate-200 transition-colors hover:bg-red-600/80"
                            title="Quitar lo proyectado"
                          >
                            <FaTimes /> Limpiar pantalla
                          </button>
                          {mediaForPlayer.originalUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                copyToClipboard(mediaForPlayer.originalUrl)
                              }
                              className="flex h-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 px-3 text-slate-200 transition-colors hover:bg-white/10"
                              title="Copiar URL original"
                              aria-label="Copiar URL original"
                            >
                              <FaCopy />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Volumen y reproducción automática */}
                      <div className="grid gap-4 border-t border-slate-800 bg-slate-950/40 px-4 py-3 md:grid-cols-2">
                        <div className="flex items-center gap-3">
                          <FaVolumeUp className="shrink-0 text-slate-400" />
                          <input
                            type="range"
                            min="0"
                            max="100"
                            value={volume}
                            onChange={(e) => setVolume(Number(e.target.value))}
                            className="flex-1 accent-teal-400"
                            aria-label="Volumen"
                          />
                          <span className="w-10 text-right text-xs tabular-nums text-slate-400">
                            {volume}%
                          </span>
                        </div>
                        <div className="flex flex-col gap-2.5">
                          <Interruptor
                            activo={autoAvanzar}
                            onChange={setAutoAvanzar}
                            etiqueta="Reproducir la siguiente automáticamente"
                            descripcion="Al terminar, suena la que sigue en la lista"
                          />
                          <Interruptor
                            activo={repetirLista}
                            onChange={setRepetirLista}
                            etiqueta="Repetir la lista"
                            descripcion="Al llegar al final, vuelve a empezar"
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="px-6 py-14 text-center">
                      <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full border border-white/10 bg-white/5">
                        <FaPlay className="text-xl text-slate-500" />
                      </div>
                      <h3 className="text-base font-semibold text-slate-200">
                        Elige algo para reproducir
                      </h3>
                      <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
                        Toca un archivo de la biblioteca para escucharlo o
                        verlo aquí, y usa <strong className="text-slate-300">Proyectar</strong>{" "}
                        para mostrarlo en la pantalla.
                      </p>
                      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={handleFileUploadOptimizado}
                          disabled={loading}
                          className="flex h-8 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-indigo-500 disabled:opacity-40"
                        >
                          <FaUpload className="text-[10px]" /> Subir archivos
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowUrlModal(true)}
                          className="flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10"
                        >
                          <FaLink className="text-[10px]" /> Agregar enlace
                        </button>
                      </div>
                      <div className="mx-auto mt-6 max-w-md border-t border-slate-800 pt-4">
                        <Interruptor
                          activo={autoAvanzar}
                          onChange={setAutoAvanzar}
                          etiqueta="Reproducir la siguiente automáticamente"
                          descripcion="Al terminar un audio o video, suena el que sigue en la lista"
                        />
                      </div>
                    </div>
                  )}
                </section>

                {/* ── A continuación ── */}
                <aside className="min-w-0 rounded-xl border border-slate-800 bg-slate-900/50">
                  <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-3">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                      <FaListUl className="text-xs text-teal-400" />
                      A continuación
                    </h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        autoAvanzar
                          ? "border border-teal-500/30 bg-teal-500/10 text-teal-300"
                          : "border border-white/10 bg-white/5 text-slate-500"
                      }`}
                    >
                      {autoAvanzar ? "Automático" : "Manual"}
                    </span>
                  </div>

                  {proximos.length === 0 ? (
                    <p className="px-4 pb-4 text-xs leading-relaxed text-slate-500">
                      {listaReproducible.length === 0
                        ? "No hay audios, videos ni enlaces de YouTube en la lista actual."
                        : "No hay más elementos después de este. Activa «Repetir la lista» para volver a empezar."}
                    </p>
                  ) : (
                    <ul className="px-2 pb-2">
                      {proximos.map((media, i) => (
                        <li key={`${media.id}-${i}`}>
                          <button
                            type="button"
                            onClick={() => playMedia(media)}
                            className="group flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/5"
                          >
                            <span className="w-4 shrink-0 text-center text-[11px] tabular-nums text-slate-600">
                              {i + 1}
                            </span>
                            <span className="relative flex h-9 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-slate-800">
                              {getMediaType(media) === "youtube" ? (
                                <img
                                  src={getYouTubeThumbnail(media.url || media.originalUrl)}
                                  alt=""
                                  className="h-full w-full object-cover"
                                  onError={(e) => {
                                    e.currentTarget.style.display = "none";
                                  }}
                                />
                              ) : getMediaType(media) === "video" ? (
                                <video
                                  src={media.url}
                                  className="h-full w-full object-cover"
                                  muted
                                  playsInline
                                  preload="metadata"
                                />
                              ) : (
                                getMediaIcon(getMediaType(media))
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm text-slate-100">
                                {getMediaName(media)}
                              </span>
                              <span className="block text-[11px] capitalize text-slate-500">
                                {getMediaType(media)}
                              </span>
                            </span>
                            <FaPlay className="shrink-0 text-[10px] text-slate-600 transition-colors group-hover:text-teal-300" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  <p className="border-t border-slate-800 px-4 py-2.5 text-[11px] leading-relaxed text-slate-500">
                    Sigue el orden de la biblioteca (con el filtro y la
                    búsqueda actuales). Las imágenes no entran en la lista.
                  </p>
                </aside>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* ✨ MODAL PARA AGREGAR URL */}
      {showUrlModal && (
        <div className="fixed inset-0 bg-gray-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900/95 backdrop-blur border border-slate-700/50 rounded-2xl shadow-2xl w-full max-w-md">
            <div className="p-6 border-b border-slate-700/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-x-3">
                  <div className="bg-indigo-500/15 p-3 rounded-full">
                    <FaLink className="text-indigo-300 text-xl" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">
                      Agregar enlace
                    </h2>
                    <p className="text-gray-400 text-sm">
                      YouTube, videos, audio o imágenes
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowUrlModal(false);
                    setUrlInput("");
                    setUrlTitle("");
                  }}
                  className="text-gray-400 hover:text-white transition-colors p-2"
                >
                  <FaTimes />
                </button>
              </div>
            </div>

            <div className="p-6">
              <div className="space-y-4">
                {/* Campo de título */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Título personalizado
                  </label>
                  <input
                    type="text"
                    value={urlTitle}
                    onChange={(e) => setUrlTitle(e.target.value)}
                    placeholder="Ej: Música de adoración, Predicación especial..."
                    className="w-full p-3 bg-white/10 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition-all duration-300"
                    onKeyPress={(e) =>
                      e.key === "Enter" &&
                      document.getElementById("url-input").focus()
                    }
                  />
                </div>

                {/* Campo de URL */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    URL del contenido multimedia
                  </label>
                  <input
                    id="url-input"
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://youtube.com/watch?v=... o https://ejemplo.com/video.mp4"
                    className="w-full p-3 bg-white/10 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition-all duration-300"
                    onKeyPress={(e) => e.key === "Enter" && handleUrlSubmit()}
                  />
                </div>

                {/* Vista previa del tipo de URL */}
                {urlInput && (
                  <div className="bg-gray-700/30 p-3 rounded-lg">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-white font-semibold">
                        Vista previa:
                      </span>
                      {isYouTubeUrl(urlInput) ? (
                        <span className="bg-red-500/20 text-red-500 text-xs rounded-full px-2 py-1">
                          YouTube
                        </span>
                      ) : (
                        <span className="bg-blue-500/20 text-blue-500 text-xs rounded-full px-2 py-1">
                          URL Normal
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Botones de acción */}
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowUrlModal(false)}
                    className="flex-1 px-4 py-2 bg-gray-700 rounded-lg text-gray-300 hover:bg-gray-600 transition-all duration-300"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleUrlSubmit}
                    className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
                  >
                    <FaLink />
                    Agregar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default Multimedia;
