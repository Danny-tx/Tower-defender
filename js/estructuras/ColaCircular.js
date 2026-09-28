import { NodoSimple } from './NodoSimple.js';

/**
 * Cola circular enlazada. Uso: patrón de munición de cada defensa;
 * se repite en ciclo cada vez que la torre dispara.
 * @template T
 */
export class ColaCircular {
  /** @type {NodoSimple<T> | null} */
  #cabeza = null;
  /** @type {NodoSimple<T> | null} próximo disparo */
  #puntero = null;
  #tamanio = 0;

  /** Vacía el patrón actual. */
  limpiar() {
    this.#cabeza = null;
    this.#puntero = null;
    this.#tamanio = 0;
  }

  /**
   * Agrega al final del ciclo.
   * @param {T} dato
   */
  agregar(dato) {
    const nuevo = new NodoSimple(dato);
    if (this.#cabeza === null) {
      this.#cabeza = nuevo;
      nuevo.siguiente = nuevo;
      this.#puntero = nuevo;
    } else {
      let actual = this.#cabeza;
      while (actual.siguiente !== this.#cabeza) {
        actual = /** @type {NodoSimple<T>} */ (actual.siguiente);
      }
      actual.siguiente = nuevo;
      nuevo.siguiente = this.#cabeza;
    }
    this.#tamanio++;
  }

  /**
   * Carga un patrón: si reemplazar, borra el anterior; si no, lo extiende al final.
   * @param {Iterable<T>} patron
   * @param {boolean} reemplazar
   */
  cargarPatron(patron, reemplazar) {
    if (reemplazar) this.limpiar();
    for (const item of patron) this.agregar(item);
  }

  /**
   * Devuelve el siguiente disparo y avanza el puntero. O(1).
   * @returns {T}
   */
  siguienteDisparo() {
    if (this.#puntero === null) {
      throw new Error('El inventario de munición está vacío.');
    }
    const dato = this.#puntero.dato;
    this.#puntero = this.#puntero.siguiente;
    return dato;
  }

  /** @returns {boolean} */
  estaVacia() {
    return this.#tamanio === 0;
  }

  /** @returns {number} */
  getTamanio() {
    return this.#tamanio;
  }

  /**
   * Recorre una vuelta desde la cabeza indicando cuál es el próximo disparo.
   * @returns {Generator<{ dato: T, esProximo: boolean }>}
   */
  *recorrer() {
    let actual = this.#cabeza;
    for (let i = 0; i < this.#tamanio && actual !== null; i++) {
      yield { dato: actual.dato, esProximo: actual === this.#puntero };
      actual = actual.siguiente;
    }
  }

  /**
   * Patrón completo marcando el próximo disparo.
   * @param {(dato: T) => string} [aTexto]
   * @returns {string}
   */
  representarComoTexto(aTexto = String) {
    if (this.estaVacia()) return '[ sin munición cargada ]';
    let texto = '';
    for (const { dato, esProximo } of this.recorrer()) {
      texto += esProximo ? '>>[' + aTexto(dato) + ']<< ' : '[' + aTexto(dato) + '] ';
    }
    return texto + '(ciclo)';
  }
}
