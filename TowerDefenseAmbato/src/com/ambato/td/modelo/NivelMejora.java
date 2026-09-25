package com.ambato.td.modelo;

/**
 * Representa un nivel dentro de la progresión de mejoras de una defensa.
 * Cada nodo de la ListaDoble de mejoras de una Defensa guarda uno de estos.
 */
public class NivelMejora {

    private final int numeroNivel;
    private final RamaMejora rama;
    private final double multiplicadorDanio;
    private final int disparosPorTurno;
    private final String descripcion;

    public NivelMejora(int numeroNivel, RamaMejora rama, double multiplicadorDanio,
                        int disparosPorTurno, String descripcion) {
        this.numeroNivel = numeroNivel;
        this.rama = rama;
        this.multiplicadorDanio = multiplicadorDanio;
        this.disparosPorTurno = disparosPorTurno;
        this.descripcion = descripcion;
    }

    public int getNumeroNivel() {
        return numeroNivel;
    }

    public RamaMejora getRama() {
        return rama;
    }

    public double getMultiplicadorDanio() {
        return multiplicadorDanio;
    }

    public int getDisparosPorTurno() {
        return disparosPorTurno;
    }

    @Override
    public String toString() {
        return "Nivel " + numeroNivel + " [" + rama + "] - " + descripcion;
    }
}
