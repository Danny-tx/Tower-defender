import { Cola } from '../estructuras/Cola.js';
import { ColaPrioridad } from '../estructuras/ColaPrioridad.js';
import { Pila } from '../estructuras/Pila.js';
import { Defensa } from './Defensa.js';
import { TOTAL_PASOS_CAMINO } from './Enemigo.js';
import { GestorOleadas } from './GestorOleadas.js';
import { Jugador } from './Jugador.js';
import { MazoEnemigos } from './MazoEnemigos.js';

/** @typedef {import('./TipoDefensa.js').TipoDefensa} TipoDefensa */
/** @typedef {import('./Enemigo.js').Enemigo} Enemigo */
/** @typedef {import('./Municion.js').Municion} Municion */
/** @typedef {import('./NivelMejora.js').RamaMejora} RamaMejora */

/** @typedef {{ ok: boolean, mensaje: string }} Resultado */
/** @typedef {{ defensa: Defensa, objetivo: Enemigo, municion: Municion, murio: boolean }} EventoDisparo */
/** @typedef {{ enemigo: Enemigo, puntos: number }} EventoBaja */
/** @typedef {{ enemigo: Enemigo, danio: number }} EventoLlegada */

export const COSTO_MEJORAR_NIVEL = 15;
export const COSTO_ELEGIR_RAMA = 20;

// Hitos de Ambato sobre el camino de 20 pasos: uno cada 5 pasos (0, 5, 10, 15, 20)
export const PASOS_ENTRE_HITOS = 5;
export const HITOS = Object.freeze(['Ficoa', 'Catedral', 'Reloj de Ambato', 'UTA', 'Campo de Guaytambos']);

/**
 * Describe una posición del camino según los hitos de Ambato (ej. "entre Catedral y Reloj de Ambato").
 * @param {number} posicion
 * @returns {string}
 */
export function describirUbicacion(posicion) {
  const pos = Math.max(0, Math.min(posicion, TOTAL_PASOS_CAMINO));
  const tramo = Math.trunc(pos / PASOS_ENTRE_HITOS);
  if (pos % PASOS_ENTRE_HITOS === 0) return 'en ' + HITOS[tramo];
  return 'entre ' + HITOS[tramo] + ' y ' + HITOS[tramo + 1];
}

/**
 * Motor del juego, sin dependencias del DOM. Cada llamada a avanzarTurno()
 * equivale a la opción "Avanzar turno" del game loop de la Fase 1.
 */
export class Juego {
  /** @type {Pila<Defensa>} */
  defensas = new Pila();
  #gestorOleadas;
  /** @type {Cola<Enemigo>} */
  #colaActual;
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
  #bonoOleada = 0; // > 0 si en el último turno se superó una oleada

  /** @param {boolean} hardcore */
  constructor(hardcore) {
    this.jugador = new Jugador(hardcore);
    this.#gestorOleadas = new GestorOleadas(new MazoEnemigos(), hardcore);
    this.#colaActual = this.#gestorOleadas.generarOleada(this.jugador.getOleadaActual());
  }

  // ------------------------------------------------------------------
  // ACCIONES DEL JUGADOR
  // ------------------------------------------------------------------

  /**
   * @param {TipoDefensa} tipo
   * @param {number} posicion
   * @returns {Resultado}
   */
  colocarDefensa(tipo, posicion) {
    if (!this.jugador.gastarPuntos(tipo.getCosto())) {
      return fallo(`No tienes suficientes puntos (necesitas ${tipo.getCosto()}).`);
    }
    const nueva = new Defensa(tipo, posicion);
    this.defensas.apilar(nueva);
    return exito(`${nueva.getNombre()} colocado(a) en la posición ${posicion} (${describirUbicacion(posicion)}).`);
  }

  /**
   * Solo se puede mover el tope de la Pila.
   * @param {number} nuevaPos
   * @returns {Resultado}
   */
  moverTope(nuevaPos) {
    if (this.defensas.estaVacia()) return fallo('No hay defensas colocadas.');
    const tope = this.defensas.verTope();
    tope.setPosicionEnCamino(nuevaPos);
    return exito(`${tope.getNombre()} se movió a la posición ${nuevaPos} (${describirUbicacion(nuevaPos)}).`);
  }

  /**
   * Solo se puede quitar el tope de la Pila.
   * @returns {Resultado}
   */
  quitarTope() {
    if (this.defensas.estaVacia()) return fallo('No hay defensas colocadas.');
    const removida = this.defensas.desapilar();
    return exito(`${removida.getNombre()} fue removido(a) del mapa.`);
  }

  /**
   * @param {Defensa} d
   * @param {RamaMejora} rama
   * @returns {Resultado}
   */
  elegirRama(d, rama) {
    if (!d.puedeElegirRama()) return fallo('Esta defensa no está lista para elegir rama.');
    if (!this.jugador.gastarPuntos(COSTO_ELEGIR_RAMA)) {
      return fallo(`No tienes suficientes puntos (necesitas ${COSTO_ELEGIR_RAMA}).`);
    }
    try {
      d.elegirRama(rama);
      return exito(`¡${d.getNombre()} eligió su rama de especialización!`);
    } catch (e) {
      this.jugador.ganarPuntos(COSTO_ELEGIR_RAMA); // reembolso si algo salió mal
      return fallo('Error: ' + /** @type {Error} */ (e).message);
    }
  }

  /**
   * @param {Defensa} d
   * @returns {Resultado}
   */
  mejorar(d) {
    if (d.puedeElegirRama()) return fallo(`${d.getNombre()} debe elegir rama primero.`);
    if (!this.jugador.gastarPuntos(COSTO_MEJORAR_NIVEL)) {
      return fallo(`No tienes suficientes puntos (necesitas ${COSTO_MEJORAR_NIVEL}).`);
    }
    try {
      d.mejorar();
      return exito(`${d.getNombre()} ahora está en: ${d.getNivelActual()}`);
    } catch (e) {
      this.jugador.ganarPuntos(COSTO_MEJORAR_NIVEL); // reembolso si no se pudo mejorar
      return fallo('Error: ' + /** @type {Error} */ (e).message);
    }
  }

  /**
   * Retrocede un nivel (ListaDoble.anterior). No devuelve puntos.
   * @param {Defensa} d
   * @returns {Resultado}
   */
  desmejorar(d) {
    try {
      d.retroceder();
      return exito(`${d.getNombre()} volvió a: ${d.getNivelActual()}`);
    } catch (e) {
      return fallo(/** @type {Error} */ (e).message);
    }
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
    let costoTotal = 0;
    for (const m of patron) costoTotal += m.getCosto();
    if (!this.jugador.gastarPuntos(costoTotal)) {
      return fallo(`No tienes suficientes puntos (necesitas ${costoTotal}).`);
    }
    d.cargarMunicion(patron, reemplazar);
    return exito(`Patrón de munición actualizado para ${d.getNombre()}.`);
  }

  /** @returns {Resultado} */
  comprarVida() {
    if (this.jugador.isModoHardcore()) return fallo('No disponible en modo hardcore.');
    const costo = this.jugador.getCostoProximaCompraDeVida();
    if (this.jugador.comprarVida()) {
      return exito(`Guaytambos curados. Salud del cultivo: ${this.jugador.getVida()}/${Jugador.VIDA_MAXIMA}`);
    }
    if (this.jugador.getVida() >= Jugador.VIDA_MAXIMA) return fallo('Los Guaytambos ya están en su salud máxima.');
    return fallo(`No tienes suficientes puntos (necesitas ${costo}).`);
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
    this.#bonoOleada = 0;

    // 1) Avanzar de frente a fin; cada uno se limita a la posición del de adelante
    //    para no "adelantarlo" (invariante de la Cola FIFO)
    let limite = Number.MAX_SAFE_INTEGER;
    for (const e of this.#colaActual) {
      e.avanzar(limite);
      limite = e.getPosicion();
    }

    // 2) Los que llegaron al final (siempre salen por el frente)
    while (!this.#colaActual.estaVacia() && this.#colaActual.verFrente().getPosicion() >= TOTAL_PASOS_CAMINO) {
      const llego = this.#colaActual.desencolar();
      this.#llegadas.encolar({ enemigo: llego, danio: llego.getDanioAlLlegar() });
      this.#registro.encolar(`¡${llego.getNombre()} llegó al Campo de Guaytambos! Daño al cultivo: ${llego.getDanioAlLlegar()}`);
      this.jugador.recibirDanio(llego.getDanioAlLlegar());
      if (!this.jugador.estaVivo()) {
        this.#registro.encolar('¡Los Guaytambos se perdieron!');
        return;
      }
    }

    // 3) Cada defensa dispara a su objetivo de mayor prioridad dentro de rango
    for (const d of this.defensas) {
      for (let disparo = 0; disparo < d.getDisparosPorTurno(); disparo++) {
        const objetivo = this.#buscarObjetivoPrioritario(d);
        if (objetivo === null) break; // no hay más enemigos en rango para esta defensa
        const bala = d.getInventario().siguienteDisparo();
        const murio = bala.aplicarEfecto(objetivo, d.getDanioCalculado());
        this.#disparos.encolar({ defensa: d, objetivo, municion: bala, murio });
        this.#registro.encolar(
          `${d.getNombre()} dispara [${bala.getNombre()}] a ${objetivo.getNombre()}${murio ? ' (¡ELIMINADO!)' : ''}`,
        );
        if (bala.esDeArea()) this.#aplicarDanioDeArea(d, objetivo, bala);
      }
    }

    // 4) Quitar muertos (sin desordenar la Cola) y otorgar puntos
    const muertos = this.#colaActual.extraerCoincidencias((e) => e.getVidaActual() <= 0);
    for (const m of muertos) {
      const puntosGanados = this.#gestorOleadas.calcularPuntosPorEliminacion(m, this.jugador.getOleadaActual());
      this.jugador.ganarPuntos(puntosGanados);
      this.jugador.registrarEliminacion();
      this.#bajas.encolar({ enemigo: m, puntos: puntosGanados });
      this.#registro.encolar(`${m.getNombre()} eliminado. +${puntosGanados} puntos.`);
    }

    // 5) Si la oleada terminó, bono y siguiente oleada
    if (this.#colaActual.estaVacia()) {
      const bono = this.#gestorOleadas.calcularBonoOleada(this.jugador.getOleadaActual());
      this.jugador.ganarPuntos(bono);
      this.jugador.avanzarOleada();
      this.#bonoOleada = bono;
      this.#registro.encolar(
        `¡Oleada ${this.jugador.getOleadaActual() - 1} superada! Bono: +${bono} puntos. Preparando oleada ${this.jugador.getOleadaActual()}...`,
      );
      this.#colaActual = this.#gestorOleadas.generarOleada(this.jugador.getOleadaActual());
    }
  }

  /**
   * ColaPrioridad: el enemigo vivo en rango con más progreso.
   * @param {Defensa} d
   * @returns {Enemigo | null}
   */
  #buscarObjetivoPrioritario(d) {
    /** @type {ColaPrioridad<Enemigo>} */
    const cp = new ColaPrioridad((a, b) => a.getPosicion() - b.getPosicion());
    for (const e of this.#colaActual) {
      if (e.getVidaActual() <= 0) continue;
      if (Math.abs(e.getPosicion() - d.getPosicionEnCamino()) <= d.getRango()) cp.insertar(e);
    }
    return cp.estaVacia() ? null : cp.extraerMax();
  }

  /**
   * Daño de área a los enemigos inmediatamente detrás del objetivo en la Cola.
   * @param {Defensa} d
   * @param {Enemigo} objetivo
   * @param {Municion} municion
   */
  #aplicarDanioDeArea(d, objetivo, municion) {
    const danioArea = Math.round(d.getDanioCalculado() * municion.getPorcentajeDanioArea());
    let encontrado = false;
    let alcanzados = 0;
    for (const vecino of this.#colaActual) {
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

  getColaEnemigos() {
    return this.#colaActual;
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

  /** @returns {number} bono ganado si en el último turno se superó una oleada (0 si no) */
  getBonoOleada() {
    return this.#bonoOleada;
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
