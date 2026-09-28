package com.ambato.td.modelo;

/** Tipos de munición que puede disparar una defensa, con su nombre temático y costo por unidad. */
public enum TipoMunicion {
    NORMAL("Choclo con queso", 0),       // daño estándar, gratis
    HELADO("Helado de mora", 5),          // daño normal + ralentiza al enemigo
    PERFORANTE("Espina de cabuya", 6),    // ignora la armadura de FUERTE/ELITE
    EXPLOSIVA("Pólvora de vísperas", 8);  // daño en área a los que van detrás en la Cola

    private final String nombre;
    private final int costo;

    TipoMunicion(String nombre, int costo) {
        this.nombre = nombre;
        this.costo = costo;
    }

    public String getNombre() {
        return nombre;
    }

    public int getCosto() {
        return costo;
    }
}
