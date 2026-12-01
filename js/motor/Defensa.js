import { NodoArbol } from '../estructuras/NodoArbol.js';
import { InventarioMunicion } from './InventarioMunicion.js';
import { Municion } from './Municion.js';
import { NivelMejora } from './NivelMejora.js';
import { TipoMunicion } from './TipoMunicion.js';

/** @typedef {NodoArbol<NivelMejora>} NodoNivel */
/** @typedef {import('./NivelMejora.js').RamaMejora} RamaMejora */
/** @typedef {import('./TipoDefensa.js').TipoDefensa} TipoDefensa */

/**
 * Defensa colocada en el camino hacia el Campo de Guaytambos.
 * Una sola clase para todos los tipos: nombre, daño, rango y descripción
 * se toman de TipoDefensa.
 *
 * La progresión de mejoras es un árbol binario de NivelMejora:
 *
 *   Nv1
 *    └─izq─ Nv2
 *            ├─izq─ Nv3 RÁPIDA ─izq─ Nv4 RÁPIDA
 *            └─der─ Nv3 DOBLE  ─izq─ Nv4 DOBLE
 *
 * Mejorar baja por el árbol y degradar sube con la referencia "padre". Cuando
 * hay un solo camino es el hijo izquierdo; en Nv2 se elige izquierda (rápida)
 * o derecha (doble).
 */
export class Defensa {
  #tipo;
  #posicionEnCamino;
  #inventario = new InventarioMunicion();
  /** @type {NodoNivel} */
  #raiz;
  /** @type {NodoNivel} */
  #actual;

  /**
   * @param {TipoDefensa} tipo
   * @param {number} posicionEnCamino
   */
  constructor(tipo, posicionEnCamino) {
    this.#tipo = tipo;
    this.#posicionEnCamino = posicionEnCamino;
    if (tipo.getMunicionInicial() !== TipoMunicion.NORMAL) {
      this.#inventario.cargarPatron([new Municion(tipo.getMunicionInicial())], true);
    }

    // ----- Construcción del árbol de mejoras -----
    this.#raiz = new NodoArbol(new NivelMejora(1, 'BASE', 1.0, 1, 'Nivel inicial'));
    const n2 = this.#raiz.ponerIzquierdo(new NivelMejora(2, 'BASE', 1.6, 1, 'Mejora base (+60% daño) - elige rama'));
    n2.ponerIzquierdo(new NivelMejora(3, 'RAPIDA', 1.5, 2, 'Rama rápida: 2 disparos/turno'))
      .ponerIzquierdo(new NivelMejora(4, 'RAPIDA', 1.8, 3, 'Rama rápida: 3 disparos/turno'));
    n2.ponerDerecho(new NivelMejora(3, 'DOBLE', 2.5, 1, 'Rama doble: proyectil doble'))
      .ponerIzquierdo(new NivelMejora(4, 'DOBLE', 3.5, 1, 'Rama doble: proyectil doble reforzado'));
    this.#actual = this.#raiz; // toda defensa empieza en nivel 1
  }

  /** Baja un nivel en el árbol de mejoras. */
  mejorar() {
    if (this.puedeElegirRama()) {
      throw new Error('Debes elegir una rama de mejora primero (elegirRama).');
    }
    if (this.#actual.izquierdo === null) {
      throw new Error(`${this.getNombre()} ya alcanzó el nivel máximo de su rama.`);
    }
    this.#actual = this.#actual.izquierdo;
  }

  /**
   * Elige la rama de especialización (solo disponible al llegar al nivel 2).
   * @param {RamaMejora} rama
   */
  elegirRama(rama) {
    if (!this.puedeElegirRama()) {
      throw new Error('Solo puedes elegir rama al llegar al nivel 2.');
    }
    if (rama !== 'RAPIDA' && rama !== 'DOBLE') {
      throw new Error('Rama inválida.');
    }
    const hijo = rama === 'RAPIDA' ? this.#actual.izquierdo : this.#actual.derecho;
    this.#actual = /** @type {NodoNivel} */ (hijo);
  }

  /**
   * Sube un nivel con la referencia "padre". Al volver a la bifurcación la
   * rama queda sin elegir (se puede escoger de nuevo).
   */
  degradar() {
    if (this.#actual.padre === null) {
      throw new Error(`${this.getNombre()} ya está en su nivel mínimo.`);
    }
    this.#actual = this.#actual.padre;
  }

  /** @returns {boolean} true si el nodo actual tiene dos hijos (hay que elegir) */
  puedeElegirRama() {
    return this.#actual.izquierdo !== null && this.#actual.derecho !== null;
  }

  /** @returns {boolean} true si hay un único nivel siguiente */
  puedeMejorar() {
    return !this.puedeElegirRama() && this.#actual.izquierdo !== null;
  }

  /** @returns {boolean} */
  puedeDegradar() {
    return this.#actual.padre !== null;
  }

  /** @returns {RamaMejora} rama elegida actualmente (BASE si todavía no se ha elegido) */
  getRamaActiva() {
    return this.#actual.dato.getRama();
  }

  /** @returns {NivelMejora} */
  getNivelActual() {
    return this.#actual.dato;
  }

  /** @returns {number} */
  getDanioCalculado() {
    return Math.round(this.#tipo.getDanioBase() * this.#actual.dato.getMultiplicadorDanio());
  }

  /** @returns {number} */
  getDisparosPorTurno() {
    return this.#actual.dato.getDisparosPorTurno();
  }

  /**
   * Compra o cambia el patrón de munición (combo o individual).
   * @param {Iterable<Municion>} patron
   * @param {boolean} reemplazar
   */
  cargarMunicion(patron, reemplazar) {
    this.#inventario.cargarPatron(patron, reemplazar);
  }

  getInventario() {
    return this.#inventario;
  }

  getTipo() {
    return this.#tipo;
  }

  getNombre() {
    return this.#tipo.getNombre();
  }

  getRango() {
    return this.#tipo.getRango();
  }

  getPosicionEnCamino() {
    return this.#posicionEnCamino;
  }

  /** @param {number} posicion */
  setPosicionEnCamino(posicion) {
    this.#posicionEnCamino = posicion;
  }

  /** @returns {string} estilo de combate, tomado de TipoDefensa */
  getDescripcionTipo() {
    return this.#tipo.getDescripcion();
  }

  // --- Acceso de solo lectura a los nodos para dibujar el árbol de mejoras ---
  getNodoActual() {
    return this.#actual;
  }

  getRaizMejoras() {
    return this.#raiz;
  }

  toString() {
    return `${this.getNombre()} [${this.getDescripcionTipo()}] Nv.${this.#actual.dato.getNumeroNivel()} Danio:${this.getDanioCalculado()} Pos:${this.#posicionEnCamino} Rango:${this.getRango()}`;
  }
}
