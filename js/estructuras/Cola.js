import { NodoSimple } from './NodoSimple.js';

/**
 * Cola FIFO con nodos enlazados. Uso: el camino de los enemigos;
 * nadie se adelanta al que entró antes.
 * encolar y desencolar son O(1) (referencias a cabeza y cola).
 * @template T
 */
export class Cola {
  /** @type {NodoSimple<T> | null} */
  #cabeza = null;
  /** @type {NodoSimple<T> | null} */
  #cola = null;
  #tamanio = 0;

  /**
   * Agrega un elemento al final. O(1).
   * @param {T} dato
   */
  encolar(dato) {
    const nuevo = new NodoSimple(dato);
    if (this.#cola === null) {
      this.#cabeza = nuevo;
    } else {
      this.#cola.siguiente = nuevo;
    }
    this.#cola = nuevo;
    this.#tamanio++;
  }

  /**
   * Remueve y retorna el elemento del frente. O(1).
   * @returns {T}
   */
  desencolar() {
    if (this.#cabeza === null) {
      throw new Error('La cola está vacía, no hay nada que desencolar.');
    }
    const dato = this.#cabeza.dato;
    this.#cabeza = this.#cabeza.siguiente;
    this.#tamanio--;
    if (this.#cabeza === null) {
      this.#cola = null;
    }
    return dato;
  }

  /**
   * Devuelve (sin remover) el elemento del frente.
   * @returns {T}
   */
  verFrente() {
    if (this.#cabeza === null) {
      throw new Error('La cola está vacía.');
    }
    return this.#cabeza.dato;
  }

  /** @returns {boolean} */
  estaVacia() {
    return this.#tamanio === 0;
  }

  /** @returns {number} */
  getTamanio() {
    return this.#tamanio;
  }

  /**
   * Recorre de frente a fin sin modificar el orden (solo lectura).
   * @returns {Generator<T>}
   */
  *[Symbol.iterator]() {
    let actual = this.#cabeza;
    while (actual !== null) {
      yield actual.dato;
      actual = actual.siguiente;
    }
  }

  /**
   * Quita todos los elementos que cumplen la condición SIN alterar el orden
   * de los que se quedan (ej. enemigos muertos). Devuelve los quitados en otra Cola.
   * @param {(dato: T) => boolean} condicion
   * @returns {Cola<T>}
   */
  extraerCoincidencias(condicion) {
    /** @type {Cola<T>} */
    const extraidos = new Cola();
    /** @type {NodoSimple<T> | null} */
    let nuevaCabeza = null;
    /** @type {NodoSimple<T> | null} */
    let nuevaCola = null;
    let nuevoTamanio = 0;

    let actual = this.#cabeza;
    while (actual !== null) {
      const siguiente = actual.siguiente;
      if (condicion(actual.dato)) {
        extraidos.encolar(actual.dato);
      } else {
        // se reenlaza el nodo que se queda
        actual.siguiente = null;
        if (nuevaCola === null) {
          nuevaCabeza = actual;
        } else {
          nuevaCola.siguiente = actual;
        }
        nuevaCola = actual;
        nuevoTamanio++;
      }
      actual = siguiente;
    }
    this.#cabeza = nuevaCabeza;
    this.#cola = nuevaCola;
    this.#tamanio = nuevoTamanio;
    return extraidos;
  }

  /**
   * Representación de frente a fin.
   * @param {(dato: T) => string} [aTexto]
   * @returns {string}
   */
  representarComoTexto(aTexto = String) {
    if (this.estaVacia()) return '[ vacía ]';
    let texto = '';
    for (const dato of this) texto += '[' + aTexto(dato) + '] -> ';
    return texto + 'FIN';
  }
}
