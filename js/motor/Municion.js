import { TipoMunicion } from './TipoMunicion.js';

/** @typedef {import('./Enemigo.js').Enemigo} Enemigo */

/**
 * Una unidad de munición. Su comportamiento depende de su TipoMunicion
 * y se resuelve con un switch en aplicarEfecto(), en lugar de tener una
 * subclase por cada tipo. Es lo que circula dentro de la ColaCircular
 * del InventarioMunicion de cada defensa.
 */
export class Municion {
  // HELADO: el enemigo avanza a la mitad de velocidad durante 2 turnos
  static FACTOR_RALENTIZACION = 0.5;
  static TURNOS_RALENTIZADO = 2;
  // EXPLOSIVA: 50% del daño base a los 2 enemigos inmediatamente detrás en la cola
  static PORCENTAJE_DANIO_AREA = 0.5;
  static ALCANCE_AREA = 2;

  #tipo;

  /** @param {TipoMunicion} tipo */
  constructor(tipo) {
    this.#tipo = tipo;
  }

  /**
   * Aplica el efecto de esta munición sobre el enemigo objetivo.
   * (El daño en área de la EXPLOSIVA sobre los vecinos lo aplica Juego,
   * porque necesita conocer el orden de la Cola del camino.)
   * @param {Enemigo} objetivo
   * @param {number} danioBaseDefensa
   * @returns {boolean} true si el enemigo murió con este disparo
   */
  aplicarEfecto(objetivo, danioBaseDefensa) {
    switch (this.#tipo) {
      case TipoMunicion.HELADO: {
        const murio = objetivo.recibirDanio(danioBaseDefensa);
        if (!murio) {
          objetivo.ralentizar(Municion.FACTOR_RALENTIZACION, Municion.TURNOS_RALENTIZADO);
        }
        return murio;
      }
      case TipoMunicion.PERFORANTE:
        return objetivo.recibirDanioPerforante(danioBaseDefensa);
      case TipoMunicion.NORMAL:
      case TipoMunicion.EXPLOSIVA:
      default:
        return objetivo.recibirDanio(danioBaseDefensa);
    }
  }

  getTipo() {
    return this.#tipo;
  }

  /** @returns {number} costo en puntos de UNA unidad */
  getCosto() {
    return this.#tipo.getCosto();
  }

  /** @returns {string} nombre temático mostrado al jugador */
  getNombre() {
    return this.#tipo.getNombre();
  }

  /** @returns {boolean} daño en área a los enemigos detrás del objetivo en la Cola */
  esDeArea() {
    return this.#tipo === TipoMunicion.EXPLOSIVA;
  }

  getPorcentajeDanioArea() {
    return this.esDeArea() ? Municion.PORCENTAJE_DANIO_AREA : 0.0;
  }

  getAlcanceArea() {
    return this.esDeArea() ? Municion.ALCANCE_AREA : 0;
  }

  toString() {
    return this.getNombre();
  }
}
