/**
 * Nodo de arco de la multilista: apunta al vértice destino y guarda el peso.
 * @template T
 */
export class NodoArco {
  /**
   * @param {import('./NodoVertice.js').NodoVertice<T>} destino
   * @param {number} peso
   */
  constructor(destino, peso) {
    this.destino = destino;
    this.peso = peso;
    /** @type {NodoArco<T> | null} siguiente arco del mismo vértice origen */
    this.siguiente = null;
  }
}
