import { azarEntero } from './Azar.js';

/** @typedef {import('./CategoriaEnemigo.js').CategoriaEnemigo} CategoriaEnemigo */
/**
 * Qué clase de amenaza es; decide qué ruta toma.
 * @typedef {'PLAGA' | 'ANIMAL' | 'CLIMA'} Amenaza
 */
/** @typedef {import('./Mapa.js').Ruta} Ruta */

/**
 * Enemigo de una oleada. Las plantillas viven en el mazo (ListaCircular);
 * cada oleada usa copias escaladas con copiaEscalada().
 */
export class Enemigo {
  #nombre;
  #categoria;
  #vidaBase;
  #velocidadBase; // pasos por turno
  #vidaActual;
  #posicion = 0; // paso dentro de su ruta: 0 = Ficoa, ruta.pasos = Campo
  #amenaza;
  /** @type {Ruta | null} se asigna al empezar la oleada */
  #ruta = null;
  #posicionAnterior = 0; // solo para animar el movimiento en la GUI
  #danioAlLlegar = 0; // ya escalado para su oleada
  // Ralentización temporal (munición HELADO)
  #turnosRalentizado = 0;
  #factorRalentizacion = 1;

  /**
   * @param {string} nombre
   * @param {CategoriaEnemigo} categoria
   * @param {number} vidaBase
   * @param {number} velocidadBase
   * @param {Amenaza} amenaza
   */
  constructor(nombre, categoria, vidaBase, velocidadBase, amenaza) {
    this.#amenaza = amenaza;
    this.#nombre = nombre;
    this.#categoria = categoria;
    this.#vidaBase = vidaBase;
    this.#velocidadBase = velocidadBase;
    this.#vidaActual = vidaBase;
  }

  /**
   * Copia escalada según la oleada, lista para entrar a la Cola del camino.
   * @param {number} multiplicadorStats
   * @returns {Enemigo}
   */
  copiaEscalada(multiplicadorStats) {
    const vidaEscalada = Math.round(this.#vidaBase * multiplicadorStats);
    const copia = new Enemigo(this.#nombre, this.#categoria, vidaEscalada, this.#velocidadBase, this.#amenaza);
    const cat = this.#categoria;
    const danioBase = azarEntero(cat.danioMaximo - cat.danioMinimo + 1) + cat.danioMinimo;
    copia.#danioAlLlegar = Math.round(danioBase * multiplicadorStats);
    return copia;
  }

  /**
   * Avanza según su velocidad (reducida si está ralentizado) SIN pasar de
   * limitePosicion: así nunca adelanta al que va delante en la Cola FIFO.
   * @param {number} limitePosicion
   * @returns {boolean} true si llegó al final
   */
  avanzar(limitePosicion) {
    this.#posicionAnterior = this.#posicion;
    let velocidadEfectiva = this.#velocidadBase;
    if (this.#turnosRalentizado > 0) {
      velocidadEfectiva *= this.#factorRalentizacion;
      this.#turnosRalentizado--;
    }
    const avance = Math.max(1, Math.round(velocidadEfectiva)); // nunca se detiene por completo
    const meta = this.#ruta?.pasos ?? 0;
    this.#posicion = Math.min(this.#posicion + avance, limitePosicion, meta);
    return this.#posicion >= meta;
  }

  /**
   * Efecto temporal de ralentización.
   * @param {number} factor
   * @param {number} turnos
   */
  ralentizar(factor, turnos) {
    this.#factorRalentizacion = factor;
    this.#turnosRalentizado = turnos;
  }

  /**
   * Daño respetando armadura (mínimo 1).
   * @param {number} cantidad
   * @returns {boolean} true si murió
   */
  recibirDanio(cantidad) {
    const danioReal = Math.round(cantidad * (1 - this.#categoria.reduccionArmadura));
    this.#vidaActual -= Math.max(1, danioReal);
    return this.#vidaActual <= 0;
  }

  /**
   * Daño ignorando armadura (munición perforante).
   * @param {number} cantidad
   * @returns {boolean} true si murió
   */
  recibirDanioPerforante(cantidad) {
    this.#vidaActual -= cantidad;
    return this.#vidaActual <= 0;
  }

  getAmenaza() {
    return this.#amenaza;
  }

  /** @param {Ruta} ruta */
  setRuta(ruta) {
    this.#ruta = ruta;
  }

  /** @returns {Ruta | null} */
  getRuta() {
    return this.#ruta;
  }

  /** @returns {number} pasos que le faltan para llegar al Campo */
  getPasosRestantes() {
    return (this.#ruta?.pasos ?? 0) - this.#posicion;
  }

  getNombre() {
    return this.#nombre;
  }

  getCategoria() {
    return this.#categoria;
  }

  getVidaActual() {
    return this.#vidaActual;
  }

  getVidaBase() {
    return this.#vidaBase;
  }

  getVelocidadBase() {
    return this.#velocidadBase;
  }

  getPosicion() {
    return this.#posicion;
  }

  getPosicionAnterior() {
    return this.#posicionAnterior;
  }

  getDanioAlLlegar() {
    return this.#danioAlLlegar;
  }

  estaRalentizado() {
    return this.#turnosRalentizado > 0;
  }

  toString() {
    const camino = this.#ruta ? ` Ruta ${this.#ruta.numero} · ${this.#posicion}/${this.#ruta.pasos}` : '';
    return `${this.#nombre} (HP:${this.#vidaActual}/${this.#vidaBase}${camino})`;
  }
}
