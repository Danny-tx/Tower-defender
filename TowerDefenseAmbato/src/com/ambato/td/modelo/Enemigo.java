package com.ambato.td.modelo;

import java.util.Random;

/**
 * Representa un enemigo dentro de una oleada.
 * Los enemigos "plantilla" viven en el mazo (ListaCircular); cuando se
 * genera una oleada, se crea una COPIA escalada de cada uno con
 * copiaEscalada(), para no alterar la plantilla original.
 */
public class Enemigo {

    private static final Random RNG = new Random();
    private static final int TOTAL_PASOS_CAMINO = 20;

    private final String nombre;
    private final CategoriaEnemigo categoria;
    private final int vidaBase;
    private final int velocidadBase; // pasos que avanza por turno

    private int vidaActual;
    private int posicion; // progreso en el camino: 0 = inicio, TOTAL_PASOS_CAMINO = fin
    private int danioAlLlegar; // ya calculado y escalado para esta oleada específica

    // Efecto temporal de ralentización (usado por la munición congelante)
    private int turnosRalentizado;
    private double factorRalentizacion; // ej. 0.5 = se mueve a la mitad de velocidad

    public Enemigo(String nombre, CategoriaEnemigo categoria, int vidaBase, int velocidadBase) {
        this.nombre = nombre;
        this.categoria = categoria;
        this.vidaBase = vidaBase;
        this.velocidadBase = velocidadBase;
        this.vidaActual = vidaBase;
        this.posicion = 0;
    }

    /**
     * Crea una copia de este enemigo (plantilla) escalada según la oleada actual,
     * lista para entrar a la Cola FIFO del camino.
     */
    public Enemigo copiaEscalada(double multiplicadorStats) {
        int vidaEscalada = (int) Math.round(this.vidaBase * multiplicadorStats);
        Enemigo copia = new Enemigo(this.nombre, this.categoria, vidaEscalada, this.velocidadBase);
        int danioBase = RNG.nextInt(categoria.getDanioMaximo() - categoria.getDanioMinimo() + 1)
                + categoria.getDanioMinimo();
        copia.danioAlLlegar = (int) Math.round(danioBase * multiplicadorStats);
        return copia;
    }

    /**
     * Avanza al enemigo según su velocidad (afectada si está ralentizado),
     * pero SIN PASAR de "limitePosicion" — esto es lo que impide que un
     * enemigo más veloz "adelante" al que va justo delante de él en la
     * Cola FIFO, aunque tengan velocidades distintas. Pasa Integer.MAX_VALUE
     * cuando no hay nadie delante (es el frente de la cola).
     * Retorna true si llegó al final del camino.
     */
    public boolean avanzar(int limitePosicion) {
        double velocidadEfectiva = velocidadBase;
        if (turnosRalentizado > 0) {
            velocidadEfectiva *= factorRalentizacion;
            turnosRalentizado--;
        }
        int avance = Math.max(1, (int) Math.round(velocidadEfectiva)); // nunca se detiene por completo
        posicion = Math.min(posicion + avance, limitePosicion);
        return posicion >= TOTAL_PASOS_CAMINO;
    }

    /** Aplica un efecto temporal de ralentización (munición congelante). */
    public void ralentizar(double factor, int turnos) {
        this.factorRalentizacion = factor;
        this.turnosRalentizado = turnos;
    }

    /** Aplica daño de una defensa (respetando armadura, si aplica). Retorna true si el enemigo murió. */
    public boolean recibirDanio(int cantidad) {
        int danioReal = (int) Math.round(cantidad * (1 - categoria.getReduccionArmadura()));
        vidaActual -= Math.max(1, danioReal); // siempre al menos 1 de daño
        return vidaActual <= 0;
    }

    /** Aplica daño IGNORANDO la armadura del enemigo (munición perforante). */
    public boolean recibirDanioPerforante(int cantidad) {
        vidaActual -= cantidad;
        return vidaActual <= 0;
    }

    public String getNombre() {
        return nombre;
    }

    public CategoriaEnemigo getCategoria() {
        return categoria;
    }

    public int getVidaActual() {
        return vidaActual;
    }

    public int getVidaBase() {
        return vidaBase;
    }

    public int getPosicion() {
        return posicion;
    }

    public int getDanioAlLlegar() {
        return danioAlLlegar;
    }

    public static int getTotalPasosCamino() {
        return TOTAL_PASOS_CAMINO;
    }

    @Override
    public String toString() {
        return nombre + " (HP:" + vidaActual + "/" + vidaBase + " Pos:" + posicion + "/" + TOTAL_PASOS_CAMINO + ")";
    }
}
