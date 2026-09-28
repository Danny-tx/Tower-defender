/** Generador aleatorio del motor. Con semilla (debug ?seed=123) la partida es reproducible. */

/** @type {() => number} */
let generador = Math.random;
/** @type {number | null} */
let semillaActual = null;

/**
 * Fija la semilla (algoritmo mulberry32).
 * @param {number} semilla
 */
export function sembrar(semilla) {
  semillaActual = semilla;
  let estado = semilla >>> 0;
  generador = () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** @returns {number | null} */
export function getSemilla() {
  return semillaActual;
}

/**
 * Entero en [0, max). Equivale a Random.nextInt(max) de Java.
 * @param {number} max
 * @returns {number}
 */
export function azarEntero(max) {
  return Math.floor(generador() * max);
}
