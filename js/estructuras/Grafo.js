import { Cola } from './Cola.js';
import { NodoArco } from './NodoArco.js';
import { NodoSimple } from './NodoSimple.js';
import { NodoVertice } from './NodoVertice.js';
import { Pila } from './Pila.js';

/**
 * Grafo dirigido y ponderado por los arcos, representado con una multilista:
 * una lista de vértices y, en cada uno, la lista de arcos que salen de él.
 * Los vértices se comparan con ===. Uso: el mapa de calles de Ambato.
 * @template T
 */
export class Grafo {
  /** @type {NodoVertice<T> | null} */
  #primero = null;
  #cantidad = 0;

  /** @returns {boolean} */
  estaVacio() {
    return this.#primero === null;
  }

  /** @returns {number} */
  getCantidadVertices() {
    return this.#cantidad;
  }

  // ------------------------------------------------------------ altas y bajas

  /**
   * Agrega el vértice al final de la lista.
   * @param {T} dato
   * @returns {boolean} false si ya existía
   */
  insertarVertice(dato) {
    const nuevo = new NodoVertice(dato);
    if (this.#primero === null) {
      this.#primero = nuevo;
    } else {
      let actual = this.#primero;
      for (;;) {
        if (actual.dato === dato) return false;
        if (actual.siguiente === null) break;
        actual = actual.siguiente;
      }
      actual.siguiente = nuevo;
    }
    this.#cantidad++;
    return true;
  }

  /**
   * Agrega el arco origen -> destino en la lista del origen: al final, o en la
   * posición indicada (0 = primero). Con la posición se puede reponer un arco
   * eliminado justo donde estaba.
   * @param {T} origen
   * @param {T} destino
   * @param {number} peso
   * @param {number} [posicion] si pasa del final, se agrega al final
   * @returns {boolean} false si falta un vértice o el arco ya existía
   */
  insertarArco(origen, destino, peso, posicion = Number.MAX_SAFE_INTEGER) {
    const desde = this.#buscar(origen);
    const hasta = this.#buscar(destino);
    if (desde === null || hasta === null || this.#buscarArco(desde, destino) !== null) return false;
    const nuevo = new NodoArco(hasta, peso);
    if (desde.primerArco === null || posicion <= 0) {
      nuevo.siguiente = desde.primerArco;
      desde.primerArco = nuevo;
    } else {
      let arco = desde.primerArco;
      for (let i = 1; i < posicion && arco.siguiente !== null; i++) arco = arco.siguiente;
      nuevo.siguiente = arco.siguiente;
      arco.siguiente = nuevo;
    }
    hasta.referencias++;
    return true;
  }

  /**
   * @param {T} origen
   * @param {T} destino
   * @returns {number} posición del arco en la lista del origen (0 = primero), o -1
   */
  posicionArco(origen, destino) {
    let i = 0;
    for (let arco = this.#buscar(origen)?.primerArco ?? null; arco !== null; arco = arco.siguiente, i++) {
      if (arco.destino.dato === destino) return i;
    }
    return -1;
  }

  /**
   * @param {T} origen
   * @param {T} destino
   * @returns {boolean} false si el arco no existía
   */
  eliminarArco(origen, destino) {
    const desde = this.#buscar(origen);
    if (desde === null) return false;
    /** @type {NodoArco<T> | null} */
    let previo = null;
    for (let arco = desde.primerArco; arco !== null; previo = arco, arco = arco.siguiente) {
      if (arco.destino.dato !== destino) continue;
      if (previo === null) desde.primerArco = arco.siguiente;
      else previo.siguiente = arco.siguiente;
      arco.destino.referencias--;
      return true;
    }
    return false;
  }

  /**
   * Quita el vértice junto con los arcos que salen de él y los que le llegan.
   * @param {T} dato
   * @returns {boolean} false si no existía
   */
  eliminarVertice(dato) {
    const victima = this.#buscar(dato);
    if (victima === null) return false;
    // arcos salientes: sus destinos pierden una referencia
    for (let arco = victima.primerArco; arco !== null; arco = arco.siguiente) arco.destino.referencias--;
    victima.primerArco = null;
    // arcos entrantes
    for (let v = this.#primero; v !== null; v = v.siguiente) this.eliminarArco(v.dato, dato);
    if (this.#primero === victima) {
      this.#primero = victima.siguiente;
    } else {
      let previo = /** @type {NodoVertice<T>} */ (this.#primero);
      while (previo.siguiente !== victima) previo = /** @type {NodoVertice<T>} */ (previo.siguiente);
      previo.siguiente = victima.siguiente;
    }
    this.#cantidad--;
    return true;
  }

  // ------------------------------------------------------------ consultas

  /**
   * @param {T} a
   * @param {T} b
   * @returns {boolean} true si b es adyacente a a (existe el arco a -> b)
   */
  sonAdyacentes(a, b) {
    return this.getPeso(a, b) !== null;
  }

  /**
   * @param {T} a
   * @param {T} b
   * @returns {number | null}
   */
  getPeso(a, b) {
    const desde = this.#buscar(a);
    const arco = desde === null ? null : this.#buscarArco(desde, b);
    return arco === null ? null : arco.peso;
  }

  /**
   * @param {T} dato
   * @returns {Cola<T>} destinos de los arcos que salen del vértice
   */
  obtenerAdyacentes(dato) {
    /** @type {Cola<T>} */
    const cola = new Cola();
    for (let arco = this.#buscar(dato)?.primerArco ?? null; arco !== null; arco = arco.siguiente) {
      cola.encolar(arco.destino.dato);
    }
    return cola;
  }

  /**
   * @param {T} dato
   * @returns {Cola<T>} orígenes de los arcos que llegan al vértice
   */
  obtenerIncidentes(dato) {
    /** @type {Cola<T>} */
    const cola = new Cola();
    for (let v = this.#primero; v !== null; v = v.siguiente) {
      if (this.#buscarArco(v, dato) !== null) cola.encolar(v.dato);
    }
    return cola;
  }

  /** @param {T} dato @returns {number} contador de referencia del vértice */
  gradoEntrada(dato) {
    return this.#buscar(dato)?.referencias ?? 0;
  }

  /** @param {T} dato @returns {number} */
  gradoSalida(dato) {
    return this.obtenerAdyacentes(dato).getTamanio();
  }

  // ------------------------------------------------------------ caminos y ciclos

  /**
   * Un camino de exactamente k arcos (puede repetir vértices).
   * @param {T} origen
   * @param {T} destino
   * @param {number} k
   * @returns {Cola<T> | null}
   */
  caminoDeLongitud(origen, destino, k) {
    const desde = this.#buscar(origen);
    /** @type {Pila<T>} */
    const pila = new Pila();
    /** @param {NodoVertice<T>} v @param {number} faltan @returns {boolean} */
    const buscar = (v, faltan) => {
      let encontrado = faltan === 0 && v.dato === destino;
      for (let arco = v.primerArco; !encontrado && faltan > 0 && arco !== null; arco = arco.siguiente) {
        encontrado = buscar(arco.destino, faltan - 1);
      }
      if (encontrado) pila.apilar(v.dato); // se apila al volver: queda el origen arriba
      return encontrado;
    };
    if (desde === null || !buscar(desde, k)) return null;
    /** @type {Cola<T>} */
    const camino = new Cola();
    while (!pila.estaVacia()) camino.encolar(pila.desapilar());
    return camino;
  }

  /**
   * @param {T} origen
   * @param {T} destino
   * @returns {boolean} true si se puede llegar (un vértice llega a sí mismo)
   */
  existeCamino(origen, destino) {
    const desde = this.#buscar(origen);
    if (desde === null) return false;
    /** @param {NodoVertice<T>} v @returns {boolean} */
    const buscar = (v) => {
      if (v.dato === destino) return true;
      v.marcado = true;
      for (let arco = v.primerArco; arco !== null; arco = arco.siguiente) {
        if (!arco.destino.marcado && buscar(arco.destino)) return true;
      }
      return false;
    };
    const existe = buscar(desde);
    this.#limpiarMarcas();
    return existe;
  }

  /**
   * Todos los caminos simples (sin repetir vértices) de origen a destino, por
   * búsqueda recursiva: se marca el vértice al entrar y se desmarca al volver.
   * @param {T} origen
   * @param {T} destino
   * @param {(dato: T) => void} [alVisitar] se llama al entrar a cada vértice
   * @returns {Cola<Cola<T>>}
   */
  caminosSimples(origen, destino, alVisitar) {
    /** @type {Cola<Cola<T>>} */
    const caminos = new Cola();
    const desde = this.#buscar(origen);
    if (desde === null) return caminos;
    /**
     * @param {NodoVertice<T>} v
     * @param {NodoSimple<T> | null} recorrido camino hasta aquí, del último al primero
     */
    const explorar = (v, recorrido) => {
      alVisitar?.(v.dato);
      const paso = new NodoSimple(v.dato);
      paso.siguiente = recorrido;
      if (v.dato === destino) {
        caminos.encolar(enOrden(paso));
        return;
      }
      v.marcado = true;
      for (let arco = v.primerArco; arco !== null; arco = arco.siguiente) {
        if (!arco.destino.marcado) explorar(arco.destino, paso);
      }
      v.marcado = false;
    };
    explorar(desde, null);
    return caminos;
  }

  /** @returns {boolean} true si hay al menos un ciclo (incluye bucles) */
  esCiclico() {
    /** @param {NodoVertice<T>} v @returns {boolean} */
    const hayCiclo = (v) => {
      if (v.marcado) return true; // volvimos a un vértice del camino actual
      if (v.revisado) return false;
      v.marcado = true;
      for (let arco = v.primerArco; arco !== null; arco = arco.siguiente) {
        if (hayCiclo(arco.destino)) return true;
      }
      v.marcado = false;
      v.revisado = true;
      return false;
    };
    let ciclico = false;
    for (let v = this.#primero; !ciclico && v !== null; v = v.siguiente) ciclico = hayCiclo(v);
    this.#limpiarMarcas();
    return ciclico;
  }

  /**
   * Representación matricial generada a partir de la multilista.
   * @returns {{ vertices: T[], pesos: number[][] }} pesos[i][j] = 0 si no hay arco
   */
  matrizAdyacencia() {
    const vertices = [...this];
    const pesos = vertices.map((a) => vertices.map((b) => this.getPeso(a, b) ?? 0));
    return { vertices, pesos };
  }

  /** @returns {Generator<T>} datos de los vértices en orden de inserción */
  *[Symbol.iterator]() {
    for (let v = this.#primero; v !== null; v = v.siguiente) yield v.dato;
  }

  // ------------------------------------------------------------ privados

  /** @param {T} dato @returns {NodoVertice<T> | null} */
  #buscar(dato) {
    let v = this.#primero;
    while (v !== null && v.dato !== dato) v = v.siguiente;
    return v;
  }

  /** @param {NodoVertice<T>} desde @param {T} destino @returns {NodoArco<T> | null} */
  #buscarArco(desde, destino) {
    let arco = desde.primerArco;
    while (arco !== null && arco.destino.dato !== destino) arco = arco.siguiente;
    return arco;
  }

  #limpiarMarcas() {
    for (let v = this.#primero; v !== null; v = v.siguiente) {
      v.marcado = false;
      v.revisado = false;
    }
  }
}

/**
 * Convierte un recorrido enlazado del último al primero en una Cola del primero al último.
 * @template T
 * @param {NodoSimple<T>} ultimo
 * @returns {Cola<T>}
 */
function enOrden(ultimo) {
  /** @type {Cola<T>} */
  const cola = new Cola();
  /** @param {NodoSimple<T> | null} nodo */
  const agregar = (nodo) => {
    if (nodo === null) return;
    agregar(nodo.siguiente);
    cola.encolar(nodo.dato);
  };
  agregar(ultimo);
  return cola;
}
