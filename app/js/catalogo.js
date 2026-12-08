// Catálogo inicial de tareas (suman) y de cosas que molestan (restan). Todo se puede editar en Más → Tareas / Restas.
// Criterio de los puntos (propuesta, no es una norma): aproximadamente 1 punto cada 2 o 3 minutos de trabajo,
// con un extra para lo que nadie quiere hacer (baño, caca de India). Las restas son chicas para que no dominen el mes.

export const CATEGORIAS = [
  { id: 'cocina', l: 'Cocina', emoji: '🍳', color: 'var(--c-cocina)' },
  { id: 'limpieza', l: 'Limpieza', emoji: '🧽', color: 'var(--c-limpieza)' },
  { id: 'ropa', l: 'Ropa', emoji: '👕', color: 'var(--c-ropa)' },
  { id: 'india', l: 'India', emoji: '🐕', color: 'var(--c-india)' },
  { id: 'compras', l: 'Compras y trámites', emoji: '🛒', color: 'var(--c-compras)' },
  { id: 'casa', l: 'Casa y plantas', emoji: '🪴', color: 'var(--c-casa)' },
  { id: 'otros', l: 'Otros', emoji: '✨', color: 'var(--c-otros)' },
];
export const CAT = Object.fromEntries(CATEGORIAS.map((c) => [c.id, c]));

const t = (id, categoria, nombre, puntos, emoji, favorita = false) => ({ id: 't-' + id, categoria, nombre, puntos, emoji, favorita });
export const TAREAS_BASE = [
  t('cocinar', 'cocina', 'Cocinar almuerzo o cena', 12, '🍝', true),
  t('desayuno', 'cocina', 'Preparar el desayuno para los dos', 4, '☕'),
  t('platos', 'cocina', 'Lavar los platos', 8, '🍽️', true),
  t('lavavajillas', 'cocina', 'Cargar o vaciar el lavavajillas', 4, '🫧'),
  t('cocina-limpia', 'cocina', 'Limpiar la cocina (mesada y hornallas)', 8, '🧼'),
  t('heladera', 'cocina', 'Limpiar la heladera', 12, '🧊'),

  t('barrer', 'limpieza', 'Barrer', 6, '🧹', true),
  t('trapo', 'limpieza', 'Pasar el trapo', 8, '🪣'),
  t('aspirar', 'limpieza', 'Aspirar', 8, '🌀'),
  t('bano', 'limpieza', 'Limpiar el baño', 18, '🚽', true),
  t('cama', 'limpieza', 'Hacer la cama', 2, '🛏️'),
  t('sabanas', 'limpieza', 'Cambiar las sábanas', 8, '🛌'),
  t('ordenar', 'limpieza', 'Ordenar el living o la pieza', 5, '🧺'),
  t('basura', 'limpieza', 'Sacar la basura', 3, '🗑️', true),
  t('reciclables', 'limpieza', 'Separar y sacar reciclables', 3, '♻️'),

  t('lavarropas', 'ropa', 'Poner el lavarropas', 3, '🌊'),
  t('tender', 'ropa', 'Colgar o tender la ropa', 5, '👚', true),
  t('doblar', 'ropa', 'Doblar y guardar la ropa', 6, '👖'),
  t('planchar', 'ropa', 'Planchar', 10, '♨️'),

  t('india-paseo', 'india', 'Pasear a India', 6, '🦮', true),
  t('india-paseo-largo', 'india', 'Paseo largo con India (más de 45 min)', 12, '🌳'),
  t('india-comida', 'india', 'Darle de comer a India', 2, '🦴', true),
  t('india-caca', 'india', 'Juntar la caca de India', 4, '💩'),
  t('india-bano', 'india', 'Bañar a India', 15, '🛁'),
  t('india-cepillo', 'india', 'Cepillar a India', 4, '🪮'),
  t('india-cama', 'india', 'Lavar la cama o el plato de India', 4, '🧺'),
  t('india-vete', 'india', 'Llevar a India al veterinario', 18, '🩺'),

  t('super', 'compras', 'Compras del supermercado', 12, '🛒', true),
  t('almacen', 'compras', 'Compra chica (almacén, verdulería)', 4, '🥕'),
  t('tramite', 'compras', 'Pagar cuentas o hacer un trámite', 6, '🧾'),

  t('plantas', 'casa', 'Regar las plantas', 3, '🪴'),
  t('arreglo', 'casa', 'Arreglo de la casa', 12, '🔧'),
  t('auto', 'casa', 'Lavar o ordenar el auto', 10, '🚗'),
];

const f = (id, nombre, puntos, emoji) => ({ id: 'f-' + id, nombre, puntos, emoji });
export const FALTAS_BASE = [
  f('botellas', 'Dejar botellas de plástico vacías sin tirar', 3, '🧴'),
  f('platos-pileta', 'Dejar platos sucios en la pileta', 3, '🍽️'),
  f('ropa-tirada', 'Dejar ropa tirada', 3, '🧦'),
  f('toalla', 'Dejar la toalla mojada en la cama', 2, '🏳️'),
  f('papel', 'No reponer el papel higiénico', 2, '🧻'),
  f('tapa', 'Dejar la tapa del inodoro levantada', 2, '🚽'),
  f('basura-llena', 'Dejar la basura llena sin sacar', 3, '🗑️'),
  f('mesada', 'Dejar migas o la mesada sucia', 2, '🍞'),
  f('luces', 'Dejar luces prendidas', 1, '💡'),
  f('india-comida', 'Olvidarse de darle de comer a India', 5, '🐕'),
  f('puerta', 'Dejar la puerta abierta (India se puede escapar)', 6, '🚪'),
];

/** Logros del mes (medallas). Cada uno: id, emoji, nombre, qué hay que hacer y la función que lo evalúa sobre el resumen del mes
    (m.veces(idTarea) = cuántas veces se hizo esa tarea en el mes). */
export const LOGROS = [
  { id: 'paseador', emoji: '🦮', nombre: 'Mejor amigo de India', desc: '15 paseos en el mes', ok: (m) => m.veces('t-india-paseo') + m.veces('t-india-paseo-largo') >= 15 },
  { id: 'chef', emoji: '👨‍🍳', nombre: 'Chef de la casa', desc: '12 comidas cocinadas', ok: (m) => m.veces('t-cocinar') >= 12 },
  { id: 'impecable', emoji: '🧼', nombre: 'Mes impecable', desc: 'Ninguna resta en el mes (con al menos 10 tareas)', ok: (m) => m.nFaltas === 0 && m.nTareas >= 10 },
  { id: 'racha7', emoji: '🔥', nombre: 'Semana perfecta', desc: '7 días seguidos haciendo algo', ok: (m) => m.rachaMax >= 7 },
  { id: 'racha21', emoji: '🌋', nombre: 'Imparable', desc: '21 días seguidos haciendo algo', ok: (m) => m.rachaMax >= 21 },
  { id: 'banos', emoji: '🚽', nombre: 'Valiente', desc: '4 baños limpiados', ok: (m) => m.veces('t-bano') >= 4 },
  { id: 'todoterreno', emoji: '🧭', nombre: 'Todoterreno', desc: 'Tareas de 5 categorías distintas', ok: (m) => Object.values(m.porCat).filter((x) => x.n > 0).length >= 5 },
  { id: 'cien', emoji: '💯', nombre: 'Centena', desc: '100 tareas en el mes', ok: (m) => m.nTareas >= 100 },
];
