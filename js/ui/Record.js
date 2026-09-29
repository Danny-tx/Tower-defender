/** Récord (oleada más alta) por modo en localStorage; reemplaza a record_normal.txt / record_hardcore.txt de la Fase 1. */

/** @param {boolean} hardcore */
function clave(hardcore) {
  return hardcore ? 'td-ambato-record-hardcore' : 'td-ambato-record-normal';
}

/**
 * @param {boolean} hardcore
 * @returns {number}
 */
export function leerRecord(hardcore) {
  try {
    const valor = localStorage.getItem(clave(hardcore));
    const n = valor === null ? 0 : parseInt(valor, 10);
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

/**
 * @param {boolean} hardcore
 * @param {number} oleada
 */
export function guardarRecord(hardcore, oleada) {
  try {
    localStorage.setItem(clave(hardcore), String(oleada));
  } catch {
    // almacenamiento bloqueado: el récord no se guarda
  }
}
