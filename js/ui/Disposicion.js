/**
 * Dónde se dibuja cada casilla del mapa en la cuadrícula del canvas (sin DOM).
 * Las casillas consecutivas de una ruta se tocan en recto o en diagonal: el
 * mapa tiene circuitos de longitud impar, que no caben solo con pasos rectos.
 */

/** @typedef {readonly [number, number]} Celda (columna, fila) */

export const COLS = 16;
export const FILAS = 11;

/** Celda de cada casilla, indexada por su id (ver Mapa). @type {readonly Celda[]} */
export const CELDAS = Object.freeze([
  // lugares: Ficoa, Catedral, Montalvo, Reloj, Mercado, UTA, Campo
  [1, 5], [6, 5], [6, 2], [11, 5], [9, 8], [15, 5], [13, 8],
  // ficoa-catedral
  [2, 5], [3, 5], [4, 5], [5, 5],
  // ficoa-montalvo
  [1, 4], [2, 3], [3, 2], [4, 2], [5, 2],
  // catedral-reloj
  [7, 5], [8, 5], [9, 5], [10, 5],
  // catedral-mercado
  [6, 6], [6, 7], [6, 8], [7, 8], [8, 8],
  // montalvo-reloj
  [7, 2], [8, 2], [9, 3], [10, 4],
  // reloj-uta
  [12, 5], [13, 4], [14, 3], [15, 4],
  // uta-campo
  [14, 6], [13, 6], [12, 7], [12, 8],
  // mercado-campo
  [9, 9], [10, 10], [11, 10], [12, 10], [13, 10], [14, 10], [15, 9], [15, 8], [14, 8],
]);

/** Celda de pasto junto a cada casilla, donde se paran sus defensas. @type {readonly Celda[]} */
export const RANURAS = Object.freeze([
  [1, 6], [6, 4], [6, 3], [11, 4], [10, 8], [14, 4], [13, 7], [2, 4],
  [3, 4], [4, 6], [4, 4], [1, 3], [2, 2], [3, 1], [4, 1], [5, 1],
  [7, 4], [8, 4], [9, 4], [10, 6], [5, 6], [5, 7], [5, 8], [7, 7],
  [8, 7], [7, 1], [8, 1], [9, 2], [10, 3], [12, 4], [13, 3], [14, 2],
  [15, 3], [15, 6], [13, 5], [12, 6], [11, 8], [8, 9], [9, 10], [10, 9],
  [11, 9], [12, 9], [15, 10], [14, 9], [15, 7], [14, 7],
]);

/** Celda del dibujo de cada lugar. */
export const HITOS_CELDAS = Object.freeze({
  ficoa: /** @type {Celda} */ ([0, 5]),
  catedral: /** @type {Celda} */ ([5, 4]),
  montalvo: /** @type {Celda} */ ([6, 1]),
  reloj: /** @type {Celda} */ ([11, 6]),
  mercado: /** @type {Celda} */ ([9, 7]),
  uta: /** @type {Celda} */ ([14, 5]),
  campo: /** @type {Celda} */ ([13, 9]),
});

/** Árboles de adorno; van en celdas libres para no tapar casillas ni ranuras. @type {readonly Celda[]} */
export const ARBOLES = Object.freeze(/** @type {Celda[]} */ ([
  [0, 0], [2, 0], [9, 0], [13, 0], [15, 1], [12, 1], [0, 8], [2, 9], [4, 10], [0, 10], [3, 7], [8, 6], [12, 2],
]));
