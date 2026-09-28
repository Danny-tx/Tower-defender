package com.ambato.td.modelo;

/**
 * Una unidad de munición. Su comportamiento depende de su TipoMunicion
 * y se resuelve con un switch en aplicarEfecto(), en lugar de tener una
 * subclase por cada tipo. Es lo que circula dentro de la ColaCircular
 * del InventarioMunicion de cada defensa.
 */
public class Municion {

    // HELADO: el enemigo avanza a la mitad de velocidad durante 2 turnos
    private static final double FACTOR_RALENTIZACION = 0.5;
    private static final int TURNOS_RALENTIZADO = 2;

    // EXPLOSIVA: 50% del daño base a los 2 enemigos inmediatamente detrás en la cola
    private static final double PORCENTAJE_DANIO_AREA = 0.5;
    private static final int ALCANCE_AREA = 2;

    private final TipoMunicion tipo;

    public Municion(TipoMunicion tipo) {
        this.tipo = tipo;
    }

    /**
     * Aplica el efecto de esta munición sobre el enemigo objetivo.
     * (El daño en área de la EXPLOSIVA sobre los vecinos lo aplica Juego,
     * porque necesita conocer el orden de la Cola del camino.)
     * @return true si el enemigo murió con este disparo.
     */
    public boolean aplicarEfecto(Enemigo objetivo, int danioBaseDefensa) {
        switch (tipo) {
            case HELADO: {
                boolean murio = objetivo.recibirDanio(danioBaseDefensa);
                if (!murio) {
                    objetivo.ralentizar(FACTOR_RALENTIZACION, TURNOS_RALENTIZADO);
                }
                return murio;
            }
            case PERFORANTE:
                return objetivo.recibirDanioPerforante(danioBaseDefensa);
            case NORMAL:
            case EXPLOSIVA:
            default:
                return objetivo.recibirDanio(danioBaseDefensa);
        }
    }

    public TipoMunicion getTipo() {
        return tipo;
    }

    /** Costo en puntos de comprar UNA unidad de esta munición. */
    public int getCosto() {
        return tipo.getCosto();
    }

    /** Nombre temático mostrado al jugador. */
    public String getNombre() {
        return tipo.getNombre();
    }

    /** Indica si esta munición hace daño en área (a los enemigos detrás del objetivo en la Cola). */
    public boolean esDeArea() {
        return tipo == TipoMunicion.EXPLOSIVA;
    }

    /** Porcentaje del daño base que reciben los enemigos afectados por el área (si aplica). */
    public double getPorcentajeDanioArea() {
        return esDeArea() ? PORCENTAJE_DANIO_AREA : 0.0;
    }

    /** Cuántos enemigos detrás del objetivo principal alcanza el área (si aplica). */
    public int getAlcanceArea() {
        return esDeArea() ? ALCANCE_AREA : 0;
    }

    @Override
    public String toString() {
        return getNombre();
    }
}
