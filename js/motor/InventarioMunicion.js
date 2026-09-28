import { ColaCircular } from '../estructuras/ColaCircular.js';
import { Municion } from './Municion.js';
import { TipoMunicion } from './TipoMunicion.js';

/**
 * Inventario de munición de UNA defensa. Encapsula la ColaCircular:
 * por fuera solo se usa cargarPatron() y siguienteDisparo().
 */
export class InventarioMunicion {
  /** @type {ColaCircular<Municion>} */
  #ciclo = new ColaCircular();

  constructor() {
    // toda defensa nace con munición normal por defecto
    this.#ciclo.cargarPatron([new Municion(TipoMunicion.NORMAL)], true);
  }

  /**
   * Carga un patrón nuevo (uno o varios tipos = combo).
   * @param {Iterable<Municion>} nuevoPatron
   * @param {boolean} reemplazar
   */
  cargarPatron(nuevoPatron, reemplazar) {
    this.#ciclo.cargarPatron(nuevoPatron, reemplazar);
  }

  /** @returns {Municion} siguiente munición a disparar; avanza el ciclo */
  siguienteDisparo() {
    return this.#ciclo.siguienteDisparo();
  }

  /** @returns {Generator<{ dato: Municion, esProximo: boolean }>} para el panel didáctico */
  recorrer() {
    return this.#ciclo.recorrer();
  }

  representarComoTexto() {
    return this.#ciclo.representarComoTexto();
  }

  getTamanioPatron() {
    return this.#ciclo.getTamanio();
  }
}
