import { Cola } from '../estructuras/Cola.js';
import { CategoriaEnemigo } from './CategoriaEnemigo.js';

/** @typedef {import('./Enemigo.js').Enemigo} Enemigo */
/** @typedef {import('./MazoEnemigos.js').MazoEnemigos} MazoEnemigos */

/**
 * Genera cada oleada de enemigos aplicando las fórmulas de escalado de
 * dificultad. La vida y el daño de los enemigos crecen de forma EXPONENCIAL,
 * mientras que los puntos que dan al morir son fijos por tipo de enemigo:
 * al principio el jugador se fortalece rápido, pero tarde o temprano la
 * curva exponencial lo alcanza. Así cada oleada extra de récord cuesta más.
 *
 * Normal:   enemigos(n) = 3 + 3*(n-1)   | multiplicador(n) = 1.13^(n-1)
 * Hardcore: enemigos(n) = 3 + (n-1)     | multiplicador(n) = 1.18^(n-1)
 *
 * Economía: eliminar un enemigo da 2 + vidaOriginal/3 puntos y no hay bono
 * por superar una oleada. Estas constantes mantienen, con las tres rutas, la
 * dificultad que medían los bots con un solo camino (tests/balance.test.js).
 *
 * Introducción gradual: la oleada 1 solo trae enemigos DEBIL, los NORMAL
 * aparecen desde la oleada 2, los FUERTE desde la 3 y los ELITE (jefes,
 * Helada y Sequía) desde la oleada 5.
 */
export class GestorOleadas {
  static CRECIMIENTO_NORMAL = 1.13; // +13% por oleada
  static CRECIMIENTO_HARDCORE = 1.18; // +18% por oleada
  static OLEADA_INICIO_NORMALES = 2;
  static OLEADA_INICIO_FUERTES = 3;
  static OLEADA_INICIO_ELITES = 5;
  static PUNTOS_BASE_ELIMINACION = 2;
  static DIVISOR_VIDA_PUNTOS = 3;

  #mazo;
  #modoHardcore;

  /**
   * @param {MazoEnemigos} mazo
   * @param {boolean} modoHardcore
   */
  constructor(mazo, modoHardcore) {
    this.#mazo = mazo;
    this.#modoHardcore = modoHardcore;
  }

  /** @param {number} numeroOleada */
  calcularCantidadEnemigos(numeroOleada) {
    // Hardcore trae menos enemigos por oleada, pero crecen más rápido y
    // uno solo que llegue al campo termina la partida.
    const incremento = this.#modoHardcore ? 1 : 3;
    return 3 + incremento * (numeroOleada - 1);
  }

  /** @param {number} numeroOleada */
  calcularMultiplicadorStats(numeroOleada) {
    const crecimiento = this.#modoHardcore ? GestorOleadas.CRECIMIENTO_HARDCORE : GestorOleadas.CRECIMIENTO_NORMAL;
    return Math.pow(crecimiento, numeroOleada - 1);
  }

  /**
   * true si esa categoría de enemigo ya puede aparecer en la oleada indicada.
   * @param {CategoriaEnemigo} categoria
   * @param {number} numeroOleada
   */
  categoriaPermitida(categoria, numeroOleada) {
    if (categoria === CategoriaEnemigo.ELITE) return numeroOleada >= GestorOleadas.OLEADA_INICIO_ELITES;
    if (categoria === CategoriaEnemigo.FUERTE) return numeroOleada >= GestorOleadas.OLEADA_INICIO_FUERTES;
    if (categoria === CategoriaEnemigo.NORMAL) return numeroOleada >= GestorOleadas.OLEADA_INICIO_NORMALES;
    return true;
  }

  /**
   * Puntos por eliminar a un enemigo: se calculan con su vida ORIGINAL de
   * plantilla (sin el escalado de la oleada), para que la economía crezca
   * de forma lineal mientras la dificultad crece de forma exponencial.
   * @param {Enemigo} enemigo
   * @param {number} numeroOleada
   */
  calcularPuntosPorEliminacion(enemigo, numeroOleada) {
    const vidaOriginal = Math.round(enemigo.getVidaBase() / this.calcularMultiplicadorStats(numeroOleada));
    return GestorOleadas.PUNTOS_BASE_ELIMINACION + Math.trunc(vidaOriginal / GestorOleadas.DIVISOR_VIDA_PUNTOS);
  }

  /**
   * Genera la Cola FIFO de enemigos para la oleada indicada, ya escalados.
   * @param {number} numeroOleada
   * @returns {Cola<Enemigo>}
   */
  generarOleada(numeroOleada) {
    /** @type {Cola<Enemigo>} */
    const cola = new Cola();
    const cantidad = this.calcularCantidadEnemigos(numeroOleada);
    const multiplicador = this.calcularMultiplicadorStats(numeroOleada);
    for (let i = 0; i < cantidad; i++) {
      let plantilla = this.#mazo.obtenerEnemigoAleatorio();
      // Si la categoría aún no está habilitada, se sigue sacando del mazo circular
      while (!this.categoriaPermitida(plantilla.getCategoria(), numeroOleada)) {
        plantilla = this.#mazo.obtenerEnemigoAleatorio();
      }
      cola.encolar(plantilla.copiaEscalada(multiplicador));
    }
    return cola;
  }
}
