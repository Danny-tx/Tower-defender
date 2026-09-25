package com.ambato.td.modelo;

/**
 * Munición "Pólvora de vísperas": golpea al objetivo principal y también,
 * con daño reducido, a los enemigos que van justo detrás de él en la
 * Cola FIFO del camino (sin desordenarla, solo se lee el efecto).
 */
public class MunicionExplosiva implements Municion {

    @Override
    public boolean aplicarEfecto(Enemigo objetivo, int danioBaseDefensa) {
        return objetivo.recibirDanio(danioBaseDefensa);
    }

    @Override
    public int getCosto() {
        return 8;
    }

    @Override
    public String getNombre() {
        return "Pólvora de vísperas";
    }

    @Override
    public boolean esDeArea() {
        return true;
    }

    @Override
    public double getPorcentajeDanioArea() {
        return 0.5; // 50% del daño base a los enemigos detrás del objetivo
    }

    @Override
    public int getAlcanceArea() {
        return 2; // afecta a los 2 enemigos inmediatamente detrás en la cola
    }

    @Override
    public String toString() {
        return getNombre();
    }
}
