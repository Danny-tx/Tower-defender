/**
 * Nodo de vértice de la multilista de un Grafo: guarda su dato, su lista de
 * arcos y el siguiente vértice.
 * @template T
 */
export class NodoVertice {
  /** @param {T} dato */
  constructor(dato) {
    /** @type {T} */
    this.dato = dato;
    /** @type {import('./NodoArco.js').NodoArco<T> | null} */
    this.primerArco = null;
    /** @type {NodoVertice<T> | null} */
    this.siguiente = null;
    /** Contador de referencia: cuántos arcos llegan a este vértice. */
    this.referencias = 0;
    /** Marca de las búsquedas: el vértice está en el camino que se explora. */
    this.marcado = false;
    /** Marca de la búsqueda de ciclos: ya se exploró desde aquí. */
    this.revisado = false;
  }
}
