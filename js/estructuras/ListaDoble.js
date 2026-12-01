import { NodoDoble } from './NodoDoble.js';

/**
 * Lista doblemente enlazada. Uso: las casillas de cada ruta del mapa.
 * Con el puntero "anterior" el alcance de una defensa se mide hacia atrás.
 * Expone los nodos para recorrerla en ambos sentidos.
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

  /** @returns {Generator<T>} datos de cabeza a cola */
  *[Symbol.iterator]() {
    for (let nodo = this.#cabeza; nodo !== null; nodo = nodo.siguiente) yield nodo.dato;
  }
}
