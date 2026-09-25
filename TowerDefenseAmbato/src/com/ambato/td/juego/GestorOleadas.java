package com.ambato.td.juego;

import com.ambato.td.estructuras.Cola;
import com.ambato.td.modelo.Enemigo;

/**
 * Genera cada oleada de enemigos aplicando las fórmulas de escalado
 * de dificultad acordadas para el proyecto.
 *
 * Normal:   enemigos(n) = 3 + 3*(n-1)      | multiplicador(n) = 1 + 0.12*(n-1)
 * Hardcore: enemigos(n) = 3 + 4*(n-1)      | multiplicador(n) = 1 + 0.15*(n-1)
 */
public class GestorOleadas {

    private final MazoEnemigos mazo;
    private final boolean modoHardcore;

    public GestorOleadas(MazoEnemigos mazo, boolean modoHardcore) {
        this.mazo = mazo;
        this.modoHardcore = modoHardcore;
    }

    public int calcularCantidadEnemigos(int numeroOleada) {
        int incremento = modoHardcore ? 4 : 3;
        return 3 + incremento * (numeroOleada - 1);
    }

    public double calcularMultiplicadorStats(int numeroOleada) {
        double incremento = modoHardcore ? 0.13 : 0.10;
        return 1 + incremento * (numeroOleada - 1);
    }

    /** Genera la Cola FIFO de enemigos para la oleada indicada, ya escalados. */
    public Cola<Enemigo> generarOleada(int numeroOleada) {
        Cola<Enemigo> cola = new Cola<>();
        int cantidad = calcularCantidadEnemigos(numeroOleada);
        double multiplicador = calcularMultiplicadorStats(numeroOleada);

        for (int i = 0; i < cantidad; i++) {
            Enemigo plantilla = mazo.obtenerEnemigoAleatorio();
            Enemigo instancia = plantilla.copiaEscalada(multiplicador);
            cola.encolar(instancia);
        }
        return cola;
    }
}
