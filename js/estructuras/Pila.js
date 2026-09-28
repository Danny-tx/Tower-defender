import { NodoSimple } from './NodoSimple.js';

/**
 * Pila LIFO con nodos enlazados. Uso: defensas colocadas; solo se puede
 * mover o quitar la ÚLTIMA (el tope). apilar y desapilar son O(1).
 * @template T
 */
export class Pila {
  /** @type {NodoSimple<T> | null} */
  #tope = null;
  #tamanio = 0;

  /**
   * Coloca un elemento en el tope. O(1).
   * @param {T} dato
   */
  apilar(dato) {
    const nuevo = new NodoSimple(dato);
    nuevo.siguiente = this.#tope;
    this.#tope = nuevo;
    this.#tamanio++;
  }

  /**
   * Remueve y retorna el tope. O(1).
   * @returns {T}
   */
  desapilar() {
    if (this.#tope === null) {
      throw new Error('La pila está vacía, no hay defensas para quitar.');
    }
    const dato = this.#tope.dato;
    this.#tope = this.#tope.siguiente;
    this.#tamanio--;
    return dato;
  }

  /**
   * Devuelve (sin remover) el tope.
   * @returns {T}
   */
  verTope() {
    if (this.#tope === null) {
      throw new Error('La pila está vacía.');
    }
    return this.#tope.dato;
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
   * Recorre del tope hacia la base sin modificarla.
   * @returns {Generator<T>}
   */
  *[Symbol.iterator]() {
    let actual = this.#tope;
    while (actual !== null) {
      yield actual.dato;
      actual = actual.siguiente;
    }
  }

  /**
   * Representación del tope hacia la base.
   * @param {(dato: T) => string} [aTexto]
   * @returns {string}
   */
  representarComoTexto(aTexto = String) {
    if (this.estaVacia()) return '[ vacía ]';
    let texto = 'TOPE -> ';
    for (const dato of this) texto += '[' + aTexto(dato) + ']\n         ';
    return texto + '(base)';
  }
}
