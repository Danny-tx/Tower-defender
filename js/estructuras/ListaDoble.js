import { NodoDoble } from './NodoDoble.js';

/**
 * Lista doblemente enlazada. Uso: progresión de mejoras de cada defensa.
 * Con el puntero "anterior" se puede retroceder (desmejorar).
 * Expone los nodos porque la bifurcación de ramas se enlaza desde Defensa.
 * @template T
 */
export class ListaDoble {
  /** @type {NodoDoble<T> | null} */
  #cabeza = null;
  /** @type {NodoDoble<T> | null} */
  #cola = null;
  #tamanio = 0;

  /**
   * Agrega al final y retorna el nodo creado.
   * @param {T} dato
   * @returns {NodoDoble<T>}
   */
  agregarFinal(dato) {
    const nuevo = new NodoDoble(dato);
    if (this.#cola === null) {
      this.#cabeza = nuevo;
    } else {
      this.#cola.siguiente = nuevo;
      nuevo.anterior = this.#cola;
    }
    this.#cola = nuevo;
    this.#tamanio++;
    return nuevo;
  }

  /** @returns {NodoDoble<T> | null} */
  getCabeza() {
    return this.#cabeza;
  }

  /** @returns {NodoDoble<T> | null} */
  getCola() {
    return this.#cola;
  }

  /** @returns {number} */
  getTamanio() {
    return this.#tamanio;
  }

  /** @returns {boolean} */
  estaVacia() {
    return this.#tamanio === 0;
  }
}
