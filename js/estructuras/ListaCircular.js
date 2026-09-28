import { NodoSimple } from './NodoSimple.js';
import { Cola } from './Cola.js';
import { azarEntero } from '../motor/Azar.js';

/**
 * Lista circular simplemente enlazada. Uso: mazo de enemigos.
 * Se sacan en orden aleatorio sin repetir hasta agotar la vuelta;
 * luego se vuelve a barajar.
 * @template T
 */
export class ListaCircular {
  /** @type {NodoSimple<T> | null} */
  #cabeza = null;
  #tamanio = 0;
  /** @type {Cola<T>} orden barajado pendiente */
  #ordenDelCiclo = new Cola();

  /**
   * Agrega al final de la lista circular.
   * @param {T} dato
   */
  agregar(dato) {
    const nuevo = new NodoSimple(dato);
    if (this.#cabeza === null) {
      this.#cabeza = nuevo;
      nuevo.siguiente = nuevo; // se apunta a sí mismo -> circular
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

  /** @returns {number} */
  getTamanio() {
    return this.#tamanio;
  }

  /** @returns {boolean} */
  estaVacia() {
    return this.#tamanio === 0;
  }

  /**
   * Siguiente elemento aleatorio sin repetir hasta agotar el ciclo completo.
   * @returns {T}
   */
  siguienteAleatorioSinRepetir() {
    if (this.estaVacia()) {
      throw new Error('La lista circular está vacía.');
    }
    if (this.#ordenDelCiclo.estaVacia()) {
      this.#barajarNuevoCiclo();
    }
    return this.#ordenDelCiclo.desencolar();
  }

  /**
   * Barajado sin arreglos: copia la lista a una cadena temporal de nodos y
   * va sacando un nodo al azar hasta vaciarla (permutación uniforme).
   */
  #barajarNuevoCiclo() {
    /** @type {NodoSimple<T> | null} */
    let tmpCabeza = null;
    /** @type {NodoSimple<T> | null} */
    let tmpCola = null;
    let actual = /** @type {NodoSimple<T>} */ (this.#cabeza);
    for (let i = 0; i < this.#tamanio; i++) {
      const copia = new NodoSimple(actual.dato);
      if (tmpCola === null) tmpCabeza = copia;
      else tmpCola.siguiente = copia;
      tmpCola = copia;
      actual = /** @type {NodoSimple<T>} */ (actual.siguiente);
    }

    for (let restantes = this.#tamanio; restantes > 0; restantes--) {
      let k = azarEntero(restantes);
      /** @type {NodoSimple<T> | null} */
      let previo = null;
      let nodo = /** @type {NodoSimple<T>} */ (tmpCabeza);
      while (k > 0) {
        previo = nodo;
        nodo = /** @type {NodoSimple<T>} */ (nodo.siguiente);
        k--;
      }
      if (previo === null) tmpCabeza = nodo.siguiente;
      else previo.siguiente = nodo.siguiente;
      this.#ordenDelCiclo.encolar(nodo.dato);
    }
  }

  /**
   * Recorre una vuelta completa desde la cabeza.
   * @returns {Generator<T>}
   */
  *[Symbol.iterator]() {
    if (this.#cabeza === null) return;
    let actual = this.#cabeza;
    do {
      yield actual.dato;
      actual = /** @type {NodoSimple<T>} */ (actual.siguiente);
    } while (actual !== this.#cabeza);
  }
}
