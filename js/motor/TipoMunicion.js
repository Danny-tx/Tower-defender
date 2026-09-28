/** @typedef {'normal' | 'helado' | 'perforante' | 'explosiva'} ClaveMunicion */

/** Tipos de munición que puede disparar una defensa, con su nombre temático y costo por unidad. */
export class TipoMunicion {
  static NORMAL = new TipoMunicion('normal', 'Choclo con queso', 0); // daño estándar, gratis
  static HELADO = new TipoMunicion('helado', 'Helado de mora', 5); // daño normal + ralentiza al enemigo
  static PERFORANTE = new TipoMunicion('perforante', 'Espina de cabuya', 6); // ignora la armadura de FUERTE/ELITE
  static EXPLOSIVA = new TipoMunicion('explosiva', 'Pólvora de vísperas', 8); // daño en área a los que van detrás en la Cola

  /**
   * @param {ClaveMunicion} clave identificador (lo usa la GUI para el sprite)
   * @param {string} nombre
   * @param {number} costo
   */
  constructor(clave, nombre, costo) {
    this.clave = clave;
    this.nombre = nombre;
    this.costo = costo;
    Object.freeze(this);
  }

  /** @returns {readonly TipoMunicion[]} equivalente a TipoMunicion.values() de Java */
  static values() {
    return [TipoMunicion.NORMAL, TipoMunicion.HELADO, TipoMunicion.PERFORANTE, TipoMunicion.EXPLOSIVA];
  }

  getNombre() {
    return this.nombre;
  }

  getCosto() {
    return this.costo;
  }
}
