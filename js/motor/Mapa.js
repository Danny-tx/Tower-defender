import { ColaPrioridad } from '../estructuras/ColaPrioridad.js';
import { Cola } from '../estructuras/Cola.js';
import { Grafo } from '../estructuras/Grafo.js';
import { ListaDoble } from '../estructuras/ListaDoble.js';

/** @typedef {'ficoa' | 'catedral' | 'montalvo' | 'reloj' | 'mercado' | 'uta' | 'campo'} Lugar */
/** @typedef {{ origen: Lugar, destino: Lugar }} Calle */

/**
 * Una casilla del mapa: un lugar (vértice) o un tramo intermedio de una calle.
 * @typedef {object} Casilla
 * @property {number} id
 * @property {Lugar | null} lugar null en las casillas intermedias
 * @property {Calle | null} calle null en las casillas que son lugares
 */

/** @typedef {import('../estructuras/NodoDoble.js').NodoDoble<Casilla>} NodoCasilla */

export const NOMBRES_LUGAR = Object.freeze({
  ficoa: 'Ficoa',
  catedral: 'Catedral',
  montalvo: 'Parque Montalvo',
  reloj: 'Reloj de Ambato',
  mercado: 'Mercado Modelo',
  uta: 'UTA',
  campo: 'Campo de Guaytambos',
});

export const INICIO = 'ficoa';
export const META = 'campo';

/** Calles de un solo sentido: [origen, destino, pasos]. */
export const CALLES = Object.freeze(/** @type {[Lugar, Lugar, number][]} */ ([
  ['ficoa', 'catedral', 5],
  ['ficoa', 'montalvo', 6],
  ['catedral', 'reloj', 5],
  ['catedral', 'mercado', 6],
  ['montalvo', 'reloj', 5],
  ['reloj', 'uta', 5],
  ['uta', 'campo', 5],
  ['mercado', 'campo', 10],
]));

/**
 * Un recorrido completo de Ficoa al Campo de Guaytambos. Sus casillas están en
 * una ListaDoble: los enemigos avanzan con "siguiente" y el alcance de las
 * defensas se mide con "anterior" y "siguiente".
 */
export class Ruta {
  /**
   * @param {Cola<Lugar>} lugares
   * @param {ListaDoble<Casilla>} casillas
   */
  constructor(lugares, casillas) {
    this.numero = 0;
    this.lugares = lugares;
    this.casillas = casillas;
    this.pasos = casillas.getTamanio() - 1;
  }

  /**
   * @param {number} pos paso dentro de la ruta (se limita a 0..pasos)
   * @returns {Casilla}
   */
  casillaEn(pos) {
    let nodo = /** @type {NodoCasilla} */ (this.casillas.getCabeza());
    for (let i = 0; i < pos && nodo.siguiente !== null; i++) nodo = nodo.siguiente;
    return nodo.dato;
  }

  /**
   * @param {number} id
   * @returns {NodoCasilla | null} null si la ruta no pasa por esa casilla
   */
  nodoDe(id) {
    let nodo = this.casillas.getCabeza();
    while (nodo !== null && nodo.dato.id !== id) nodo = nodo.siguiente;
    return nodo;
  }
}

/**
 * Mapa de Ambato: un Grafo dirigido de lugares y calles. Calcula las rutas una
 * vez con el mapa completo (su numeración no cambia) y después solo comprueba
 * cuáles siguen abiertas.
 */
export class Mapa {
  /** @type {Grafo<Lugar>} */
  grafo = new Grafo();
  /** @type {Cola<Casilla>} */
  #casillas = new Cola();
  /** @type {Cola<Ruta>} */
  #rutas = new Cola();

  constructor() {
    for (const lugar of /** @type {Lugar[]} */ (Object.keys(NOMBRES_LUGAR))) {
      this.grafo.insertarVertice(lugar);
      this.#agregarCasilla(lugar, null);
    }
    for (const [origen, destino, pasos] of CALLES) {
      this.grafo.insertarArco(origen, destino, pasos);
      for (let i = 1; i < pasos; i++) this.#agregarCasilla(null, { origen, destino });
    }
    this.#calcularRutas();
  }

  // ------------------------------------------------------------ rutas

  /** @returns {Cola<Ruta>} todas, en orden de número */
  getRutas() {
    return this.#rutas;
  }

  /** @param {Ruta} ruta @returns {boolean} true si todas sus calles existen */
  estaAbierta(ruta) {
    /** @type {Lugar | null} */
    let previo = null;
    for (const lugar of ruta.lugares) {
      if (previo !== null && !this.grafo.sonAdyacentes(previo, lugar)) return false;
      previo = lugar;
    }
    return true;
  }

  /** @returns {Cola<Ruta>} */
  getRutasAbiertas() {
    /** @type {Cola<Ruta>} */
    const abiertas = new Cola();
    for (const ruta of this.#rutas) if (this.estaAbierta(ruta)) abiertas.encolar(ruta);
    return abiertas;
  }

  /**
   * Quita la calle del grafo solo si después queda algún camino al campo.
   * @param {Lugar} origen
   * @param {Lugar} destino
   * @returns {boolean} false si no existe o dejaría el campo sin acceso
   */
  cerrarCalle(origen, destino) {
    const peso = this.grafo.getPeso(origen, destino);
    if (peso === null) return false;
    const posicion = this.grafo.posicionArco(origen, destino);
    this.grafo.eliminarArco(origen, destino);
    if (this.grafo.existeCamino(INICIO, META)) return true;
    this.grafo.insertarArco(origen, destino, peso, posicion); // se repone donde estaba
    return false;
  }

  /**
   * Vuelve a poner la calle en el lugar que le toca en la lista de arcos de su
   * origen (el orden de CALLES), así la multilista queda como al inicio.
   * @param {Lugar} origen
   * @param {Lugar} destino
   */
  abrirCalle(origen, destino) {
    let posicion = 0;
    for (const [o, d, pasos] of CALLES) {
      if (o !== origen) continue;
      if (d === destino) {
        this.grafo.insertarArco(o, d, pasos, posicion);
        return;
      }
      if (this.grafo.sonAdyacentes(o, d)) posicion++; // calles anteriores que siguen abiertas
    }
  }

  // ------------------------------------------------------------ casillas

  /** @returns {Cola<Casilla>} en orden de id */
  getCasillas() {
    return this.#casillas;
  }

  /** @param {number} id @returns {Casilla | null} */
  getCasilla(id) {
    for (const c of this.#casillas) if (c.id === id) return c;
    return null;
  }

  /** @param {Lugar} lugar @returns {number} id de la casilla, o -1 */
  casillaDeLugar(lugar) {
    for (const c of this.#casillas) if (c.lugar === lugar) return c.id;
    return -1;
  }

  /**
   * @param {Lugar} origen
   * @param {Lugar} destino
   * @param {number} i casilla intermedia, de 1 a pasos - 1
   * @returns {number} id de la casilla, o -1
   */
  casillaDeCalle(origen, destino, i) {
    let n = 0;
    for (const c of this.#casillas) {
      if (c.calle?.origen === origen && c.calle.destino === destino && ++n === i) return c.id;
    }
    return -1;
  }

  /**
   * ¿Una defensa en "idDefensa" alcanza la casilla "idObjetivo"? En cada ruta
   * que pasa por la defensa se avanza hasta "rango" nodos hacia atrás y hacia
   * adelante en la ListaDoble.
   * @param {number} idDefensa
   * @param {number} rango
   * @param {number} idObjetivo
   * @returns {boolean}
   */
  cubre(idDefensa, rango, idObjetivo) {
    for (const ruta of this.#rutas) {
      const centro = ruta.nodoDe(idDefensa);
      if (centro === null) continue;
      if (centro.dato.id === idObjetivo) return true;
      let atras = centro.anterior;
      let adelante = centro.siguiente;
      for (let i = 0; i < rango; i++) {
        if (atras?.dato.id === idObjetivo || adelante?.dato.id === idObjetivo) return true;
        atras = atras?.anterior ?? null;
        adelante = adelante?.siguiente ?? null;
      }
    }
    return false;
  }

  /**
   * @param {number} idDefensa
   * @param {number} rango
   * @returns {Cola<number>} ids cubiertos, sin repetir
   */
  casillasCubiertas(idDefensa, rango) {
    /** @type {Cola<number>} */
    const cubiertas = new Cola();
    for (const c of this.#casillas) if (this.cubre(idDefensa, rango, c.id)) cubiertas.encolar(c.id);
    return cubiertas;
  }

  /**
   * @param {number} id
   * @returns {string} "en Catedral" o "entre Ficoa y Catedral"
   */
  describirUbicacion(id) {
    const c = this.getCasilla(id);
    if (c === null) return 'fuera del mapa';
    if (c.lugar !== null) return 'en ' + NOMBRES_LUGAR[c.lugar];
    const calle = /** @type {Calle} */ (c.calle);
    return `entre ${NOMBRES_LUGAR[calle.origen]} y ${NOMBRES_LUGAR[calle.destino]}`;
  }

  // ------------------------------------------------------------ construcción

  /** @param {Lugar | null} lugar @param {Calle | null} calle */
  #agregarCasilla(lugar, calle) {
    this.#casillas.encolar(Object.freeze({ id: this.#casillas.getTamanio(), lugar, calle }));
  }

  /**
   * Busca los caminos simples en el grafo y los numera: primero los de menos
   * pasos; en empate, el que pasa por más lugares.
   */
  #calcularRutas() {
    /** @type {ColaPrioridad<Ruta>} */
    const orden = new ColaPrioridad((a, b) => b.pasos - a.pasos || a.lugares.getTamanio() - b.lugares.getTamanio());
    for (const lugares of this.grafo.caminosSimples(INICIO, META)) orden.insertar(this.#crearRuta(lugares));
    while (!orden.estaVacia()) {
      const ruta = orden.extraerMax();
      ruta.numero = this.#rutas.getTamanio() + 1;
      this.#rutas.encolar(ruta);
    }
  }

  /** @param {Cola<Lugar>} lugares @returns {Ruta} */
  #crearRuta(lugares) {
    /** @type {ListaDoble<Casilla>} */
    const casillas = new ListaDoble();
    const agregar = (/** @type {number} */ id) => casillas.agregarFinal(/** @type {Casilla} */ (this.getCasilla(id)));
    /** @type {Lugar | null} */
    let previo = null;
    for (const lugar of lugares) {
      if (previo !== null) {
        const pasos = /** @type {number} */ (this.grafo.getPeso(previo, lugar));
        for (let i = 1; i < pasos; i++) agregar(this.casillaDeCalle(previo, lugar, i));
      }
      agregar(this.casillaDeLugar(lugar));
      previo = lugar;
    }
    return new Ruta(lugares, casillas);
  }
}
