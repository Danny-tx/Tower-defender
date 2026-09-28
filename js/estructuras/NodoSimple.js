/**
 * Nodo genérico para estructuras enlazadas simples
 * (Cola, Pila, ListaCircular, ColaCircular, ColaPrioridad).
 * @template T
 */
export class NodoSimple {
  /** @param {T} dato */
  constructor(dato) {
    /** @type {T} */
    this.dato = dato;
    /** @type {NodoSimple<T> | null} */
    this.siguiente = null;
  }
}
