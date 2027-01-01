// Búsqueda de libros y referencias bíblicas: "juan 3 16", "jn 3:16", "1 cor 13".
// Funciones puras (se prueban en tests/referencia-biblia.test.js).

export const normalizar = (t) =>
  String(t || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

const compacto = (t) => normalizar(t).replace(/[\s._]/g, '');

// Abreviaturas que no son el comienzo del nombre
const ABREVIATURAS = {
  gn: 'genesis', lv: 'levitico', nm: 'numeros', dt: 'deuteronomio', pr: 'proverbios',
  jr: 'jeremias', ez: 'ezequiel', mt: 'mateo', mr: 'marcos', mc: 'marcos', lc: 'lucas',
  jn: 'juan', hch: 'hechos', rm: 'romanos', flp: 'filipenses', stg: 'santiago',
  '1jn': '1juan', '2jn': '2juan', '3jn': '3juan', '1co': '1corintios', '2co': '2corintios',
};

// Libros cuyo nombre empieza con lo escrito; si ninguno, los que lo contienen.
export const buscarLibros = (libros, texto) => {
  const q = compacto(texto);
  if (!q) return [];
  const exacto = ABREVIATURAS[q] || q;
  const igual = libros.filter((l) => compacto(l.nombre) === exacto);
  if (igual.length) return igual;
  const empiezan = libros.filter((l) => compacto(l.nombre).startsWith(exacto));
  return empiezan.length ? empiezan : libros.filter((l) => compacto(l.nombre).includes(q));
};

// → { libro, capitulo, versiculo|null } o null si no es una referencia.
export const leerReferencia = (libros, texto) => {
  const m = normalizar(texto).match(/^((?:[123]\s*)?[^\d:]+?)\s*(\d{1,3})(?:\s*[:.,\s]\s*(\d{1,3}))?$/);
  if (!m) return null;
  const libro = buscarLibros(libros, m[1])[0];
  const capitulo = Number(m[2]);
  if (!libro || !capitulo) return null;
  return { libro, capitulo, versiculo: m[3] ? Number(m[3]) : null };
};
