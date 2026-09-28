package com.ambato.td.juego;

import com.ambato.td.estructuras.Cola;
import com.ambato.td.modelo.CategoriaEnemigo;
import com.ambato.td.modelo.Enemigo;

/**
 * Genera cada oleada de enemigos aplicando las fórmulas de escalado de
 * dificultad. La vida y el daño de los enemigos crecen de forma EXPONENCIAL,
 * mientras que los puntos que dan al morir son fijos por tipo de enemigo:
 * al principio el jugador se fortalece rápido, pero tarde o temprano la
 * curva exponencial lo alcanza. Así cada oleada extra de récord cuesta más.
 *
 * Normal:   enemigos(n) = 3 + 3*(n-1)   | multiplicador(n) = 1.13^(n-1)
 * Hardcore: enemigos(n) = 3 + 2*(n-1)   | multiplicador(n) = 1.20^(n-1)
 *
 * Introducción gradual: la oleada 1 solo trae enemigos DEBIL, los NORMAL
 * aparecen desde la oleada 2, los FUERTE desde la 3 y los ELITE (jefes,
 * Helada y Sequía) desde la oleada 5.
 */
public class GestorOleadas {

    private static final double CRECIMIENTO_NORMAL = 1.13;   // +13% por oleada
    private static final double CRECIMIENTO_HARDCORE = 1.20; // +20% por oleada
    private static final int OLEADA_INICIO_NORMALES = 2;
    private static final int OLEADA_INICIO_FUERTES = 3;
    private static final int OLEADA_INICIO_ELITES = 5;
    private static final int BONO_BASE_OLEADA = 15;
    private static final int BONO_POR_NUMERO_OLEADA = 3;

    private final MazoEnemigos mazo;
    private final boolean modoHardcore;

    public GestorOleadas(MazoEnemigos mazo, boolean modoHardcore) {
        this.mazo = mazo;
        this.modoHardcore = modoHardcore;
    }

    public int calcularCantidadEnemigos(int numeroOleada) {
        // Hardcore trae menos enemigos por oleada, pero crecen más rápido y
        // uno solo que llegue al campo termina la partida.
        int incremento = modoHardcore ? 2 : 3;
        return 3 + incremento * (numeroOleada - 1);
    }

    public double calcularMultiplicadorStats(int numeroOleada) {
        double crecimiento = modoHardcore ? CRECIMIENTO_HARDCORE : CRECIMIENTO_NORMAL;
        return Math.pow(crecimiento, numeroOleada - 1);
    }

    /** true si esa categoría de enemigo ya puede aparecer en la oleada indicada. */
    public boolean categoriaPermitida(CategoriaEnemigo categoria, int numeroOleada) {
        if (categoria == CategoriaEnemigo.ELITE) {
            return numeroOleada >= OLEADA_INICIO_ELITES;
        }
        if (categoria == CategoriaEnemigo.FUERTE) {
            return numeroOleada >= OLEADA_INICIO_FUERTES;
        }
        if (categoria == CategoriaEnemigo.NORMAL) {
            return numeroOleada >= OLEADA_INICIO_NORMALES;
        }
        return true;
    }

    /**
     * Puntos por eliminar a un enemigo: se calculan con su vida ORIGINAL de
     * plantilla (sin el escalado de la oleada), para que la economía crezca
     * de forma lineal mientras la dificultad crece de forma exponencial.
     */
    public int calcularPuntosPorEliminacion(Enemigo enemigo, int numeroOleada) {
        int vidaOriginal = (int) Math.round(enemigo.getVidaBase() / calcularMultiplicadorStats(numeroOleada));
        return 10 + vidaOriginal / 5;
    }

    /** Bono de puntos por superar la oleada indicada. */
    public int calcularBonoOleada(int numeroOleada) {
        return BONO_BASE_OLEADA + BONO_POR_NUMERO_OLEADA * numeroOleada;
    }

    /** Genera la Cola FIFO de enemigos para la oleada indicada, ya escalados. */
    public Cola<Enemigo> generarOleada(int numeroOleada) {
        Cola<Enemigo> cola = new Cola<>();
        int cantidad = calcularCantidadEnemigos(numeroOleada);
        double multiplicador = calcularMultiplicadorStats(numeroOleada);

        for (int i = 0; i < cantidad; i++) {
            Enemigo plantilla = mazo.obtenerEnemigoAleatorio();
            // Si la categoría aún no está habilitada, se sigue sacando del mazo circular
            while (!categoriaPermitida(plantilla.getCategoria(), numeroOleada)) {
                plantilla = mazo.obtenerEnemigoAleatorio();
            }
            Enemigo instancia = plantilla.copiaEscalada(multiplicador);
            cola.encolar(instancia);
        }
        return cola;
    }
}
