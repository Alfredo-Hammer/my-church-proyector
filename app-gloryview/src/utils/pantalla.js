// Cómo se describe en la barra "En pantalla" lo que informa la compu
// (GET /api/proyector/estado). Se prueba en tests/movil-logica.test.js.

const sinEtiquetas = (t) => String(t || '').replace(/<[^>]*>/g, ' ').replace(/[ \t]+/g, ' ').trim();

export const describirPantalla = (p, partes) => {
  if (p.proyectorAbierto === false) return { tipo: 'Proyector cerrado' };
  const parrafo = sinEtiquetas(p.parrafo);
  switch (p.tipo) {
    case 'himno':
      return { tipo: 'Himno', titulo: `${p.numero ? `${p.numero}. ` : ''}${p.titulo || ''}`, texto: parrafo };
    case 'biblia': {
      if (p.origen !== 'biblia') return { tipo: 'Texto', titulo: p.titulo, texto: parrafo };
      const dividido = partes.total > 1;
      return {
        tipo: 'Biblia',
        parte: dividido ? `parte ${partes.parte}/${partes.total}` : '',
        titulo: `${p.titulo || ''} ${p.numero || ''}`.trim(),
        texto: dividido && partes.texto ? partes.texto : parrafo,
      };
    }
    case 'anuncio':
      return { tipo: 'Anuncio', titulo: sinEtiquetas(p.titulo), texto: parrafo };
    case 'temporizador': {
      const seg = Math.max(0, Number(p.segundos) || 0);
      const reloj = `${String(Math.floor(seg / 60)).padStart(2, '0')}:${String(Math.floor(seg % 60)).padStart(2, '0')}`;
      return { tipo: 'Temporizador', titulo: reloj, texto: sinEtiquetas(p.mensaje) };
    }
    case 'multimedia': {
      const clase = { video: 'Video', imagen: 'Imagen', youtube: 'YouTube' }[p.media?.tipo] || 'Multimedia';
      return { tipo: clase, titulo: p.media?.nombre || '' };
    }
    default:
      return { tipo: 'Pantalla limpia' };
  }
};
