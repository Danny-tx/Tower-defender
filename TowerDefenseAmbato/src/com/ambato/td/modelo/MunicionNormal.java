package com.ambato.td.modelo;

/** Munición básica: "Choclo con queso". Daño estándar, sin costo, siempre disponible. */
public class MunicionNormal implements Municion {

    @Override
    public boolean aplicarEfecto(Enemigo objetivo, int danioBaseDefensa) {
        return objetivo.recibirDanio(danioBaseDefensa);
    }

    @Override
    public int getCosto() {
        return 0;
    }

    @Override
    public String getNombre() {
        return "Choclo con queso";
    }

    @Override
    public String toString() {
        return getNombre();
    }
}
