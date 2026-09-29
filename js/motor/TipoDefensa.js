import { TipoMunicion } from './TipoMunicion.js';

/** @typedef {'vendedora' | 'panadero' | 'helados'} ClaveDefensa */

/**
 * Tipos de defensa disponibles para proteger el Campo de Guaytambos.
 * Cada tipo guarda sus estadísticas fijas (al estilo de CategoriaEnemigo),
 * así una sola clase Defensa sirve para los tres sin necesidad de subclases.
 */
export class TipoDefensa {
  // (clave, nombre, danioBase, rango, costo, municionInicial, descripcion)
  static VENDEDORA_CHOCLO = new TipoDefensa('vendedora', 'Vendedora de Choclos', 49, 4, 60, TipoMunicion.NORMAL,
    'Balanceada: daño y rango medios');
  static PANADERO_PINLLO = new TipoDefensa('panadero', 'Panadero de Pinllo', 28, 3, 45, TipoMunicion.NORMAL,
    'Rápido: lanza migajas de pan, daño bajo, rango corto');
  static CARRO_HELADOS = new TipoDefensa('helados', 'Carro de Helados del Parque Montalvo', 56, 5, 80, TipoMunicion.HELADO,
    'Lanza helados que ralentizan al enemigo, rango largo');

  /**
   * @param {ClaveDefensa} clave identificador (lo usa la GUI para el sprite)
   * @param {string} nombre
   * @param {number} danioBase
   * @param {number} rango
   * @param {number} costo
   * @param {TipoMunicion} municionInicial
   * @param {string} descripcion
   */
  constructor(clave, nombre, danioBase, rango, costo, municionInicial, descripcion) {
    this.clave = clave;
    this.nombre = nombre;
    this.danioBase = danioBase;
    this.rango = rango;
    this.costo = costo;
    this.municionInicial = municionInicial;
    this.descripcion = descripcion;
    Object.freeze(this);
  }

  /** @returns {readonly TipoDefensa[]} equivalente a TipoDefensa.values() de Java */
  static values() {
    return [TipoDefensa.VENDEDORA_CHOCLO, TipoDefensa.PANADERO_PINLLO, TipoDefensa.CARRO_HELADOS];
  }

  getNombre() {
    return this.nombre;
  }

  getDanioBase() {
    return this.danioBase;
  }

  getRango() {
    return this.rango;
  }

  getCosto() {
    return this.costo;
  }

  getMunicionInicial() {
    return this.municionInicial;
  }

  getDescripcion() {
    return this.descripcion;
  }
}
