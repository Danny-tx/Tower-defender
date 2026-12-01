import { Cola } from './Cola.js';
import { NodoArbol } from './NodoArbol.js';

/**
 * Nodo de un árbol general: cualquier cantidad de hijos, en orden.
 * @template T
 */
export class NodoGeneral {
  /** @param {T} dato */
  constructor(dato) {
    /** @type {T} */
    this.dato = dato;
    /** @type {Cola<NodoGeneral<T>>} */
    this.hijos = new Cola();
  }

  /**
   * @param {T} dato
   * @returns {NodoGeneral<T>} el hijo creado
   */
  agregarHijo(dato) {
    const hijo = new NodoGeneral(dato);
    this.hijos.encolar(hijo);
    return hijo;
  }
}

/**
 * Transforma un árbol general en binario: el hijo izquierdo es el primer hijo
 * y el hijo derecho es el siguiente hermano. "padre" es el padre binario.
 * @template T
 * @param {NodoGeneral<T>} raiz
 * @returns {NodoArbol<T>}
 */
export function transformarABinario(raiz) {
  const binaria = new NodoArbol(raiz.dato);
  convertirHijos(raiz, binaria);
  return binaria;
}

/**
 * @template T
 * @param {NodoGeneral<T>} general
 * @param {NodoArbol<T>} binario nodo binario que corresponde a "general"
 */
function convertirHijos(general, binario) {
  /** @type {NodoArbol<T> | null} */
  let hermano = null;
  for (const hijo of general.hijos) {
    const nodo = hermano === null ? binario.ponerIzquierdo(hijo.dato) : hermano.ponerDerecho(hijo.dato);
    convertirHijos(hijo, nodo);
    hermano = nodo;
  }
}
