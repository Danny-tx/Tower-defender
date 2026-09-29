package com.ambato.td.modelo;

/**
 * Tipos de defensa disponibles para proteger el Campo de Guaytambos.
 * Cada tipo guarda sus estadísticas fijas (al estilo de CategoriaEnemigo),
 * así una sola clase Defensa sirve para los tres sin necesidad de subclases.
 */
public enum TipoDefensa {
    // (nombre, danioBase, rango, costo, municionInicial, descripcion)
    VENDEDORA_CHOCLO("Vendedora de Choclos", 49, 4, 60, TipoMunicion.NORMAL,
            "Balanceada: daño y rango medios"),
    PANADERO_PINLLO("Panadero de Pinllo", 28, 3, 45, TipoMunicion.NORMAL,
            "Rápido: lanza migajas de pan, daño bajo, rango corto"),
    CARRO_HELADOS("Carro de Helados del Parque Montalvo", 56, 5, 80, TipoMunicion.HELADO,
            "Lanza helados que ralentizan al enemigo, rango largo");

    private final String nombre;
    private final int danioBase;
    private final int rango;
    private final int costo;
    private final TipoMunicion municionInicial;
    private final String descripcion;

    TipoDefensa(String nombre, int danioBase, int rango, int costo,
                TipoMunicion municionInicial, String descripcion) {
        this.nombre = nombre;
        this.danioBase = danioBase;
        this.rango = rango;
        this.costo = costo;
        this.municionInicial = municionInicial;
        this.descripcion = descripcion;
    }

    public String getNombre() {
        return nombre;
    }

    public int getDanioBase() {
        return danioBase;
    }

    public int getRango() {
        return rango;
    }

    public int getCosto() {
        return costo;
    }

    public TipoMunicion getMunicionInicial() {
        return municionInicial;
    }

    public String getDescripcion() {
        return descripcion;
    }
}
