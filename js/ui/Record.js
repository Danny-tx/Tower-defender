/** Récord (oleada más alta) en localStorage; reemplaza a record.txt de la Fase 1. */
const CLAVE = 'td-ambato-record';

/** @returns {number} */
export function leerRecord() {
  try {
    const valor = localStorage.getItem(CLAVE);
    const n = valor === null ? 0 : parseInt(valor, 10);
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

/** @param {number} oleada */
export function guardarRecord(oleada) {
  try {
    localStorage.setItem(CLAVE, String(oleada));
  } catch {
    // almacenamiento bloqueado: el récord no se guarda
  }
}
