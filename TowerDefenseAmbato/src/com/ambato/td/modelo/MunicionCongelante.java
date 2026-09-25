package com.ambato.td.modelo;

/** Munición "Granizada de la Chimborazo": daño normal + ralentiza al enemigo 2 turnos. */
public class MunicionCongelante implements Municion {

    private static final double FACTOR_RALENTIZACION = 0.5; // 50% de velocidad
    private static final int TURNOS_RALENTIZADO = 2;

    @Override
    public boolean aplicarEfecto(Enemigo objetivo, int danioBaseDefensa) {
        boolean murio = objetivo.recibirDanio(danioBaseDefensa);
        if (!murio) {
            objetivo.ralentizar(FACTOR_RALENTIZACION, TURNOS_RALENTIZADO);
        }
        return murio;
    }

    @Override
    public int getCosto() {
        return 5;
    }

    @Override
    public String getNombre() {
        return "Granizada de la Chimborazo";
    }

    @Override
    public String toString() {
        return getNombre();
    }
}
