/**
 * Nodo de un árbol binario, con referencia al padre para poder subir.
 * @template T
 */
export class NodoArbol {
  /** @param {T} dato */
  constructor(dato) {
    /** @type {T} */
    this.dato = dato;
    /** @type {NodoArbol<T> | null} */
    this.izquierdo = null;
    /** @type {NodoArbol<T> | null} */
    this.derecho = null;
    /** @type {NodoArbol<T> | null} */
    this.padre = null;
  }

  /**
   * Crea el hijo izquierdo y lo retorna.
   * @param {T} dato
   * @returns {NodoArbol<T>}
   */
  ponerIzquierdo(dato) {
    this.izquierdo = new NodoArbol(dato);
    this.izquierdo.padre = this;
    return this.izquierdo;
  }

  /**
   * Crea el hijo derecho y lo retorna.
   * @param {T} dato
   * @returns {NodoArbol<T>}
   */
  ponerDerecho(dato) {
    this.derecho = new NodoArbol(dato);
    this.derecho.padre = this;
    return this.derecho;
  }

  /** @returns {number} nivel del nodo: la raíz es 1 (recursivo) */
  nivel() {
    return this.padre === null ? 1 : 1 + this.padre.nivel();
  }

  /** @returns {boolean} */
  esHoja() {
    return this.izquierdo === null && this.derecho === null;
  }
}
