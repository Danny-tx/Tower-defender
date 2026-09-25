package com.ambato.td.modelo;

/** La Vendedora de Choclos: estadísticas balanceadas, buena opción de propósito general. */
public class DefensaVendedora extends Defensa {

    public DefensaVendedora(int posicionEnCamino) {
        super("Vendedora de Choclos", 7, 4, posicionEnCamino);
    }

    @Override
    public String getDescripcionTipo() {
        return "Balanceada: daño y rango medios";
    }
}
