/**
 * Nodo genérico doblemente enlazado (ListaDoble de casillas de una ruta):
 * permite avanzar y retroceder.
 * @template T
 */
export class NodoDoble {
  /** @param {T} dato */
  constructor(dato) {
    /** @type {T} */
    this.dato = dato;
    /** @type {NodoDoble<T> | null} */
    this.anterior = null;
    /** @type {NodoDoble<T> | null} */
    this.siguiente = null;
  }
}
