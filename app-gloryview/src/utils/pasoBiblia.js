// Qué pasa al tocar Anterior, Siguiente o una tarjeta de la Biblia. Funciones sin
// pantalla (se prueban en tests/movil-logica.test.js).

// Lo que informa GET /api/proyector/partes (también una compu vieja, sin textos)
export const normalizarPartes = (json) => {
  const total = Math.max(1, Number(json?.total) || 1);
  const parte = Math.min(total, Math.max(1, Number(json?.parte) || 1));
  const textos = Array.isArray(json?.textos) ? json.textos.map(String) : [];
  return {
    parte,
    total,
    // Recién cambiada la parte, `texto` llega vacío: sale de la lista
    texto: (typeof json?.texto === 'string' && json.texto) || textos[parte - 1] || '',
    referencia: typeof json?.referencia === 'string' ? json.referencia : '',
    textos,
  };
};

// direccion: -1 (Anterior) o +1 (Siguiente).
// visto: versículo del capítulo que está en el proyector; enVista: el de la vista previa.
export const pasoBiblia = async ({
  direccion, hayPantalla, visto, enVista, totalVersos, moverParte, proyectar,
}) => {
  // Las partes solo se recorren si la vista previa muestra lo mismo que el proyector
  if ((!hayPantalla || visto === enVista) && await moverParte(direccion)) return;
  const nuevo = enVista + direccion;
  if (nuevo < 1 || (totalVersos && nuevo > totalVersos)) return;
  // Al retroceder se entra por la última parte
  await proyectar(nuevo, direccion < 0 ? 'ultima' : undefined);
};

// Tocar una tarjeta: `parte` es su número dentro del versículo.
export const tocarTarjeta = async ({
  ver, parte, textos, visto, partes, proyectorAbierto, moverParte, proyectar,
}) => {
  // Otra parte del versículo que ya se ve: pasarla como las flechas de la compu,
  // sin volver a proyectarlo
  if (visto === ver && proyectorAbierto && partes.total > 1 && Number.isInteger(parte)) {
    const paso = Math.sign(parte - partes.parte);
    for (let i = Math.abs(parte - partes.parte); i > 0; i -= 1) {
      await moverParte(paso);
    }
    return;
  }
  await proyectar(ver, parte, textos);
};
