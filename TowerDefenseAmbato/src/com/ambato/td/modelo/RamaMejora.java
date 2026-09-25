package com.ambato.td.modelo;

/** Rama de especialización que el jugador elige al mejorar una defensa. */
public enum RamaMejora {
    BASE,   // aún no se ha elegido rama
    RAPIDA, // dispara más rápido (más disparos por turno, menos daño por disparo)
    DOBLE   // dispara doble (dos proyectiles por turno)
}
