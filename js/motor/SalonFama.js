import { ArbolABB } from '../estructuras/ArbolABB.js';

/**
 * Una partida en el ranking.
 * @typedef {object} Entrada
 * @property {string} nombre
 * @property {number} oleada
 * @property {number} eliminados
 * @property {number} puntaje
 * @property {number} orden de llegada (identifica la entrada y desempata)
 */

/** @typedef {{ getItem: (k: string) => string | null, setItem: (k: string, v: string) => void }} Almacen */

/** Menor puntaje a la izquierda; en empate, la más antigua cuenta como mayor. */
const comparar = (/** @type {Entrada} */ a, /** @type {Entrada} */ b) => a.puntaje - b.puntaje || b.orden - a.orden;

/**
 * Salón de la Fama de un modo de juego: un árbol binario de búsqueda por
 * puntaje con los 10 mejores. Se guarda en preorden, así al reinsertar se
 * reconstruye el árbol con la misma forma.
 */
export class SalonFama {
  static MAXIMO = 10;
  static MAX_NOMBRE = 12;

  /** @param {number} oleada @param {number} eliminados */
  static puntaje(oleada, eliminados) {
    return oleada * 100 + eliminados;
  }

  /** @type {ArbolABB<Entrada>} */
  #arbol = new ArbolABB(comparar);
  #almacen;
  #clave;
  #ultimoOrden = 0;

  /**
   * @param {Almacen | null} almacen normalmente localStorage; null si está bloqueado
   * @param {boolean} hardcore
   */
  constructor(almacen, hardcore) {
    this.hardcore = hardcore;
    this.#almacen = almacen;
    this.#clave = hardcore ? 'td-ambato-salon-hardcore' : 'td-ambato-salon-normal';
    this.#cargar();
  }

  /**
   * @param {string} nombre
   * @param {number} oleada
   * @param {number} eliminados
   * @returns {Entrada}
   */
  registrar(nombre, oleada, eliminados) {
    const entrada = crearEntrada(nombre, oleada, eliminados, ++this.#ultimoOrden);
    this.#arbol.insertar(entrada);
    this.#recortar();
    this.#guardar();
    return entrada;
  }

  /**
   * @param {number} orden
   * @returns {boolean} false si no existe
   */
  darDeBaja(orden) {
    for (const entrada of this.#arbol.inorden()) {
      if (entrada.orden !== orden) continue;
      this.#arbol.eliminar(entrada);
      this.#guardar();
      return true;
    }
    return false;
  }

  /** De mayor a menor puntaje (inorden invertido). */
  tabla() {
    return this.#arbol.inordenInverso();
  }

  getArbol() {
    return this.#arbol;
  }

  /** Si hay más de MAXIMO, se da de baja al menor. */
  #recortar() {
    while (this.#arbol.getTamanio() > SalonFama.MAXIMO) {
      this.#arbol.eliminar(/** @type {Entrada} */ (this.#arbol.obtenerMenor()));
    }
  }

  #guardar() {
    try {
      this.#almacen?.setItem(this.#clave, JSON.stringify([...this.#arbol.preorden()]));
    } catch {
      // almacenamiento bloqueado: el ranking solo dura esta sesión
    }
  }

  #cargar() {
    try {
      const datos = JSON.parse(this.#almacen?.getItem(this.#clave) ?? '[]');
      if (!Array.isArray(datos)) return;
      for (const d of datos) {
        if (!esValida(d)) continue;
        this.#arbol.insertar(crearEntrada(d.nombre, d.oleada, d.eliminados, d.orden));
        this.#ultimoOrden = Math.max(this.#ultimoOrden, d.orden);
      }
      this.#recortar();
    } catch {
      // datos dañados o almacenamiento bloqueado: ranking vacío
    }
  }
}

/**
 * Registro de una partida terminada que solo puede hacerse una vez (botón
 * Guardar, Enter o "Volver al menú").
 * @param {SalonFama} salon
 * @param {number} oleada
 * @param {number} eliminados
 * @returns {(nombre: string) => Entrada | null}
 */
export function registroUnico(salon, oleada, eliminados) {
  let hecho = false;
  return (nombre) => {
    if (hecho) return null;
    hecho = true;
    return salon.registrar(nombre, oleada, eliminados);
  };
}

/** @returns {Entrada} */
function crearEntrada(/** @type {string} */ nombre, /** @type {number} */ oleada, /** @type {number} */ eliminados, /** @type {number} */ orden) {
  const limpio = nombre.trim().slice(0, SalonFama.MAX_NOMBRE) || 'Anónimo';
  return { nombre: limpio, oleada, eliminados, puntaje: SalonFama.puntaje(oleada, eliminados), orden };
}

/** @param {any} d */
function esValida(d) {
  return typeof d?.nombre === 'string' && Number.isFinite(d.oleada) && Number.isFinite(d.eliminados) && Number.isFinite(d.orden);
}
