package com.ambato.td.modelo;

/** Munición "Espina de cabuya": ignora la armadura de enemigos FUERTE/ELITE. */
public class MunicionPerforante implements Municion {

    @Override
    public boolean aplicarEfecto(Enemigo objetivo, int danioBaseDefensa) {
        return objetivo.recibirDanioPerforante(danioBaseDefensa);
    }

    @Override
    public int getCosto() {
        return 6;
    }

    @Override
    public String getNombre() {
        return "Espina de cabuya";
    }

    @Override
    public String toString() {
        return getNombre();
    }
}
