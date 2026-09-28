import { NodoSimple } from './NodoSimple.js';

/**
 * Cola de prioridad con lista enlazada ordenada. Uso: elegir a qué enemigo
 * dispara una defensa (el de más progreso en el camino).
 * insertar O(n), extraerMax O(1).
 * @template T
 */
export class ColaPrioridad {
  /** @type {NodoSimple<T> | null} */
  #cabeza = null;
  #tamanio = 0;
  /** @type {(a: T, b: T) => number} */
  #comparador;

  /**
   * @param {(a: T, b: T) => number} comparador positivo si "a" tiene MAYOR prioridad que "b"
   */
  constructor(comparador) {
    this.#comparador = comparador;
  }

  /**
   * Inserta respetando el orden de prioridad. O(n).
   * @param {T} dato
   */
  insertar(dato) {
    const nuevo = new NodoSimple(dato);
    if (this.#cabeza === null || this.#comparador(dato, this.#cabeza.dato) > 0) {
      nuevo.siguiente = this.#cabeza;
      this.#cabeza = nuevo;
    } else {
      let actual = this.#cabeza;
      while (actual.siguiente !== null && this.#comparador(dato, actual.siguiente.dato) <= 0) {
        actual = actual.siguiente;
      }
      nuevo.siguiente = actual.siguiente;
      actual.siguiente = nuevo;
    }
    this.#tamanio++;
  }

  /**
   * Extrae el de mayor prioridad. O(1).
   * @returns {T}
   */
  extraerMax() {
    if (this.#cabeza === null) {
      throw new Error('La cola de prioridad está vacía.');
    }
    const dato = this.#cabeza.dato;
    this.#cabeza = this.#cabeza.siguiente;
    this.#tamanio--;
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
}
