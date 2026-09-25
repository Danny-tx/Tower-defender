package com.ambato.td.modelo;

import com.ambato.td.estructuras.ListaDoble;
import com.ambato.td.estructuras.NodoDoble;

import java.util.Arrays;

/**
 * Clase abstracta base para todas las defensas del juego.
 *
 * Usa una ListaDoble<NivelMejora> para modelar la progresión de mejoras:
 * niveles 1 y 2 son comunes, y en el nivel 2 el jugador elige una rama
 * (RAPIDA o DOBLE) que continúa en una lista separada. Al ser doblemente
 * enlazada, siempre se puede retroceder (desmejorar) sin perder el camino
 * de vuelta hacia la lista base.
 */
public abstract class Defensa {

    private final String nombre;
    private final int danioBase;
    private final int rango;
    private int posicionEnCamino;

    private final InventarioMunicion inventario;

    private final ListaDoble<NivelMejora> listaBase;
    private final ListaDoble<NivelMejora> listaRapida;
    private final ListaDoble<NivelMejora> listaDoble;
    private NodoDoble<NivelMejora> actual;
    private ListaDoble<NivelMejora> ramaActiva; // null hasta elegir rama

    protected Defensa(String nombre, int danioBase, int rango, int posicionEnCamino) {
        this.nombre = nombre;
        this.danioBase = danioBase;
        this.rango = rango;
        this.posicionEnCamino = posicionEnCamino;
        this.inventario = new InventarioMunicion();

        // ----- Construcción de la progresión de mejoras (ListaDoble) -----
        this.listaBase = new ListaDoble<>();
        NodoDoble<NivelMejora> n1 = listaBase.agregarFinal(
                new NivelMejora(1, RamaMejora.BASE, 1.0, 1, "Nivel inicial"));
        NodoDoble<NivelMejora> n2 = listaBase.agregarFinal(
                new NivelMejora(2, RamaMejora.BASE, 1.3, 1, "Mejora base (+30% daño) - elige rama"));

        this.listaRapida = new ListaDoble<>();
        NodoDoble<NivelMejora> r1 = listaRapida.agregarFinal(
                new NivelMejora(3, RamaMejora.RAPIDA, 1.1, 2, "Rama rápida: 2 disparos/turno"));
        NodoDoble<NivelMejora> r2 = listaRapida.agregarFinal(
                new NivelMejora(4, RamaMejora.RAPIDA, 1.2, 3, "Rama rápida: 3 disparos/turno"));
        // Enlazamos el inicio de la rama de vuelta al nivel 2 base, para poder "retroceder"
        r1.setAnterior(n2);

        this.listaDoble = new ListaDoble<>();
        NodoDoble<NivelMejora> d1 = listaDoble.agregarFinal(
                new NivelMejora(3, RamaMejora.DOBLE, 1.8, 1, "Rama doble: proyectil doble"));
        NodoDoble<NivelMejora> d2 = listaDoble.agregarFinal(
                new NivelMejora(4, RamaMejora.DOBLE, 2.4, 1, "Rama doble: proyectil doble reforzado"));
        d1.setAnterior(n2);

        this.actual = n1; // toda defensa empieza en nivel 1
        this.ramaActiva = null;
    }

    /** Avanza un nivel en la progresión de mejoras. */
    public void mejorar() {
        if (actual.getSiguiente() == null) {
            throw new IllegalStateException(nombre + " ya alcanzó el nivel máximo de su rama.");
        }
        if (ramaActiva == null && actual == listaBase.getCola()) {
            throw new IllegalStateException("Debes elegir una rama de mejora primero (elegirRama).");
        }
        actual = actual.getSiguiente();
    }

    /** Elige la rama de especialización (solo disponible al llegar al nivel 2). */
    public void elegirRama(RamaMejora rama) {
        if (actual != listaBase.getCola()) {
            throw new IllegalStateException("Solo puedes elegir rama al llegar al nivel 2.");
        }
        if (ramaActiva != null) {
            throw new IllegalStateException("Esta defensa ya eligió una rama de mejora.");
        }
        if (rama == RamaMejora.RAPIDA) {
            ramaActiva = listaRapida;
            actual = listaRapida.getCabeza();
        } else if (rama == RamaMejora.DOBLE) {
            ramaActiva = listaDoble;
            actual = listaDoble.getCabeza();
        } else {
            throw new IllegalArgumentException("Rama inválida.");
        }
    }

    /** Retrocede un nivel (desmejora), aprovechando el puntero "anterior" de la lista doble. */
    public void retroceder() {
        if (actual.getAnterior() == null) {
            throw new IllegalStateException(nombre + " ya está en su nivel mínimo.");
        }
        NodoDoble<NivelMejora> anteriorNodo = actual.getAnterior();
        // Si retrocedemos justo al nodo base (nivel 2), se pierde la rama elegida
        if (anteriorNodo == listaBase.getCola()) {
            ramaActiva = null;
        }
        actual = anteriorNodo;
    }

    /** true si la defensa ya está lista para elegir rama (llegó al nivel 2 sin rama elegida). */
    public boolean puedeElegirRama() {
        return actual == listaBase.getCola() && ramaActiva == null;
    }

    public NivelMejora getNivelActual() {
        return actual.getDato();
    }

    public int getDanioCalculado() {
        return (int) Math.round(danioBase * actual.getDato().getMultiplicadorDanio());
    }

    public int getDisparosPorTurno() {
        return actual.getDato().getDisparosPorTurno();
    }

    /** Compra o cambia el patrón de munición de esta defensa (combo o individual). */
    public void cargarMunicion(java.util.List<Municion> patron, boolean reemplazar) {
        inventario.cargarPatron(patron, reemplazar);
    }

    public InventarioMunicion getInventario() {
        return inventario;
    }

    public String getNombre() {
        return nombre;
    }

    public int getRango() {
        return rango;
    }

    public int getPosicionEnCamino() {
        return posicionEnCamino;
    }

    public void setPosicionEnCamino(int posicionEnCamino) {
        this.posicionEnCamino = posicionEnCamino;
    }

    /** Cada tipo concreto de defensa describe brevemente su estilo de combate. */
    public abstract String getDescripcionTipo();

    @Override
    public String toString() {
        return nombre + " [" + getDescripcionTipo() + "] Nv." + actual.getDato().getNumeroNivel()
                + " Danio:" + getDanioCalculado() + " Pos:" + posicionEnCamino + " Rango:" + rango;
    }
}
