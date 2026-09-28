/**
 * Categoría de un enemigo: rango de daño al jugador si llega al final y
 * armadura. FUERTE y ELITE reducen el daño recibido; la munición
 * PERFORANTE ignora esa reducción.
 */
export class CategoriaEnemigo {
  static DEBIL = new CategoriaEnemigo('DEBIL', 3, 5, 0.0);
  static NORMAL = new CategoriaEnemigo('NORMAL', 6, 9, 0.0);
  static FUERTE = new CategoriaEnemigo('FUERTE', 10, 15, 0.25);
  static ELITE = new CategoriaEnemigo('ELITE', 20, 25, 0.4);

  /**
   * @param {'DEBIL' | 'NORMAL' | 'FUERTE' | 'ELITE'} nombre
   * @param {number} danioMinimo
   * @param {number} danioMaximo
   * @param {number} reduccionArmadura
   */
  constructor(nombre, danioMinimo, danioMaximo, reduccionArmadura) {
    this.nombre = nombre;
    this.danioMinimo = danioMinimo;
    this.danioMaximo = danioMaximo;
    this.reduccionArmadura = reduccionArmadura;
    Object.freeze(this);
  }

  toString() {
    return this.nombre;
  }
}
