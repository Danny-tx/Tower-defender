/** @typedef {'BASE' | 'RAPIDA' | 'DOBLE'} RamaMejora BASE = sin elegir, RAPIDA = más disparos, DOBLE = más daño */

/** Un nivel dentro del árbol binario de mejoras de una defensa. */
export class NivelMejora {
  #numeroNivel;
  #rama;
  #multiplicadorDanio;
  #disparosPorTurno;
  #descripcion;

  /**
   * @param {number} numeroNivel
   * @param {RamaMejora} rama
   * @param {number} multiplicadorDanio
   * @param {number} disparosPorTurno
   * @param {string} descripcion
   */
  constructor(numeroNivel, rama, multiplicadorDanio, disparosPorTurno, descripcion) {
    this.#numeroNivel = numeroNivel;
    this.#rama = rama;
    this.#multiplicadorDanio = multiplicadorDanio;
    this.#disparosPorTurno = disparosPorTurno;
    this.#descripcion = descripcion;
  }

  getNumeroNivel() {
    return this.#numeroNivel;
  }

  /** @returns {RamaMejora} */
  getRama() {
    return this.#rama;
  }

  getMultiplicadorDanio() {
    return this.#multiplicadorDanio;
  }

  getDisparosPorTurno() {
    return this.#disparosPorTurno;
  }

  getDescripcion() {
    return this.#descripcion;
  }

  toString() {
    return `Nivel ${this.#numeroNivel} [${this.#rama}] - ${this.#descripcion}`;
  }
}
