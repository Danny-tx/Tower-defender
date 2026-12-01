import { Cola } from './Cola.js';
import { NodoArbol } from './NodoArbol.js';

/**
 * Árbol binario de búsqueda: a la izquierda los menores, a la derecha los
 * mayores (los iguales van a la derecha). Uso: el Salón de la Fama.
 * @template T
 */
export class ArbolABB {
  /** @type {NodoArbol<T> | null} */
  #raiz = null;
  #tamanio = 0;
  /** @type {(a: T, b: T) => number} */
  #comparar;

  /** @param {(a: T, b: T) => number} comparar negativo si "a" es menor que "b" */
  constructor(comparar) {
    this.#comparar = comparar;
  }

  /** @returns {NodoArbol<T> | null} */
  getRaiz() {
    return this.#raiz;
  }

  /** @returns {number} */
  getTamanio() {
    return this.#tamanio;
  }

  // ------------------------------------------------------------ altas y bajas

  /** @param {T} dato */
  insertar(dato) {
    /** @param {NodoArbol<T>} nodo */
    const bajar = (nodo) => {
      if (this.#comparar(dato, nodo.dato) < 0) {
        if (nodo.izquierdo === null) nodo.ponerIzquierdo(dato);
        else bajar(nodo.izquierdo);
      } else if (nodo.derecho === null) {
        nodo.ponerDerecho(dato);
      } else {
        bajar(nodo.derecho);
      }
    };
    if (this.#raiz === null) this.#raiz = new NodoArbol(dato);
    else bajar(this.#raiz);
    this.#tamanio++;
  }

  /**
   * Baja de un dato. Con dos hijos, el nodo toma el dato de su sucesor (el
   * menor del subárbol derecho) y se quita ese sucesor, que tiene a lo más un hijo.
   * @param {T} dato
   * @returns {boolean} false si no estaba
   */
  eliminar(dato) {
    let nodo = this.#buscarNodo(this.#raiz, dato);
    if (nodo === null) return false;
    if (nodo.izquierdo !== null && nodo.derecho !== null) {
      const sucesor = menorDe(nodo.derecho);
      nodo.dato = sucesor.dato;
      nodo = sucesor;
    }
    const hijo = nodo.izquierdo ?? nodo.derecho;
    if (hijo !== null) hijo.padre = nodo.padre;
    if (nodo.padre === null) this.#raiz = hijo;
    else if (nodo.padre.izquierdo === nodo) nodo.padre.izquierdo = hijo;
    else nodo.padre.derecho = hijo;
    this.#tamanio--;
    return true;
  }

  // ------------------------------------------------------------ consultas

  /**
   * @param {T} dato
   * @returns {T | null} el dato guardado que compara igual
   */
  buscar(dato) {
    return this.#buscarNodo(this.#raiz, dato)?.dato ?? null;
  }

  /** @returns {T | null} el que está más a la derecha */
  obtenerMayor() {
    let nodo = this.#raiz;
    while (nodo !== null && nodo.derecho !== null) nodo = nodo.derecho;
    return nodo?.dato ?? null;
  }

  /** @returns {T | null} el que está más a la izquierda */
  obtenerMenor() {
    return this.#raiz === null ? null : menorDe(this.#raiz).dato;
  }

  // ------------------------------------------------------------ recorridos

  /** @returns {Cola<T>} izquierda, raíz, derecha: de menor a mayor */
  inorden() {
    return recorrer(this.#raiz, (n, visitar, salida) => {
      visitar(n.izquierdo);
      salida.encolar(n.dato);
      visitar(n.derecho);
    });
  }

  /** @returns {Cola<T>} derecha, raíz, izquierda: de mayor a menor */
  inordenInverso() {
    return recorrer(this.#raiz, (n, visitar, salida) => {
      visitar(n.derecho);
      salida.encolar(n.dato);
      visitar(n.izquierdo);
    });
  }

  /** @returns {Cola<T>} raíz, izquierda, derecha: reinsertando así se reconstruye la forma */
  preorden() {
    return recorrer(this.#raiz, (n, visitar, salida) => {
      salida.encolar(n.dato);
      visitar(n.izquierdo);
      visitar(n.derecho);
    });
  }

  /** @returns {Cola<T>} izquierda, derecha, raíz */
  postorden() {
    return recorrer(this.#raiz, (n, visitar, salida) => {
      visitar(n.izquierdo);
      visitar(n.derecho);
      salida.encolar(n.dato);
    });
  }

  /** @param {NodoArbol<T> | null} nodo @param {T} dato @returns {NodoArbol<T> | null} */
  #buscarNodo(nodo, dato) {
    if (nodo === null) return null;
    const c = this.#comparar(dato, nodo.dato);
    if (c === 0) return nodo;
    return this.#buscarNodo(c < 0 ? nodo.izquierdo : nodo.derecho, dato);
  }
}

/**
 * @template T
 * @param {NodoArbol<T>} nodo
 * @returns {NodoArbol<T>}
 */
function menorDe(nodo) {
  return nodo.izquierdo === null ? nodo : menorDe(nodo.izquierdo);
}

/**
 * Recorrido recursivo; "orden" decide cuándo se visita la raíz y cada hijo.
 * @template T
 * @param {NodoArbol<T> | null} raiz
 * @param {(n: NodoArbol<T>, visitar: (h: NodoArbol<T> | null) => void, salida: Cola<T>) => void} orden
 * @returns {Cola<T>}
 */
function recorrer(raiz, orden) {
  /** @type {Cola<T>} */
  const salida = new Cola();
  /** @param {NodoArbol<T> | null} n */
  const visitar = (n) => {
    if (n !== null) orden(n, visitar, salida);
  };
  visitar(raiz);
  return salida;
}
