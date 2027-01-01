const { contextBridge, ipcRenderer } = require("electron");


contextBridge.exposeInMainWorld("electron", {
  // Proyección
  enviarHimno: (parrafo) => ipcRenderer.send("proyectar-himno", parrafo),
  cerrarProyector: () => ipcRenderer.send("cerrar-proyector"),

  // Gestión de himnos
  agregarHimno: (himno) => ipcRenderer.invoke("agregar-himno", himno),
  obtenerHimnos: () => ipcRenderer.invoke("obtener-himnos"),
  obtenerHimnoPorId: (id) => ipcRenderer.invoke("obtener-himno-por-id", id),

  // Favoritos
  marcarFavorito: (id, favorito) =>
    ipcRenderer.invoke("marcar-favorito", { id, favorito }),
  eliminarFavorito: (id) => ipcRenderer.invoke("eliminar-favorito", id),
  obtenerFavoritos: () => ipcRenderer.invoke("obtener-favoritos"),

  // Funciones de multimedia
  obtenerMultimedia: () => ipcRenderer.invoke('db-obtener-multimedia'),
  agregarMultimedia: (multimediaData) => ipcRenderer.invoke('db-agregar-multimedia', multimediaData),
  eliminarMultimedia: (id) => ipcRenderer.invoke('db-eliminar-multimedia', id),
  actualizarMultimedia: (multimediaData) => ipcRenderer.invoke('db-actualizar-multimedia', multimediaData),
  actualizarFavoritoMultimedia: (id, favorito) => ipcRenderer.invoke('db-actualizar-favorito-multimedia', id, favorito),
  incrementarReproducido: (id) => ipcRenderer.invoke('db-incrementar-reproducido', id),
  obtenerMultimediaFavoritos: () => ipcRenderer.invoke('db-obtener-multimedia-favoritos'),
  obtenerMultimediaPorTipo: (tipo) => ipcRenderer.invoke('db-obtener-multimedia-por-tipo', tipo),
  verificarArchivoDuplicado: (datos) => ipcRenderer.invoke('verificar-archivo-duplicado', datos),

  // ✨ NUEVAS FUNCIONES PARA MULTIMEDIA ACTIVA (SIGUIENDO PATRÓN DE FONDOS)
  establecerMultimediaActiva: (multimediaData) => ipcRenderer.invoke('establecer-multimedia-activa', multimediaData),
  obtenerMultimediaActiva: () => ipcRenderer.invoke('obtener-multimedia-activa'),
  limpiarMultimediaActiva: () => ipcRenderer.invoke('limpiar-multimedia-activa'),

  // ✨FUNCIÓN NECESARIA PARA PROCESAR ARCHIVOS
  procesarArchivosMultimedia: (filePaths) => ipcRenderer.invoke('procesar-archivos-multimedia', filePaths),
  // ✨ PROCESAR ARCHIVO INDIVIDUAL MULTIMEDIA (BASE64)
  procesarArchivoMultimedia: (fileData) => ipcRenderer.invoke('procesar-archivo-multimedia', fileData),
  "procesar-archivo-multimedia": (fileData) => ipcRenderer.invoke('procesar-archivo-multimedia', fileData),
  // ✨ NUEVOS MÉTODOS OPTIMIZADOS PARA ARCHIVOS GRANDES
  seleccionarArchivosMultimedia: () => ipcRenderer.invoke('seleccionar-archivos-multimedia'),
  procesarArchivosPorRuta: (filePaths) => ipcRenderer.invoke('procesar-archivos-por-ruta', filePaths),
  procesarImagenesDiapositiva: (filePaths) => ipcRenderer.invoke('procesar-imagenes-diapositiva', filePaths),
  guardarImagenDiapositiva: (nombre, bytes) => ipcRenderer.invoke('guardar-imagen-diapositiva', nombre, bytes),


  // Función para proyectar multimedia
  proyectarMultimedia: (mediaData) => ipcRenderer.invoke('proyectar-multimedia', mediaData),
  limpiarProyector: () => ipcRenderer.invoke('limpiar-proyector'),

  // ✨ NUEVA FUNCIÓN ESPECÍFICA PARA ENVIAR MULTIMEDIA
  enviarMultimedia: (mediaData) => ipcRenderer.send('proyectar-multimedia-directo', mediaData),

  // Canales permitidos para send genérico (usado por renderer para IPC directo)
  send: (channel, data) => {
    const validChannels = [
      'control-biblia-preview-response',
      'multimedia-playback-status',
      'proyector-control-multimedia',
      'proyector-control-ack',
      'proyector-ready',
      'proyectar-multimedia-data',
      'limpiar-proyector',
      'proyector-play',
      'proyector-pause',
      'proyector-stop',
      'proyector-limpiar',
    ];
    if (validChannels.includes(channel)) {
      ipcRenderer.send(channel, data);
    } else {
      console.warn(`[Preload] Canal send bloqueado: ${channel}`);
    }
  },

  // ====================================
  // APIs DE CONTROL MULTIMEDIA AL PROYECTOR
  // ====================================
  proyectorControlMultimedia: (payload) =>
    ipcRenderer.send("proyector-control-multimedia", payload),
  proyectorPlay: () => ipcRenderer.send("proyector-play"),
  proyectorPause: () => ipcRenderer.send("proyector-pause"),
  proyectorStop: () => ipcRenderer.send("proyector-stop"),
  proyectorLimpiar: () => ipcRenderer.send("proyector-limpiar"),

  // Debug
  debugLog: (message, data) =>
    ipcRenderer.send("debug-log", { message, data, ts: Date.now() }),

  // Fondos
  seleccionarFondo: () => ipcRenderer.invoke("seleccionar-fondo"),
  agregarFondo: (fondo) => ipcRenderer.invoke("agregar-fondo", fondo),
  obtenerFondos: () => ipcRenderer.invoke("obtener-fondos"),
  obtenerFondoActivo: () => ipcRenderer.invoke("obtener-fondo-activo"),
  establecerFondoActivo: (id) => ipcRenderer.invoke("establecer-fondo-activo", id),
  obtenerFondoEspera: () => ipcRenderer.invoke("obtener-fondo-espera"),
  establecerFondoEspera: (id) => ipcRenderer.invoke("establecer-fondo-espera", id),
  quitarFondoEspera: () => ipcRenderer.invoke("quitar-fondo-espera"),
  actualizarFondo: (fondo) => ipcRenderer.invoke("actualizar-fondo", fondo),
  eliminarFondo: (id) => ipcRenderer.invoke("eliminar-fondo", id),
  notificarFondoActivo: (fondo) => ipcRenderer.send("fondo-activo-cambiado", fondo),
  copiarArchivoAFondos: (sourcePath) => ipcRenderer.invoke("copiarArchivoAFondos", sourcePath),
  getAppPath: () => ipcRenderer.sendSync("get-app-path"), // Obtener ruta de la aplicación

  //Enviar versiculo
  enviarVersiculo: (versiculo) => ipcRenderer.send("proyectar-versiculo", versiculo),

  // Modo lejos (texto dividido en partes por el proyector — ipc/partesProyector.js)
  // cambiarParte(+1|-1) → Promise<boolean>: true si cambió de parte.
  cambiarParte: (direccion) => ipcRenderer.invoke("proyector-cambiar-parte", direccion),
  obtenerPartes: () => ipcRenderer.invoke("proyector-obtener-partes"),
  // Usado por la ventana del proyector para avisar {parte, total}
  reportarPartes: (info) => ipcRenderer.send("proyector-partes", info),
  responderDivision: (respuesta) => ipcRenderer.send("proyector-division", respuesta),

  // Temporizador dedicado (sin animaciones de himno)
  proyectarTemporizador: (data) => ipcRenderer.send("proyectar-temporizador", data),

  // ====================================
  // TIMER PERSISTENTE (main process)
  // Estos métodos permiten que el timer sobreviva la navegación entre páginas
  // ====================================
  timerEstado:    ()       => ipcRenderer.invoke('timer-estado'),
  timerIniciar:   (data)   => ipcRenderer.invoke('timer-iniciar',    data),
  timerPausar:    ()       => ipcRenderer.invoke('timer-pausar'),
  timerReiniciar: (data)   => ipcRenderer.invoke('timer-reiniciar',  data),
  timerProyectar: (data)   => ipcRenderer.invoke('timer-proyectar',  data),
  timerDetener:   ()       => ipcRenderer.invoke('timer-detener'),
  timerSetMensaje:(data)   => ipcRenderer.invoke('timer-set-mensaje', data),
  timerSetFondo:  (data)   => ipcRenderer.invoke('timer-set-fondo',   data),

  //Eliminar y actualizar himnos
  actualizarHimno: (himno) => ipcRenderer.invoke("actualizar-himno", himno),
  eliminarHimno: (id) => ipcRenderer.invoke("eliminar-himno", id),

  // ====================================
  // APIs DEL PROYECTOR - NUEVAS
  // ====================================
  abrirProyector: () => ipcRenderer.invoke("abrir-proyector"),

  // Canales permitidos para invoke genérico (fallback usado por renderer)
  invoke: (channel, ...args) => {
    const validChannels = [
      'proyectar-multimedia',
      'limpiar-proyector',
    ];
    if (validChannels.includes(channel)) {
      return ipcRenderer.invoke(channel, ...args);
    }
    console.warn(`[Preload] Canal invoke bloqueado: ${channel}`);
    return Promise.reject(new Error(`Canal no permitido: ${channel}`));
  },

  // ✨ NUEVAS FUNCIONES PARA EL MENÚ MEJORADO
  obtenerInfoApp: () => ipcRenderer.invoke("obtener-info-app"),
  controlarZoom: (accion) => ipcRenderer.invoke("controlar-zoom", accion),
  toggleFullscreen: () => ipcRenderer.invoke("toggle-fullscreen"),

  // ====================================
  // APIs DE CONFIGURACIÓN - NUEVAS
  // ====================================
  obtenerConfiguracion: () => ipcRenderer.invoke("obtener-configuracion"),
  guardarConfiguracion: (configuracion) => ipcRenderer.invoke("guardar-configuracion", configuracion),
  restaurarConfiguracionDefecto: () => ipcRenderer.invoke("restaurar-configuracion-defecto"),
  obtenerConfiguracionPorClave: (clave) => ipcRenderer.invoke("obtener-configuracion-clave", clave),
  actualizarConfiguracionPorClave: (clave, valor) => ipcRenderer.invoke("actualizar-configuracion-clave", clave, valor),
  guardarLogo: (archivoBuffer) => ipcRenderer.invoke("guardar-logo", archivoBuffer),

  // ====================================
  // APIs DE ACTUALIZACIÓN AUTOMÁTICA
  // ====================================
  checkForUpdates: () => ipcRenderer.invoke("check-for-updates"),
  downloadUpdate: () => ipcRenderer.invoke("download-update"),
  installUpdate: () => ipcRenderer.invoke("install-update"),
  getAppVersion: () => ipcRenderer.invoke("get-app-version"),

  // Eventos
  on: (channel, callback) => {
    const validChannels = [
      "mostrar-himno",
      "mostrar-versiculo",
      "mostrar-temporizador",
      "timer-tick",
      "mostrar-multimedia",
      "fondo-seleccionado",
      "actualizar-fondo-activo",
      "actualizar-fondo-espera",
      "limpiar-proyector",
      "configuracion-actualizada", // ✨ NUEVO CANAL
      "proyectar-slide-data", // ✨ Canal para slides individuales
      "proyectar-multimedia-data", // ✨ Canal para enviar multimedia al proyector

      // Multimedia activa (proyector)
      "actualizar-multimedia-activa",
      "limpiar-multimedia-activa",

      // Control remoto multimedia (proyector)
      "control-multimedia",
      "navegar-a-ruta", // ✨ Canal para navegación desde menú
      "abrir-buscador-biblia", // ✨ Canal para abrir buscador de Biblia
      "seleccionar-libro-biblia", // ✨ Canal para seleccionar libro bíblico
      "control-biblia-proyectar", // ✨ Control remoto (móvil) para proyectar Biblia
      "control-biblia-preview", // ✨ Vista previa (móvil) para mostrar anterior/actual/siguiente
      "proyector-partes", // modo lejos: {parte,total} hacia la ventana principal
      "cambiar-parte", // modo lejos: ±1 hacia el proyector
      "dividir-textos", // modo lejos: la app móvil pregunta cómo se dividiría

      // Actualización automática
      "update-checking",
      "update-available",
      "update-not-available",
      "update-error",
      "update-download-progress",
      "update-downloaded",
      "check-updates-manual",

      // Modo un solo monitor
      "proyector-modo-unico-monitor",

      // Control remoto: reproducir multimedia "solo audio" en el escritorio (sin proyectar)
      "solo-audio-play",
      "solo-audio-control",
    ];

    // Devuelve una función para desuscribirse. USARLA en vez de removeListener:
    // contextBridge entrega una copia nueva del callback en cada llamada, así
    // que removeListener(canal, mismaFuncion) nunca encontraba el listener
    // original y los handlers se acumulaban (medido: 11 'navegar-a-ruta').
    if (validChannels.includes(channel)) {
      const envoltorio = (event, ...args) => callback(event, ...args);
      ipcRenderer.on(channel, envoltorio);
      return () => ipcRenderer.removeListener(channel, envoltorio);
    }
    return () => {};
  },

  removeListener: (channel, callback) => {
    const validChannels = [
      "mostrar-himno",
      "mostrar-versiculo",
      "mostrar-temporizador",
      "mostrar-multimedia",
      "fondo-seleccionado",
      "actualizar-fondo-activo",
      "actualizar-fondo-espera",
      "limpiar-proyector",
      "configuracion-actualizada",
      "proyectar-slide-data",
      "proyectar-multimedia-data",

      "actualizar-multimedia-activa",
      "limpiar-multimedia-activa",
      "control-multimedia",
      "navegar-a-ruta",
      "abrir-buscador-biblia",
      "seleccionar-libro-biblia",
      "control-biblia-proyectar",
      "control-biblia-preview",
      "proyector-partes", // modo lejos: {parte,total} hacia la ventana principal
      "cambiar-parte", // modo lejos: ±1 hacia el proyector
      "dividir-textos", // modo lejos: la app móvil pregunta cómo se dividiría

      // Actualización automática
      "update-checking",
      "update-available",
      "update-not-available",
      "update-error",
      "update-download-progress",
      "update-downloaded",
      "check-updates-manual",

      "solo-audio-play",
      "solo-audio-control",
    ];
    if (validChannels.includes(channel)) {
      ipcRenderer.removeListener(channel, callback);
    }
  },

  removeAllListeners: (channel) => {
    const validChannels = [
      "mostrar-himno",
      "mostrar-versiculo",
      "mostrar-temporizador",
      "mostrar-multimedia",
      "fondo-seleccionado",
      "actualizar-fondo-activo",
      "actualizar-fondo-espera",
      "limpiar-proyector",
      "configuracion-actualizada", // ✨ NUEVO CANAL
      "proyectar-slide-data", // ✨ Canal para slides individuales
      "proyectar-multimedia-data", // ✨ Canal para enviar multimedia al proyector

      "actualizar-multimedia-activa",
      "limpiar-multimedia-activa",
      "control-multimedia",
      "navegar-a-ruta", // ✨ Canal para navegación desde menú
      "abrir-buscador-biblia", // ✨ Canal para abrir buscador de Biblia
      "seleccionar-libro-biblia", // ✨ Canal para seleccionar libro bíblico
      "control-biblia-proyectar", // ✨ Control remoto (móvil) para proyectar Biblia
      "control-biblia-preview", // ✨ Vista previa (móvil) para mostrar anterior/actual/siguiente
      "proyector-partes", // modo lejos: {parte,total} hacia la ventana principal
      "cambiar-parte", // modo lejos: ±1 hacia el proyector
      "dividir-textos", // modo lejos: la app móvil pregunta cómo se dividiría

      // Actualización automática
      "update-checking",
      "update-available",
      "update-not-available",
      "update-error",
      "update-download-progress",
      "update-downloaded",
      "check-updates-manual",

      "solo-audio-play",
      "solo-audio-control",
    ];

    if (validChannels.includes(channel)) {
      ipcRenderer.removeAllListeners(channel);
    }
  },

  onFondoActivoCambiado: (callback) => ipcRenderer.on("actualizar-fondo-activo", (event, fondo) => callback(fondo)),
  removeFondoActivoListener: () => ipcRenderer.removeAllListeners("actualizar-fondo-activo"),

  // Abrir enlace externo
  abrirEnlaceExterno: (url) => ipcRenderer.invoke('abrir-enlace-externo', url),

  // Info de monitores (asistente de configuración inicial)
  obtenerInfoMonitores: () => ipcRenderer.invoke('obtener-info-monitores'),

  // Respaldo y restauración de datos
  exportarRespaldo: (opciones) => ipcRenderer.invoke('exportar-respaldo', opciones),
  restaurarRespaldo: () => ipcRenderer.invoke('restaurar-respaldo'),

  // ✨ IPC RENDERER PARA ESCUCHAR EVENTOS DEL PROYECTOR
  ipcRenderer: {
    on: (channel, func) => {
      const validChannels = [
        'mostrar-presentacion',
        'cambiar-slide',
        'detener-presentacion',
        'mostrar-multimedia',
        'limpiar-proyector',
        'proyectar-slide-data',
        'proyectar-multimedia-data',
        'actualizar-multimedia-activa',  // ✨ AGREGADO: Canal crítico para multimedia activa
        'limpiar-multimedia-activa',     // ✨ AGREGADO: Canal para limpiar multimedia activa
        'control-multimedia',            // ✨ AGREGADO: Canal para control remoto
        'navegar-a-ruta'                 // ✨ Canal para navegación desde menú
      ];
      if (validChannels.includes(channel)) {
        console.log(`🔗 [Preload] Registrando listener para canal: ${channel}`);
        ipcRenderer.on(channel, func);
      } else {
        console.warn(`⚠️ [Preload] Canal no válido: ${channel}`);
      }
    },
    removeListener: (channel, func) => {
      const validChannels = [
        'mostrar-presentacion',
        'cambiar-slide',
        'detener-presentacion',
        'mostrar-multimedia',
        'limpiar-proyector',
        'proyectar-slide-data',
        'proyectar-multimedia-data',
        'actualizar-multimedia-activa',  // ✨ AGREGADO: Canal crítico para multimedia activa
        'limpiar-multimedia-activa',     // ✨ AGREGADO: Canal para limpiar multimedia activa
        'control-multimedia',            // ✨ AGREGADO: Canal para control remoto
        'navegar-a-ruta'                 // ✨ Canal para navegación desde menú
      ];
      if (validChannels.includes(channel)) {
        console.log(`🧹 [Preload] Removiendo listener para canal: ${channel}`);
        ipcRenderer.removeListener(channel, func);
      }
    },
    // ✨ AGREGADO: Método off para compatibilidad
    off: (channel, func) => {
      const validChannels = [
        'mostrar-presentacion',
        'cambiar-slide',
        'detener-presentacion',
        'mostrar-multimedia',
        'limpiar-proyector',
        'proyectar-slide-data',
        'proyectar-multimedia-data',
        'actualizar-multimedia-activa',
        'limpiar-multimedia-activa',
        'control-multimedia',            // ✨ AGREGADO: Canal para control remoto
        'navegar-a-ruta'                 // ✨ Canal para navegación desde menú
      ];
      if (validChannels.includes(channel)) {
        console.log(`🧹 [Preload] Removiendo listener (off) para canal: ${channel}`);
        ipcRenderer.off(channel, func);
      }
    }
  },

  // ====================================
  // ÓRDENES DE SERVICIO
  // ====================================
  obtenerOrdenesServicio: () => ipcRenderer.invoke("obtener-ordenes-servicio"),
  obtenerOrdenServicio: (id) => ipcRenderer.invoke("obtener-orden-servicio", id),
  agregarOrdenServicio: (data) => ipcRenderer.invoke("agregar-orden-servicio", data),
  actualizarOrdenServicio: (data) => ipcRenderer.invoke("actualizar-orden-servicio", data),
  eliminarOrdenServicio: (id) => ipcRenderer.invoke("eliminar-orden-servicio", id),

  // ====================================
  // ANUNCIOS
  // ====================================
  obtenerAnuncios: () => ipcRenderer.invoke("obtener-anuncios"),
  agregarAnuncio: (data) => ipcRenderer.invoke("agregar-anuncio", data),
  actualizarAnuncio: (data) => ipcRenderer.invoke("actualizar-anuncio", data),
  eliminarAnuncio: (id) => ipcRenderer.invoke("eliminar-anuncio", id),
  reordenarAnuncios: (ids) => ipcRenderer.invoke("reordenar-anuncios", ids),

  // ====================================
  // TERCIO INFERIOR (lower third OBS)
  // ====================================
  obtenerOradores: () => ipcRenderer.invoke("obtener-oradores"),
  agregarOrador: (data) => ipcRenderer.invoke("agregar-orador", data),
  actualizarOrador: (data) => ipcRenderer.invoke("actualizar-orador", data),
  eliminarOrador: (id) => ipcRenderer.invoke("eliminar-orador", id),
  mostrarTercioInferior: (data) => ipcRenderer.invoke("mostrar-tercio-inferior", data),
  cambiarPlantillaTercioInferior: (plantilla) => ipcRenderer.invoke("cambiar-plantilla-tercio-inferior", plantilla),
  cambiarDisenoTercioInferior: (diseno) => ipcRenderer.invoke("cambiar-diseno-tercio-inferior", diseno),
  ocultarTercioInferior: () => ipcRenderer.invoke("ocultar-tercio-inferior"),

  // ====================================
  // PRESENTACIONES (secuencias de imágenes navegables)
  // ====================================
  seleccionarImagenes: () => ipcRenderer.invoke("seleccionar-imagenes"),
  obtenerPresentaciones: () => ipcRenderer.invoke("obtener-presentaciones"),
  agregarPresentacion: (data) => ipcRenderer.invoke("agregar-presentacion", data),
  actualizarPresentacion: (data) => ipcRenderer.invoke("actualizar-presentacion", data),
  eliminarPresentacion: (id) => ipcRenderer.invoke("eliminar-presentacion", id),
  actualizarDiapositivaActiva: (data) => ipcRenderer.invoke("actualizar-diapositiva-activa", data),
});

// ✨ AGREGAR ALIAS PARA COMPATIBILIDAD CON electronAPI
contextBridge.exposeInMainWorld("electronAPI", {
  // Funciones de multimedia
  obtenerMultimedia: () => ipcRenderer.invoke('db-obtener-multimedia'),
  agregarMultimedia: (multimediaData) => ipcRenderer.invoke('db-agregar-multimedia', multimediaData),
  eliminarMultimedia: (id) => ipcRenderer.invoke('db-eliminar-multimedia', id),
  procesarArchivosMultimedia: (filePaths) => ipcRenderer.invoke('procesar-archivos-multimedia', filePaths),
  procesarArchivoMultimedia: (fileData) => ipcRenderer.invoke('procesar-archivo-multimedia', fileData),
  // ✨ MÉTODOS OPTIMIZADOS PARA ARCHIVOS GRANDES
  seleccionarArchivosMultimedia: () => ipcRenderer.invoke('seleccionar-archivos-multimedia'),
  procesarArchivosPorRuta: (filePaths) => ipcRenderer.invoke('procesar-archivos-por-ruta', filePaths),
  procesarImagenesDiapositiva: (filePaths) => ipcRenderer.invoke('procesar-imagenes-diapositiva', filePaths),
  guardarImagenDiapositiva: (nombre, bytes) => ipcRenderer.invoke('guardar-imagen-diapositiva', nombre, bytes),
  actualizarFavoritoMultimedia: (id, favorito) => ipcRenderer.invoke('db-actualizar-favorito-multimedia', id, favorito),
  incrementarReproducido: (id) => ipcRenderer.invoke('db-incrementar-reproducido', id),
  enviarLog: (mensaje) => ipcRenderer.send('log-to-terminal', mensaje),

  // ✨ NUEVA FUNCIÓN PARA VERIFICAR DUPLICADOS CON DEBUG
  verificarArchivoDuplicado: (datos) => {
    // console.log('🔗 [PRELOAD] Llamando verificar-archivo-duplicado con datos:', datos);
    const resultado = ipcRenderer.invoke('verificar-archivo-duplicado', datos);
    resultado.then(res => {
      // console.log('🔗 [PRELOAD] Respuesta del main process:', res);
    }).catch(err => {
      console.error('🔗 [PRELOAD] Error en verificar-archivo-duplicado:', err);
    });
    return resultado;
  },

  // ✨ MÉTODO DE PRUEBA PARA DEBUG IPC
  testDuplicado: (datos) => {
    return ipcRenderer.invoke('test-duplicado', datos);
  },
});
