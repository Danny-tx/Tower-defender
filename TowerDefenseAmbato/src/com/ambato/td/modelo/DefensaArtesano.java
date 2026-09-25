package com.ambato.td.modelo;

/** El Artesano de cuero de Quisapincha: golpes fuertes y de largo alcance, pero lentos. */
public class DefensaArtesano extends Defensa {

    public DefensaArtesano(int posicionEnCamino) {
        super("Artesano de Quisapincha", 12, 6, posicionEnCamino);
    }

    @Override
    public String getDescripcionTipo() {
        return "Lento, daño alto, rango largo";
    }
}
