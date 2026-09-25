package com.ambato.td.modelo;

/**
 * Categoría de un enemigo. Define el rango de daño base que aplica
 * al jugador cuando ese enemigo llega al punto final del camino.
 */
public enum CategoriaEnemigo {
    // (danioMinimo, danioMaximo, reduccionArmadura)
    // FUERTE y ELITE tienen algo de "armadura": reducen el daño recibido de
    // munición normal/congelante. La munición PERFORANTE ignora esta reducción.
    DEBIL(3, 5, 0.0),
    NORMAL(6, 9, 0.0),
    FUERTE(10, 15, 0.25),
    ELITE(20, 25, 0.40);

    private final int danioMinimo;
    private final int danioMaximo;
    private final double reduccionArmadura;

    CategoriaEnemigo(int danioMinimo, int danioMaximo, double reduccionArmadura) {
        this.danioMinimo = danioMinimo;
        this.danioMaximo = danioMaximo;
        this.reduccionArmadura = reduccionArmadura;
    }

    public int getDanioMinimo() {
        return danioMinimo;
    }

    public int getDanioMaximo() {
        return danioMaximo;
    }

    public double getReduccionArmadura() {
        return reduccionArmadura;
    }
}
