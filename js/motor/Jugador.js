/** Jugador: vida (modo normal), puntos y estadísticas de la partida. */
export class Jugador {
  static VIDA_INICIAL = 100;
  static VIDA_MAXIMA = 150;
  // sin puntos iniciales no se podría comprar la primera defensa
  static PUNTOS_INICIALES = 280; // con tres rutas hacen falta varias defensas desde el inicio
  // En Hardcore un solo enemigo que llegue termina la partida: se arranca con
  // más puntos para poder armar una defensa decente desde la oleada 1.
  static PUNTOS_INICIALES_HARDCORE = 350;
  static VIDA_POR_COMPRA = 15;
  static COSTO_BASE_VIDA = 15;
  static INCREMENTO_COSTO_VIDA = 10;

  #modoHardcore;
  #vida = Jugador.VIDA_INICIAL;
  #puntos = Jugador.PUNTOS_INICIALES;
  #puntosTotalesAcumulados = Jugador.PUNTOS_INICIALES; // histórico, no baja al gastar
  #enemigosEliminados = 0;
  #oleadaActual = 1;
  #comprasDeVidaRealizadas = 0;

  /** @param {boolean} modoHardcore */
  constructor(modoHardcore) {
    this.#modoHardcore = modoHardcore;
    const iniciales = modoHardcore ? Jugador.PUNTOS_INICIALES_HARDCORE : Jugador.PUNTOS_INICIALES;
    this.#puntos = iniciales;
    this.#puntosTotalesAcumulados = iniciales;
  }

  /** @param {number} cantidad */
  ganarPuntos(cantidad) {
    this.#puntos += cantidad;
    this.#puntosTotalesAcumulados += cantidad;
  }

  /**
   * Devuelve puntos gastados (desapilar una defensa o una mejora fallida).
   * No cuenta para el total acumulado: no son puntos ganados.
   * @param {number} cantidad
   */
  reembolsarPuntos(cantidad) {
    this.#puntos += cantidad;
  }

  /**
   * @param {number} cantidad
   * @returns {boolean} false si no alcanza
   */
  gastarPuntos(cantidad) {
    if (this.#puntos < cantidad) return false;
    this.#puntos -= cantidad;
    return true;
  }

  /**
   * Daño de un enemigo que llegó al final. En hardcore, cualquier daño es game over.
   * @param {number} cantidad
   */
  recibirDanio(cantidad) {
    if (this.#modoHardcore) {
      this.#vida = 0;
      return;
    }
    this.#vida = Math.max(0, this.#vida - cantidad);
  }

  getCostoProximaCompraDeVida() {
    return Jugador.COSTO_BASE_VIDA + this.#comprasDeVidaRealizadas * Jugador.INCREMENTO_COSTO_VIDA;
  }

  /**
   * @param {number} [costo] el juego puede rebajarlo con una tecnología
   * @returns {boolean} false si es hardcore, está al tope o no alcanza
   */
  comprarVida(costo = this.getCostoProximaCompraDeVida()) {
    if (this.#modoHardcore) return false;
    if (this.#vida >= Jugador.VIDA_MAXIMA) return false;
    if (!this.gastarPuntos(costo)) return false;
    this.#vida = Math.min(Jugador.VIDA_MAXIMA, this.#vida + Jugador.VIDA_POR_COMPRA);
    this.#comprasDeVidaRealizadas++;
    return true;
  }

  registrarEliminacion() {
    this.#enemigosEliminados++;
  }

  estaVivo() {
    return this.#vida > 0;
  }

  isModoHardcore() {
    return this.#modoHardcore;
  }

  getVida() {
    return this.#vida;
  }

  getPuntos() {
    return this.#puntos;
  }

  getPuntosTotalesAcumulados() {
    return this.#puntosTotalesAcumulados;
  }

  getEnemigosEliminados() {
    return this.#enemigosEliminados;
  }

  getOleadaActual() {
    return this.#oleadaActual;
  }

  avanzarOleada() {
    this.#oleadaActual++;
  }
}
