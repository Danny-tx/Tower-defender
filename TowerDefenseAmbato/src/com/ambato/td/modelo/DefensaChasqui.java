package com.ambato.td.modelo;

/** El Chasqui: mensajero veloz. Ataca rápido pero con poco daño individual. Rango corto. */
public class DefensaChasqui extends Defensa {

    public DefensaChasqui(int posicionEnCamino) {
        super("Chasqui", 4, 3, posicionEnCamino);
    }

    @Override
    public String getDescripcionTipo() {
        return "Rápido, daño bajo, rango corto";
    }
}
