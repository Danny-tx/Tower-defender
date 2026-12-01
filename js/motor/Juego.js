import { Cola } from '../estructuras/Cola.js';
import { ColaPrioridad } from '../estructuras/ColaPrioridad.js';
import { Pila } from '../estructuras/Pila.js';
import { Defensa } from './Defensa.js';
import { azarEntero } from './Azar.js';
import { GestorOleadas } from './GestorOleadas.js';
import { Jugador } from './Jugador.js';
import { Mapa } from './Mapa.js';
import { MazoEnemigos } from './MazoEnemigos.js';
import { Tecnologias } from './Tecnologias.js';

/** @typedef {import('./TipoDefensa.js').TipoDefensa} TipoDefensa */
/** @typedef {import('./Enemigo.js').Enemigo} Enemigo */
/** @typedef {import('./Enemigo.js').Amenaza} Amenaza */
/** @typedef {import('./Mapa.js').Ruta} Ruta */
/** @typedef {{ ruta: Ruta, enemigos: Cola<Enemigo> }} Carril una ruta con su Cola FIFO */
/** @typedef {'PREPARACION' | 'COMBATE'} Fase */
/** @typedef {{ origen: Lugar, destino: Lugar, casilla: number, costo: number }} Barricada una calle cerrada */
/** @typedef {import('./Mapa.js').Lugar} Lugar */
/** @typedef {import('./Municion.js').Municion} Municion */
/** @typedef {import('./NivelMejora.js').RamaMejora} RamaMejora */

/** @typedef {{ ok: boolean, mensaje: string }} Resultado */
/** @typedef {{ defensa: Defensa, objetivo: Enemigo, municion: Municion, murio: boolean }} EventoDisparo */
/** @typedef {{ enemigo: Enemigo, puntos: number }} EventoBaja */
/** @typedef {{ enemigo: Enemigo, danio: number }} EventoLlegada */

// Mejorar cuesta un porcentaje del costo base de la defensa: mejorar una
// defensa cara (Carro de Helados) cuesta más que mejorar una barata (Panadero).
export const PORCENTAJE_MEJORA_NIVEL_2 = 0.35;
export const PORCENTAJE_ELEGIR_RAMA = 0.55;
export const PORCENTAJE_MEJORA_NIVEL_4 = 0.75;
export const PORCENTAJE_REEMBOLSO_DEGRADAR = 0.5;
// Cada defensa nueva cuesta un 10% más por cada defensa que ya está en la pila:
// premia mejorar pocas defensas en lugar de llenar el camino.
export const INCREMENTO_COSTO_POR_DEFENSA = 0.1;
// Barricadas: cierran una calle durante una oleada
export const COSTO_BARRICADA = 25;
export const MAX_BARRICADAS = 2;
// Efectos del árbol de tecnologías
export const FLORES_EXTRA_ABONO = 1;
export const FACTOR_COSTO_VIDA_RIEGO = 0.5;
export const FACTOR_DANIO_RECETA = 1.1;
export const FACTOR_COSTO_MUNICION_FERIA = 0.75;
export const COSTO_BARRICADA_MADERA = 15;
export const MAX_BARRICADAS_CUADRILLA = 3;

/**
 * @param {TipoDefensa} tipo
 * @param {number} defensasEnPila
 * @returns {number}
 */
function costoConDefensasEnPila(tipo, defensasEnPila) {
  return Math.round(tipo.getCosto() * (1 + INCREMENTO_COSTO_POR_DEFENSA * defensasEnPila));
}

/**
 * Costo de llegar a un nivel (2, 3 o 4) del árbol de mejoras.
 * @param {TipoDefensa} tipo
 * @param {number} nivel
 * @returns {number}
 */
function costoDeNivel(tipo, nivel) {
  const porcentaje = nivel === 2 ? PORCENTAJE_MEJORA_NIVEL_2 : nivel === 3 ? PORCENTAJE_ELEGIR_RAMA : PORCENTAJE_MEJORA_NIVEL_4;
  return Math.round(tipo.getCosto() * porcentaje);
}

/**
 * Motor del juego, sin dependencias del DOM. Cada llamada a avanzarTurno()
 * equivale a la opción "Avanzar turno" del game loop de la Fase 1.
 */
export class Juego {
  /** @type {Pila<Defensa>} */
  defensas = new Pila();
  mapa = new Mapa();
  tecnologias = new Tecnologias();
  #gestorOleadas;
  /** @type {Cola<Carril>} */
  #carriles = new Cola();
  /** @type {Cola<Enemigo>} oleada generada que todavía no sale de Ficoa */
  #pendiente;
  /** @type {Cola<Barricada>} */
  #barricadas = new Cola();
  /** @type {Fase} */
  #fase = 'PREPARACION';
  #turno = 0;

  // Lo ocurrido en el último turno (bitácora y animación)
  /** @type {Cola<string>} */
  #registro = new Cola();
  /** @type {Cola<EventoDisparo>} */
  #disparos = new Cola();
  /** @type {Cola<EventoBaja>} */
  #bajas = new Cola();
  /** @type {Cola<EventoLlegada>} */
  #llegadas = new Cola();
  #oleadaSuperada = false; // true si en el último turno se superó una oleada

  /** @param {boolean} hardcore */
  constructor(hardcore) {
    this.jugador = new Jugador(hardcore);
    this.#gestorOleadas = new GestorOleadas(new MazoEnemigos(), hardcore);
    for (const ruta of this.mapa.getRutas()) this.#carriles.encolar({ ruta, enemigos: new Cola() });
    this.#pendiente = this.#gestorOleadas.generarOleada(this.jugador.getOleadaActual());
  }

  // ------------------------------------------------------------------
  // ACCIONES DEL JUGADOR
  // ------------------------------------------------------------------

  /**
   * @param {TipoDefensa} tipo
   * @param {number} casilla
   * @returns {Resultado}
   */
  colocarDefensa(tipo, casilla) {
    if (this.mapa.getCasilla(casilla) === null) return fallo('Esa casilla no es parte del camino.');
    const costo = this.costoColocar(tipo);
    if (!this.jugador.gastarPuntos(costo)) {
      return fallo(`No tienes suficientes puntos (necesitas ${costo}).`);
    }
    const nueva = new Defensa(tipo, casilla);
    this.defensas.apilar(nueva);
    return exito(`${nueva.getNombre()} colocado(a) ${this.mapa.describirUbicacion(casilla)}.`);
  }

  /**
   * Costo de colocar una defensa de ese tipo ahora: el costo base sube un 10%
   * por cada defensa que ya está en la pila.
   * @param {TipoDefensa} tipo
   * @returns {number}
   */
  costoColocar(tipo) {
    return costoConDefensasEnPila(tipo, this.defensas.getTamanio());
  }

  /**
   * Costo del siguiente paso de mejora de esa defensa, según su nivel actual.
   * @param {Defensa} d
   * @returns {number}
   */
  costoMejora(d) {
    return costoDeNivel(d.getTipo(), d.getNivelActual().getNumeroNivel() + 1);
  }

  /**
   * Flores que devuelve degradar: la mitad de lo que cuesta el nivel actual.
   * @param {Defensa} d
   * @returns {number}
   */
  reembolsoDegradar(d) {
    if (!d.puedeDegradar()) return 0;
    return Math.round(costoDeNivel(d.getTipo(), d.getNivelActual().getNumeroNivel()) * PORCENTAJE_REEMBOLSO_DEGRADAR);
  }

  /**
   * Reembolso por quitar el tope: como solo se quita el tope, cuando se colocó
   * había (tamaño - 1) defensas en la pila, así que es exactamente lo que se pagó.
   * @returns {number}
   */
  reembolsoTope() {
    if (this.defensas.estaVacia()) return 0;
    return costoConDefensasEnPila(this.defensas.verTope().getTipo(), this.defensas.getTamanio() - 1);
  }

  /**
   * Solo se puede mover el tope de la Pila.
   * @param {number} casilla
   * @returns {Resultado}
   */
  moverTope(casilla) {
    if (this.defensas.estaVacia()) return fallo('No hay defensas colocadas.');
    if (this.mapa.getCasilla(casilla) === null) return fallo('Esa casilla no es parte del camino.');
    const tope = this.defensas.verTope();
    tope.setCasilla(casilla);
    return exito(`${tope.getNombre()} se movió: ahora está ${this.mapa.describirUbicacion(casilla)}.`);
  }

  /**
   * Solo se puede quitar el tope de la Pila.
   * @returns {Resultado}
   */
  quitarTope() {
    if (this.defensas.estaVacia()) return fallo('No hay defensas colocadas.');
    const reembolso = this.reembolsoTope();
    const removida = this.defensas.desapilar();
    this.jugador.reembolsarPuntos(reembolso);
    return exito(`${removida.getNombre()} fue removido(a) del mapa. Reembolso: +${reembolso} puntos.`);
  }

  /**
   * @param {Defensa} d
   * @param {RamaMejora} rama
   * @returns {Resultado}
   */
  elegirRama(d, rama) {
    if (!d.puedeElegirRama()) return fallo('Esta defensa no está lista para elegir rama.');
    const costo = this.costoMejora(d);
    if (!this.jugador.gastarPuntos(costo)) {
      return fallo(`No tienes suficientes puntos (necesitas ${costo}).`);
    }
    try {
      d.elegirRama(rama);
      return exito(`¡${d.getNombre()} eligió su rama de especialización!`);
    } catch (e) {
      this.jugador.reembolsarPuntos(costo); // reembolso si algo salió mal
      return fallo('Error: ' + /** @type {Error} */ (e).message);
    }
  }

  /**
   * @param {Defensa} d
   * @returns {Resultado}
   */
  mejorar(d) {
    if (d.puedeElegirRama()) return fallo(`${d.getNombre()} debe elegir rama primero.`);
    const costo = this.costoMejora(d);
    if (!this.jugador.gastarPuntos(costo)) {
      return fallo(`No tienes suficientes puntos (necesitas ${costo}).`);
    }
    try {
      d.mejorar();
      return exito(`${d.getNombre()} ahora está en: ${d.getNivelActual()}`);
    } catch (e) {
      this.jugador.reembolsarPuntos(costo); // reembolso si no se pudo mejorar
      return fallo('Error: ' + /** @type {Error} */ (e).message);
    }
  }

  /**
   * Degrada un nivel (sube al padre en el árbol) y devuelve parte del costo.
   * @param {Defensa} d
   * @returns {Resultado}
   */
  desmejorar(d) {
    if (!d.puedeDegradar()) return fallo(`${d.getNombre()} ya está en su nivel mínimo.`);
    const reembolso = this.reembolsoDegradar(d);
    d.degradar();
    this.jugador.reembolsarPuntos(reembolso);
    return exito(`${d.getNombre()} volvió a: ${d.getNivelActual()}. Reembolso: +${reembolso} puntos.`);
  }

  /**
   * Compra un patrón de munición; reemplaza o extiende el actual.
   * @param {Defensa} d
   * @param {Cola<Municion>} patron
   * @param {boolean} reemplazar
   * @returns {Resultado}
   */
  comprarMunicion(d, patron, reemplazar) {
    if (patron.estaVacia()) return fallo('No se cargó ningún patrón.');
    const costoTotal = this.costoPatron(patron);
    if (!this.jugador.gastarPuntos(costoTotal)) {
      return fallo(`No tienes suficientes puntos (necesitas ${costoTotal}).`);
    }
    d.cargarMunicion(patron, reemplazar);
    return exito(`Patrón de munición actualizado para ${d.getNombre()}.`);
  }

  /** @returns {Resultado} */
  comprarVida() {
    if (this.jugador.isModoHardcore()) return fallo('No disponible en modo hardcore.');
    const costo = this.costoVida();
    if (this.jugador.comprarVida(costo)) {
      return exito(`Guaytambos curados. Salud del cultivo: ${this.jugador.getVida()}/${Jugador.VIDA_MAXIMA}`);
    }
    if (this.jugador.getVida() >= Jugador.VIDA_MAXIMA) return fallo('Los Guaytambos ya están en su salud máxima.');
    return fallo(`No tienes suficientes puntos (necesitas ${costo}).`);
  }

  // ------------------------------------------------------------------
  // TECNOLOGÍAS Y SUS EFECTOS
  // ------------------------------------------------------------------

  /**
   * @param {string} clave
   * @returns {Resultado}
   */
  desbloquearTecnologia(clave) {
    const nodo = this.tecnologias.buscar(clave);
    if (nodo === null) return fallo('Esa tecnología no existe.');
    const { nombre, costo, descripcion } = nodo.dato;
    if (this.tecnologias.estaDesbloqueada(clave)) return fallo(`${nombre} ya está desbloqueada.`);
    if (clave === 'riego' && this.jugador.isModoHardcore()) return fallo('No disponible en modo hardcore.');
    if (!this.tecnologias.puedeDesbloquear(clave)) {
      const padre = this.tecnologias.buscar(/** @type {string} */ (this.tecnologias.padreGeneral(clave)));
      return fallo(`Primero desbloquea ${padre?.dato.nombre}.`);
    }
    if (!this.jugador.gastarPuntos(costo)) return fallo(`No tienes suficientes puntos (necesitas ${costo}).`);
    this.tecnologias.desbloquear(clave);
    return exito(`Desbloqueaste ${nombre}: ${descripcion}.`);
  }

  /** @param {Defensa} d @returns {number} daño por disparo, con la receta si la hay */
  danioDe(d) {
    const danio = d.getDanioCalculado();
    return this.tecnologias.estaDesbloqueada('receta') ? Math.round(danio * FACTOR_DANIO_RECETA) : danio;
  }

  /** @param {Iterable<Municion>} patron @returns {number} */
  costoPatron(patron) {
    let total = 0;
    for (const m of patron) total += m.getCosto();
    return this.tecnologias.estaDesbloqueada('feria') ? Math.round(total * FACTOR_COSTO_MUNICION_FERIA) : total;
  }

  /** @returns {number} costo de la próxima curación */
  costoVida() {
    const costo = this.jugador.getCostoProximaCompraDeVida();
    return this.tecnologias.estaDesbloqueada('riego') ? Math.round(costo * FACTOR_COSTO_VIDA_RIEGO) : costo;
  }

  // ------------------------------------------------------------------
  // BARRICADAS
  // ------------------------------------------------------------------

  costoBarricada() {
    return this.tecnologias.estaDesbloqueada('madera') ? COSTO_BARRICADA_MADERA : COSTO_BARRICADA;
  }

  maxBarricadas() {
    return this.tecnologias.estaDesbloqueada('cuadrilla') ? MAX_BARRICADAS_CUADRILLA : MAX_BARRICADAS;
  }

  /** @returns {Cola<Barricada>} */
  getBarricadas() {
    return this.#barricadas;
  }

  /**
   * @param {number} idCasilla cualquier casilla intermedia de la calle
   * @returns {Barricada | null} la barricada que cierra la calle de esa casilla
   */
  getBarricadaEn(idCasilla) {
    const calle = this.mapa.getCasilla(idCasilla)?.calle;
    if (!calle) return null;
    for (const b of this.#barricadas) if (b.origen === calle.origen && b.destino === calle.destino) return b;
    return null;
  }

  /**
   * Cierra la calle de la casilla (Grafo.eliminarArco). Si el campo quedara sin
   * camino (Grafo.existeCamino), el arco se restaura y no se cobra.
   * @param {number} idCasilla
   * @returns {Resultado}
   */
  ponerBarricada(idCasilla) {
    if (this.#fase !== 'PREPARACION') return fallo('Las barricadas solo se ponen entre oleadas.');
    const calle = this.mapa.getCasilla(idCasilla)?.calle;
    if (!calle) return fallo('La barricada va en una casilla intermedia de una calle, no sobre un lugar.');
    if (this.getBarricadaEn(idCasilla) !== null) return fallo('Esa calle ya tiene una barricada.');
    if (this.#barricadas.getTamanio() >= this.maxBarricadas()) {
      return fallo(`Solo puedes tener ${this.maxBarricadas()} barricadas.`);
    }
    const costo = this.costoBarricada();
    if (this.jugador.getPuntos() < costo) return fallo(`No tienes suficientes puntos (necesitas ${costo}).`);
    if (!this.mapa.cerrarCalle(calle.origen, calle.destino)) {
      return fallo('No se puede: los enemigos deben tener al menos un camino al campo.');
    }
    this.jugador.gastarPuntos(costo);
    this.#barricadas.encolar({ origen: calle.origen, destino: calle.destino, casilla: idCasilla, costo });
    return exito(`Barricada puesta ${this.mapa.describirUbicacion(idCasilla)}.`);
  }

  /**
   * Quitarla durante la preparación devuelve lo que se pagó.
   * @param {number} idCasilla
   * @returns {Resultado}
   */
  quitarBarricada(idCasilla) {
    if (this.#fase !== 'PREPARACION') return fallo('Las barricadas no se pueden quitar durante el combate.');
    const barricada = this.getBarricadaEn(idCasilla);
    if (barricada === null) return fallo('Esa calle no tiene barricada.');
    this.#barricadas.extraerCoincidencias((b) => b === barricada);
    this.mapa.abrirCalle(barricada.origen, barricada.destino);
    this.jugador.reembolsarPuntos(barricada.costo);
    return exito(`Barricada retirada. Reembolso: +${barricada.costo} puntos.`);
  }

  // ------------------------------------------------------------------
  // RUTAS
  // ------------------------------------------------------------------

  /**
   * Ruta que tomaría hoy esa amenaza. No consume azar.
   * @param {Amenaza} amenaza
   * @returns {Ruta | null} null para el clima, que elige al azar
   */
  getRutaPrevista(amenaza) {
    return amenaza === 'CLIMA' ? null : this.elegirRuta(amenaza);
  }

  /**
   * Peligro de una ruta: por cada casilla, cuántas defensas la cubren.
   * @param {Ruta} ruta
   * @returns {number}
   */
  peligroDe(ruta) {
    let peligro = 0;
    for (const casilla of ruta.casillas) {
      for (const d of this.defensas) {
        if (this.mapa.cubre(d.getCasilla(), d.getRango(), casilla.id)) peligro++;
      }
    }
    return peligro;
  }

  /**
   * Plaga: la ruta abierta más corta. Animal: la abierta menos peligrosa (en
   * empate, la más corta). Clima: cualquiera al azar, ignora las barricadas.
   * En empate total gana la de menor número.
   * @param {Amenaza} amenaza
   * @returns {Ruta}
   */
  elegirRuta(amenaza) {
    if (amenaza === 'CLIMA') {
      let saltar = azarEntero(this.mapa.getRutas().getTamanio());
      for (const ruta of this.mapa.getRutas()) if (saltar-- === 0) return ruta;
    }
    /** @type {Ruta | null} */
    let mejor = null;
    let mejorPeligro = 0;
    for (const ruta of this.mapa.getRutasAbiertas()) {
      const peligro = amenaza === 'ANIMAL' ? this.peligroDe(ruta) : 0;
      if (mejor === null || peligro < mejorPeligro || (peligro === mejorPeligro && ruta.pasos < mejor.pasos)) {
        mejor = ruta;
        mejorPeligro = peligro;
      }
    }
    return /** @type {Ruta} */ (mejor); // el mapa garantiza al menos una abierta
  }

  /**
   * Casillas que cubriría una defensa de ese tipo, contadas una vez por ruta.
   * @param {TipoDefensa} tipo
   * @param {number} casilla
   * @returns {number}
   */
  puntajeCobertura(tipo, casilla) {
    let total = 0;
    for (const ruta of this.mapa.getRutas()) {
      for (const c of ruta.casillas) if (this.mapa.cubre(casilla, tipo.getRango(), c.id)) total++;
    }
    return total;
  }

  // ------------------------------------------------------------------
  // LÓGICA DE TURNO (GAME LOOP)
  // ------------------------------------------------------------------

  avanzarTurno() {
    if (!this.jugador.estaVivo()) return;
    this.#turno++;
    this.#registro = new Cola();
    this.#disparos = new Cola();
    this.#bajas = new Cola();
    this.#llegadas = new Cola();
    this.#oleadaSuperada = false;
    if (this.#fase === 'PREPARACION') this.#iniciarOleada();

    // 1) En cada ruta, avanzar de frente a fin; cada uno se limita a la posición
    //    del de adelante para no "adelantarlo" (invariante de la Cola FIFO)
    for (const { enemigos } of this.#carriles) {
      let limite = Number.MAX_SAFE_INTEGER;
      for (const e of enemigos) {
        e.avanzar(limite);
        limite = e.getPosicion();
      }
    }

    // 2) Los que llegaron al final (siempre salen por el frente de su cola)
    for (const { ruta, enemigos } of this.#carriles) {
      while (!enemigos.estaVacia() && enemigos.verFrente().getPosicion() >= ruta.pasos) {
        const llego = enemigos.desencolar();
        this.#llegadas.encolar({ enemigo: llego, danio: llego.getDanioAlLlegar() });
        this.#registro.encolar(`¡${llego.getNombre()} llegó al Campo de Guaytambos por la ruta ${ruta.numero}! Daño al cultivo: ${llego.getDanioAlLlegar()}`);
        this.jugador.recibirDanio(llego.getDanioAlLlegar());
        if (!this.jugador.estaVivo()) {
          this.#registro.encolar('¡Los Guaytambos se perdieron!');
          return;
        }
      }
    }

    // 3) Cada defensa dispara a su objetivo de mayor prioridad dentro de su cobertura
    for (const d of this.defensas) {
      for (let disparo = 0; disparo < d.getDisparosPorTurno(); disparo++) {
        const objetivo = this.#buscarObjetivoPrioritario(d);
        if (objetivo === null) break; // no hay más enemigos al alcance de esta defensa
        const bala = d.getInventario().siguienteDisparo();
        const murio = bala.aplicarEfecto(objetivo, this.danioDe(d));
        this.#disparos.encolar({ defensa: d, objetivo, municion: bala, murio });
        this.#registro.encolar(
          `${d.getNombre()} dispara [${bala.getNombre()}] a ${objetivo.getNombre()}${murio ? ' (¡ELIMINADO!)' : ''}`,
        );
        if (bala.esDeArea()) this.#aplicarDanioDeArea(d, objetivo, bala);
      }
    }

    // 4) Quitar muertos (sin desordenar las colas) y otorgar puntos
    for (const { enemigos } of this.#carriles) {
      for (const m of enemigos.extraerCoincidencias((e) => e.getVidaActual() <= 0)) {
        const abono = this.tecnologias.estaDesbloqueada('abono') ? FLORES_EXTRA_ABONO : 0;
        const puntosGanados = this.#gestorOleadas.calcularPuntosPorEliminacion(m, this.jugador.getOleadaActual()) + abono;
        this.jugador.ganarPuntos(puntosGanados);
        this.jugador.registrarEliminacion();
        this.#bajas.encolar({ enemigo: m, puntos: puntosGanados });
        this.#registro.encolar(`${m.getNombre()} eliminado. +${puntosGanados} puntos.`);
      }
    }

    // 5) Si la oleada terminó, preparar la siguiente
    if (this.getEnemigos().next().done) this.#superarOleada();
  }

  /** Cada enemigo de la oleada elige ruta y entra en su cola, en orden. */
  #iniciarOleada() {
    while (!this.#pendiente.estaVacia()) {
      const enemigo = this.#pendiente.desencolar();
      const ruta = this.elegirRuta(enemigo.getAmenaza());
      enemigo.setRuta(ruta);
      this.getColaDeRuta(ruta).encolar(enemigo);
    }
    this.#fase = 'COMBATE';
  }

  #superarOleada() {
    this.jugador.avanzarOleada();
    this.#oleadaSuperada = true;
    this.#fase = 'PREPARACION';
    // las barricadas duran una oleada
    while (!this.#barricadas.estaVacia()) {
      const { origen, destino } = this.#barricadas.desencolar();
      this.mapa.abrirCalle(origen, destino);
    }
    this.#registro.encolar(
      `¡Oleada ${this.jugador.getOleadaActual() - 1} superada! Preparando oleada ${this.jugador.getOleadaActual()}...`,
    );
    this.#pendiente = this.#gestorOleadas.generarOleada(this.jugador.getOleadaActual());
  }

  /**
   * ColaPrioridad: el enemigo vivo al alcance al que le faltan menos pasos.
   * @param {Defensa} d
   * @returns {Enemigo | null}
   */
  #buscarObjetivoPrioritario(d) {
    /** @type {ColaPrioridad<Enemigo>} */
    const cp = new ColaPrioridad((a, b) => b.getPasosRestantes() - a.getPasosRestantes());
    for (const e of this.getEnemigos()) {
      if (e.getVidaActual() <= 0) continue;
      const casilla = /** @type {Ruta} */ (e.getRuta()).casillaEn(e.getPosicion());
      if (this.mapa.cubre(d.getCasilla(), d.getRango(), casilla.id)) cp.insertar(e);
    }
    return cp.estaVacia() ? null : cp.extraerMax();
  }

  /**
   * Daño de área a los enemigos inmediatamente detrás del objetivo en su Cola.
   * @param {Defensa} d
   * @param {Enemigo} objetivo
   * @param {Municion} municion
   */
  #aplicarDanioDeArea(d, objetivo, municion) {
    const danioArea = Math.round(this.danioDe(d) * municion.getPorcentajeDanioArea());
    let encontrado = false;
    let alcanzados = 0;
    for (const vecino of this.getColaDeRuta(/** @type {Ruta} */ (objetivo.getRuta()))) {
      if (!encontrado) {
        encontrado = vecino === objetivo;
        continue;
      }
      if (alcanzados >= municion.getAlcanceArea()) break;
      if (vecino.getVidaActual() <= 0) continue;
      const murio = vecino.recibirDanio(danioArea);
      this.#registro.encolar(`   -> Onda expansiva golpea a ${vecino.getNombre()}${murio ? ' (¡ELIMINADO!)' : ''}`);
      alcanzados++;
    }
  }

  // ------------------------------------------------------------------
  // CONSULTAS PARA LA GUI
  // ------------------------------------------------------------------

  /** @returns {Fase} */
  getFase() {
    return this.#fase;
  }

  /** @returns {Cola<Enemigo>} vacía durante el combate */
  getOleadaPendiente() {
    return this.#pendiente;
  }

  /**
   * @param {Ruta} ruta
   * @returns {Cola<Enemigo>}
   */
  getColaDeRuta(ruta) {
    for (const carril of this.#carriles) if (carril.ruta === ruta) return carril.enemigos;
    throw new Error('La ruta no pertenece a este mapa.');
  }

  /** @returns {Generator<Enemigo>} enemigos en el mapa, cola por cola */
  *getEnemigos() {
    for (const { enemigos } of this.#carriles) yield* enemigos;
  }

  getRegistro() {
    return this.#registro;
  }

  getDisparos() {
    return this.#disparos;
  }

  getBajas() {
    return this.#bajas;
  }

  getLlegadas() {
    return this.#llegadas;
  }

  /** @returns {boolean} true si en el último turno se superó una oleada */
  huboOleadaNueva() {
    return this.#oleadaSuperada;
  }

  getTurno() {
    return this.#turno;
  }

  terminado() {
    return !this.jugador.estaVivo();
  }
}

/** @param {string} mensaje @returns {Resultado} */
function exito(mensaje) {
  return { ok: true, mensaje };
}

/** @param {string} mensaje @returns {Resultado} */
function fallo(mensaje) {
  return { ok: false, mensaje };
}
