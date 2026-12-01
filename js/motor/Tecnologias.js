import { NodoGeneral, transformarABinario } from '../estructuras/ArbolGeneral.js';
import { Cola } from '../estructuras/Cola.js';

/** @typedef {{ clave: string, nombre: string, costo: number, descripcion: string }} Tecnologia */
/** @typedef {import('../estructuras/NodoArbol.js').NodoArbol<Tecnologia>} NodoTecnologia */

/** @returns {Tecnologia} */
const tec = (/** @type {string} */ clave, /** @type {string} */ nombre, /** @type {number} */ costo, /** @type {string} */ descripcion) =>
  Object.freeze({ clave, nombre, costo, descripcion });

/** Árbol general: la comuna, sus tres ramas y las dos hojas de cada una. */
function construirArbol() {
  const comuna = new NodoGeneral(tec('comuna', 'Comuna del Guaytambo', 0, 'El punto de partida'));

  const cosecha = comuna.agregarHijo(tec('cosecha', 'Cosecha', 30, 'Abre las mejoras del cultivo'));
  cosecha.agregarHijo(tec('abono', 'Abono orgánico', 60, '+1 flor por enemigo eliminado'));
  cosecha.agregarHijo(tec('riego', 'Riego a tiempo', 60, 'Curar cuesta la mitad'));

  const oficios = comuna.agregarHijo(tec('oficios', 'Oficios', 30, 'Abre las mejoras de los defensores'));
  oficios.agregarHijo(tec('receta', 'Receta de la abuela', 60, '+10% de daño a todas las defensas'));
  oficios.agregarHijo(tec('feria', 'Feria de proveedores', 60, 'Munición 25% más barata'));

  const minga = comuna.agregarHijo(tec('minga', 'Minga', 30, 'Abre las mejoras de las calles'));
  minga.agregarHijo(tec('madera', 'Madera de la zona', 60, 'Barricadas a 15 flores'));
  minga.agregarHijo(tec('cuadrilla', 'Cuadrilla extra', 60, 'Una tercera barricada'));
  return comuna;
}

/**
 * Tecnologías de una partida. Se definen como árbol general y el juego las
 * consulta en el árbol binario que resulta de transformarlo.
 */
export class Tecnologias {
  #general = construirArbol();
  /** @type {NodoTecnologia} */
  #binaria = transformarABinario(this.#general);
  /** @type {Cola<string>} claves compradas */
  #desbloqueadas = new Cola();

  constructor() {
    this.#desbloqueadas.encolar(this.#general.dato.clave); // la raíz empieza abierta
  }

  getRaizGeneral() {
    return this.#general;
  }

  getRaizBinaria() {
    return this.#binaria;
  }

  /**
   * Búsqueda recursiva en el árbol binario.
   * @param {string} clave
   * @returns {NodoTecnologia | null}
   */
  buscar(clave) {
    /** @param {NodoTecnologia | null} n @returns {NodoTecnologia | null} */
    const buscarEn = (n) => {
      if (n === null || n.dato.clave === clave) return n;
      return buscarEn(n.izquierdo) ?? buscarEn(n.derecho);
    };
    return buscarEn(this.#binaria);
  }

  /**
   * En el árbol binario, subir desde un hijo derecho lleva a un hermano; el
   * padre general es al que se llega subiendo desde un hijo izquierdo.
   * @param {string} clave
   * @returns {string | null}
   */
  padreGeneral(clave) {
    let nodo = this.buscar(clave);
    while (nodo !== null && nodo.padre !== null && nodo.padre.derecho === nodo) nodo = nodo.padre;
    return nodo?.padre?.dato.clave ?? null;
  }

  /** @param {string} clave */
  estaDesbloqueada(clave) {
    for (const c of this.#desbloqueadas) if (c === clave) return true;
    return false;
  }

  /** @param {string} clave @returns {boolean} true si existe, falta comprarla y su padre ya está */
  puedeDesbloquear(clave) {
    const padre = this.padreGeneral(clave);
    return padre !== null && !this.estaDesbloqueada(clave) && this.estaDesbloqueada(padre);
  }

  /** @returns {string} clave de la última comprada (al inicio, la raíz) */
  getUltimaDesbloqueada() {
    let ultima = this.#general.dato.clave;
    for (const c of this.#desbloqueadas) ultima = c;
    return ultima;
  }

  /**
   * @param {string} clave
   * @returns {boolean} false si no se puede
   */
  desbloquear(clave) {
    if (!this.puedeDesbloquear(clave)) return false;
    this.#desbloqueadas.encolar(clave);
    return true;
  }
}
