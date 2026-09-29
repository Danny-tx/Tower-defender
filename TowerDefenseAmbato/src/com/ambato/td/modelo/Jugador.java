package com.ambato.td.modelo;

/** Representa al jugador: su vida (modo normal), sus puntos y sus estadísticas de la partida. */
public class Jugador {

    public static final int VIDA_INICIAL = 100;
    public static final int VIDA_MAXIMA = 150;
    // Puntos de arranque: sin esto sería imposible comprar la primera
    // defensa (no hay forma de ganar puntos sin al menos una defensa activa).
    public static final int PUNTOS_INICIALES = 110;
    // En Hardcore un solo enemigo que llegue termina la partida: se arranca con
    // más puntos para poder armar una defensa decente desde la oleada 1.
    public static final int PUNTOS_INICIALES_HARDCORE = 170;
    private static final int VIDA_POR_COMPRA = 15;
    private static final int COSTO_BASE_VIDA = 15;
    private static final int INCREMENTO_COSTO_VIDA = 10;

    private final boolean modoHardcore;
    private int vida;
    private int puntos;
    private int puntosTotalesAcumulados; // histórico, no baja al gastar (para el score final)
    private int enemigosEliminados;
    private int oleadaActual;
    private int comprasDeVidaRealizadas;

    public Jugador(boolean modoHardcore) {
        this.modoHardcore = modoHardcore;
        this.vida = VIDA_INICIAL;
        int iniciales = modoHardcore ? PUNTOS_INICIALES_HARDCORE : PUNTOS_INICIALES;
        this.puntos = iniciales;
        this.puntosTotalesAcumulados = iniciales;
        this.enemigosEliminados = 0;
        this.oleadaActual = 1;
        this.comprasDeVidaRealizadas = 0;
    }

    public void ganarPuntos(int cantidad) {
        puntos += cantidad;
        puntosTotalesAcumulados += cantidad;
    }

    /**
     * Devuelve puntos gastados (desapilar una defensa o una mejora fallida).
     * No cuenta para el total acumulado: no son puntos ganados.
     */
    public void reembolsarPuntos(int cantidad) {
        puntos += cantidad;
    }

    public boolean gastarPuntos(int cantidad) {
        if (puntos < cantidad) {
            return false;
        }
        puntos -= cantidad;
        return true;
    }

    /** Aplica el daño de un enemigo que llegó al final. En hardcore, cualquier daño es game over. */
    public void recibirDanio(int cantidad) {
        if (modoHardcore) {
            vida = 0;
            return;
        }
        vida = Math.max(0, vida - cantidad);
    }

    public int getCostoProximaCompraDeVida() {
        return COSTO_BASE_VIDA + comprasDeVidaRealizadas * INCREMENTO_COSTO_VIDA;
    }

    /** Intenta comprar +15 de vida. Retorna false si no hay puntos suficientes o ya está al tope. */
    public boolean comprarVida() {
        if (modoHardcore) {
            return false; // no aplica en hardcore
        }
        if (vida >= VIDA_MAXIMA) {
            return false;
        }
        int costo = getCostoProximaCompraDeVida();
        if (!gastarPuntos(costo)) {
            return false;
        }
        vida = Math.min(VIDA_MAXIMA, vida + VIDA_POR_COMPRA);
        comprasDeVidaRealizadas++;
        return true;
    }

    public void registrarEliminacion() {
        enemigosEliminados++;
    }

    public boolean estaVivo() {
        return vida > 0;
    }

    public boolean isModoHardcore() {
        return modoHardcore;
    }

    public int getVida() {
        return vida;
    }

    public int getPuntos() {
        return puntos;
    }

    public int getPuntosTotalesAcumulados() {
        return puntosTotalesAcumulados;
    }

    public int getEnemigosEliminados() {
        return enemigosEliminados;
    }

    public int getOleadaActual() {
        return oleadaActual;
    }

    public void avanzarOleada() {
        oleadaActual++;
    }
}
