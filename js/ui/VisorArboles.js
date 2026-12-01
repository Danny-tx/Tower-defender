/** Dibujo de árboles (binarios y generales) como listas anidadas. */

import { esc } from './Texto.js';

/**
 * @template T
 * @param {T} dato
 * @param {(d: T) => string} texto
 * @param {((d: T) => boolean) | undefined} resaltado
 */
function caja(dato, texto, resaltado) {
  return `<span class="nodo-arbol${resaltado?.(dato) ? ' resaltado' : ''}">${esc(texto(dato))}</span>`;
}

/**
 * @template T
 * @param {import('../estructuras/NodoArbol.js').NodoArbol<T> | null} raiz
 * @param {(d: T) => string} texto
 * @param {(d: T) => boolean} [resaltado]
 * @returns {string}
 */
export function htmlArbolBinario(raiz, texto, resaltado) {
  if (raiz === null) return '<p class="vacio">[ árbol vacío ]</p>';
  /** @param {import('../estructuras/NodoArbol.js').NodoArbol<T>} nodo @returns {string} */
  const dibujar = (nodo) => {
    let hijos = '';
    if (nodo.izquierdo) hijos += `<li><small class="lado">izq</small>${dibujar(nodo.izquierdo)}</li>`;
    if (nodo.derecho) hijos += `<li><small class="lado">der</small>${dibujar(nodo.derecho)}</li>`;
    return caja(nodo.dato, texto, resaltado) + (hijos ? `<ul>${hijos}</ul>` : '');
  };
  return `<ul class="arbol-visor"><li>${dibujar(raiz)}</li></ul>`;
}

/**
 * @template T
 * @param {import('../estructuras/ArbolGeneral.js').NodoGeneral<T>} raiz
 * @param {(d: T) => string} texto
 * @param {(d: T) => boolean} [resaltado]
 * @returns {string}
 */
export function htmlArbolGeneral(raiz, texto, resaltado) {
  /** @param {import('../estructuras/ArbolGeneral.js').NodoGeneral<T>} nodo @returns {string} */
  const dibujar = (nodo) => {
    let hijos = '';
    for (const hijo of nodo.hijos) hijos += `<li>${dibujar(hijo)}</li>`;
    return caja(nodo.dato, texto, resaltado) + (hijos ? `<ul>${hijos}</ul>` : '');
  };
  return `<ul class="arbol-visor"><li>${dibujar(raiz)}</li></ul>`;
}
