import { ListaDoble } from '../estructuras/ListaDoble.js';
import { InventarioMunicion } from './InventarioMunicion.js';
import { Municion } from './Municion.js';
import { NivelMejora } from './NivelMejora.js';
import { TipoMunicion } from './TipoMunicion.js';

/** @typedef {import('../estructuras/NodoDoble.js').NodoDoble<NivelMejora>} NodoNivel */
/** @typedef {import('./NivelMejora.js').RamaMejora} RamaMejora */
/** @typedef {import('./TipoDefensa.js').TipoDefensa} TipoDefensa */

/**
 * Defensa colocada en el camino hacia el Campo de Guaytambos.
 * Una sola clase para todos los tipos: nombre, daño, rango y descripción
 * se toman de TipoDefensa.
 *
 * La progresión de mejoras es una lista doblemente enlazada de NivelMejora:
 *
 *   [Nv1] <-> [Nv2] ──┬──> [Nv3 RÁPIDA] <-> [Nv4 RÁPIDA]
 *                     └──> [Nv3 DOBLE]  <-> [Nv4 DOBLE]
 *
 * "progresion" contiene los niveles comunes (1 y 2). Cada rama es su propia
 * ListaDoble y su primer nodo apunta con "anterior" de vuelta al nivel 2.
 * Así "actual" navega solo con los punteros siguiente/anterior, y la rama
 * activa se sabe por el dato del propio nodo (NivelMejora.getRama()).
 */
export class Defensa {
  #tipo;
  #posicionEnCamino;
  #inventario = new InventarioMunicion();
  /** @type {ListaDoble<NivelMejora>} niveles comunes 1 y 2 */
  #progresion = new ListaDoble();
  /** @type {NodoNivel} */
  #inicioRamaRapida;
  /** @type {NodoNivel} */
  #inicioRamaDoble;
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

    // ----- Construcción de la progresión de mejoras (ListaDoble) -----
    const n1 = this.#progresion.agregarFinal(new NivelMejora(1, 'BASE', 1.0, 1, 'Nivel inicial'));
    const n2 = this.#progresion.agregarFinal(new NivelMejora(2, 'BASE', 1.6, 1, 'Mejora base (+60% daño) - elige rama'));
    this.#inicioRamaRapida = Defensa.#crearRama(n2,
      new NivelMejora(3, 'RAPIDA', 1.5, 2, 'Rama rápida: 2 disparos/turno'),
      new NivelMejora(4, 'RAPIDA', 1.8, 3, 'Rama rápida: 3 disparos/turno'));
    this.#inicioRamaDoble = Defensa.#crearRama(n2,
      new NivelMejora(3, 'DOBLE', 2.5, 1, 'Rama doble: proyectil doble'),
      new NivelMejora(4, 'DOBLE', 3.5, 1, 'Rama doble: proyectil doble reforzado'));
    this.#actual = n1; // toda defensa empieza en nivel 1
  }

  /**
   * Arma una rama como ListaDoble y enlaza su primer nodo de vuelta al nodo
   * de bifurcación (nivel 2), para poder retroceder desde la rama.
   * @param {NodoNivel} bifurcacion
   * @param {NivelMejora} primero
   * @param {NivelMejora} segundo
   * @returns {NodoNivel}
   */
  static #crearRama(bifurcacion, primero, segundo) {
    /** @type {ListaDoble<NivelMejora>} */
    const rama = new ListaDoble();
    rama.agregarFinal(primero);
    rama.agregarFinal(segundo);
    const cabeza = /** @type {NodoNivel} */ (rama.getCabeza());
    cabeza.anterior = bifurcacion;
    return cabeza;
  }

  /** @returns {boolean} true si "actual" es el nivel 2 base, donde se bifurcan las ramas */
  #estaEnBifurcacion() {
    return this.#actual === this.#progresion.getCola();
  }

  /** Avanza un nivel en la progresión de mejoras. */
  mejorar() {
    if (this.#estaEnBifurcacion()) {
      throw new Error('Debes elegir una rama de mejora primero (elegirRama).');
    }
    if (this.#actual.siguiente === null) {
      throw new Error(`${this.getNombre()} ya alcanzó el nivel máximo de su rama.`);
    }
    this.#actual = this.#actual.siguiente;
  }

  /**
   * Elige la rama de especialización (solo disponible al llegar al nivel 2).
   * @param {RamaMejora} rama
   */
  elegirRama(rama) {
    if (!this.#estaEnBifurcacion()) {
      throw new Error('Solo puedes elegir rama al llegar al nivel 2.');
    }
    if (rama === 'RAPIDA') {
      this.#actual = this.#inicioRamaRapida;
    } else if (rama === 'DOBLE') {
      this.#actual = this.#inicioRamaDoble;
    } else {
      throw new Error('Rama inválida.');
    }
  }

  /**
   * Retrocede un nivel (desmejora) con el puntero "anterior" de la lista doble.
   * Desde el primer nivel de una rama se vuelve al nivel 2 base y la rama
   * queda sin elegir (se puede escoger de nuevo).
   */
  retroceder() {
    if (this.#actual.anterior === null) {
      throw new Error(`${this.getNombre()} ya está en su nivel mínimo.`);
    }
    this.#actual = this.#actual.anterior;
  }

  /** @returns {boolean} true si llegó al nivel 2 sin rama elegida */
  puedeElegirRama() {
    return this.#estaEnBifurcacion();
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

  getProgresion() {
    return this.#progresion;
  }

  getInicioRamaRapida() {
    return this.#inicioRamaRapida;
  }

  getInicioRamaDoble() {
    return this.#inicioRamaDoble;
  }

  toString() {
    return `${this.getNombre()} [${this.getDescripcionTipo()}] Nv.${this.#actual.dato.getNumeroNivel()} Danio:${this.getDanioCalculado()} Pos:${this.#posicionEnCamino} Rango:${this.getRango()}`;
  }
}
