package com.ambato.td.modelo;

import com.ambato.td.estructuras.ColaCircular;

import java.util.Arrays;
import java.util.List;

/**
 * Inventario de munición de UNA defensa individual.
 * Encapsula una Cola Circular: por fuera, el resto del código solo
 * conoce cargarPatron() y siguienteDisparo(); no le importa cómo
 * está implementado el ciclo internamente (ENCAPSULAMIENTO).
 */
public class InventarioMunicion {

    private final ColaCircular<Municion> ciclo;

    public InventarioMunicion() {
        this.ciclo = new ColaCircular<>();
        // Toda defensa nace con munición normal por defecto
        this.ciclo.cargarPatron(Arrays.asList(new Municion(TipoMunicion.NORMAL)), true);
    }

    /** Compra/carga un nuevo patrón de munición (uno o varios tipos = "combo"). */
    public void cargarPatron(List<Municion> nuevoPatron, boolean reemplazar) {
        ciclo.cargarPatron(nuevoPatron, reemplazar);
    }

    /** Devuelve la siguiente munición a disparar y avanza el ciclo. */
    public Municion siguienteDisparo() {
        return ciclo.siguienteDisparo();
    }

    public String representarComoTexto() {
        return ciclo.representarComoTexto();
    }

    public int getTamanioPatron() {
        return ciclo.getTamanio();
    }
}
