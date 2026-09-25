package com.ambato.td.modelo;

/**
 * Interfaz de munición. Cada tipo concreto de munición implementa su
 * propio efecto sobre el enemigo (POLIMORFISMO) sin que el resto del
 * código (InventarioMunicion, Defensa) necesite saber cuál es cuál.
 */
public interface Municion {

    /**
     * Aplica el efecto de esta munición sobre el enemigo objetivo.
     * @return true si el enemigo murió con este disparo.
     */
    boolean aplicarEfecto(Enemigo objetivo, int danioBaseDefensa);

    /** Costo en puntos de comprar UNA unidad de esta munición. */
    int getCosto();

    /** Nombre temático mostrado al jugador. */
    String getNombre();

    /**
     * Indica si esta munición hace daño en área (a los enemigos detrás del
     * objetivo, dentro de la misma Cola FIFO del camino). Por defecto false.
     */
    default boolean esDeArea() {
        return false;
    }

    /** Porcentaje del daño base que reciben los enemigos afectados por el área (si aplica). */
    default double getPorcentajeDanioArea() {
        return 0.0;
    }

    /** Cuántos enemigos detrás del objetivo principal alcanza el área (si aplica). */
    default int getAlcanceArea() {
        return 0;
    }
}
