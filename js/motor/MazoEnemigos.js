import { ListaCircular } from '../estructuras/ListaCircular.js';
import { CategoriaEnemigo } from './CategoriaEnemigo.js';
import { Enemigo } from './Enemigo.js';

/**
 * Contiene los 20 tipos de enemigo predefinidos del juego (plagas, animales
 * y clima que amenazan al Guaytambo), guardados en una ListaCircular. Cada
 * vez que se genera una oleada, se toman enemigos aleatoriamente de este
 * mazo (sin repetir hasta agotar el ciclo).
 */
export class MazoEnemigos {
  /** @type {ListaCircular<Enemigo>} */
  #mazo = new ListaCircular();

  constructor() {
    const { DEBIL, NORMAL, FUERTE, ELITE } = CategoriaEnemigo;
    const m = this.#mazo;

    // ----- DÉBILES (6) -----
    m.agregar(new Enemigo('Mirlo comefruta', DEBIL, 8, 3, 'ANIMAL'));
    m.agregar(new Enemigo('Hormiga arriera', DEBIL, 7, 2, 'PLAGA'));
    m.agregar(new Enemigo('Pulgón del durazno', DEBIL, 6, 2, 'PLAGA'));
    m.agregar(new Enemigo('Mosca de la fruta', DEBIL, 6, 3, 'PLAGA'));
    m.agregar(new Enemigo('Conejo silvestre', DEBIL, 10, 3, 'ANIMAL'));
    m.agregar(new Enemigo('Cuy escapado', DEBIL, 12, 2, 'ANIMAL'));

    // ----- NORMALES (7) -----
    m.agregar(new Enemigo('Torcaza hambrienta', NORMAL, 18, 3, 'ANIMAL'));
    m.agregar(new Enemigo('Polilla oriental del durazno', NORMAL, 20, 2, 'PLAGA'));
    m.agregar(new Enemigo('Oídio (ceniza del durazno)', NORMAL, 21, 1, 'PLAGA'));
    m.agregar(new Enemigo('Cloca (hoja enrollada)', NORMAL, 23, 1, 'PLAGA'));
    m.agregar(new Enemigo('Tuza', NORMAL, 22, 1, 'ANIMAL'));
    m.agregar(new Enemigo('Raposa', NORMAL, 24, 2, 'ANIMAL'));
    m.agregar(new Enemigo('Viento de agosto', NORMAL, 25, 3, 'CLIMA'));

    // ----- FUERTES (5) -----
    m.agregar(new Enemigo('Monilia (pudrición del fruto)', FUERTE, 42, 1, 'PLAGA'));
    m.agregar(new Enemigo('Chivo trepador', FUERTE, 44, 2, 'ANIMAL'));
    m.agregar(new Enemigo('Granizada', FUERTE, 45, 2, 'CLIMA'));
    m.agregar(new Enemigo('Ceniza del Tungurahua', FUERTE, 48, 1, 'CLIMA'));
    m.agregar(new Enemigo('Vaca suelta', FUERTE, 50, 1, 'ANIMAL'));

    // ----- ÉLITE / JEFES (2) -----
    m.agregar(new Enemigo('Helada', ELITE, 75, 1, 'CLIMA'));
    m.agregar(new Enemigo('Sequía', ELITE, 85, 1, 'CLIMA'));
  }

  /** @returns {Enemigo} plantilla aleatoria sin repetir hasta agotar el ciclo */
  obtenerEnemigoAleatorio() {
    return this.#mazo.siguienteAleatorioSinRepetir();
  }

  getCantidadTiposEnemigo() {
    return this.#mazo.getTamanio();
  }
}
