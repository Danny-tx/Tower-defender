package com.ambato.td.modelo;

import com.ambato.td.estructuras.ListaDoble;
import com.ambato.td.estructuras.NodoDoble;

import java.util.Arrays;

/**
 * Defensa colocada en el camino hacia el Campo de Guaytambos.
 * Una sola clase para todos los tipos: nombre, daño, rango y descripción
 * se toman del enum TipoDefensa.
 *
 * La progresión de mejoras es una lista doblemente enlazada de NivelMejora:
 *
 *   [Nv1] <-> [Nv2] ──┬──> [Nv3 RÁPIDA] <-> [Nv4 RÁPIDA]
 *                     └──> [Nv3 DOBLE]  <-> [Nv4 DOBLE]
 *
 * La lista "progresion" contiene los niveles comunes (1 y 2). Cada rama se
 * construye como su propia ListaDoble y su primer nodo apunta con "anterior"
 * de vuelta al nivel 2. Así "actual" navega hacia adelante y hacia atrás solo
 * con los punteros siguiente/anterior de los nodos, y la rama activa se sabe
 * por el dato del propio nodo (NivelMejora.getRama()).
 */
public class Defensa {

    private final TipoDefensa tipo;
    private int posicionEnCamino;

    private final InventarioMunicion inventario;

    private final ListaDoble<NivelMejora> progresion; // niveles comunes 1 y 2
    private final NodoDoble<NivelMejora> inicioRamaRapida;
    private final NodoDoble<NivelMejora> inicioRamaDoble;
    private NodoDoble<NivelMejora> actual;

    public Defensa(TipoDefensa tipo, int posicionEnCamino) {
        this.tipo = tipo;
        this.posicionEnCamino = posicionEnCamino;
        this.inventario = new InventarioMunicion();
        if (tipo.getMunicionInicial() != TipoMunicion.NORMAL) {
            inventario.cargarPatron(Arrays.asList(new Municion(tipo.getMunicionInicial())), true);
        }

        // ----- Construcción de la progresión de mejoras (ListaDoble) -----
        this.progresion = new ListaDoble<>();
        NodoDoble<NivelMejora> n1 = progresion.agregarFinal(
                new NivelMejora(1, RamaMejora.BASE, 1.0, 1, "Nivel inicial"));
        NodoDoble<NivelMejora> n2 = progresion.agregarFinal(
                new NivelMejora(2, RamaMejora.BASE, 1.3, 1, "Mejora base (+30% daño) - elige rama"));

        this.inicioRamaRapida = crearRama(n2,
                new NivelMejora(3, RamaMejora.RAPIDA, 1.1, 2, "Rama rápida: 2 disparos/turno"),
                new NivelMejora(4, RamaMejora.RAPIDA, 1.2, 3, "Rama rápida: 3 disparos/turno"));
        this.inicioRamaDoble = crearRama(n2,
                new NivelMejora(3, RamaMejora.DOBLE, 1.8, 1, "Rama doble: proyectil doble"),
                new NivelMejora(4, RamaMejora.DOBLE, 2.4, 1, "Rama doble: proyectil doble reforzado"));

        this.actual = n1; // toda defensa empieza en nivel 1
    }

    /**
     * Arma una rama como ListaDoble y enlaza su primer nodo de vuelta al nodo
     * de bifurcación (nivel 2), para poder retroceder desde la rama.
     */
    private static NodoDoble<NivelMejora> crearRama(NodoDoble<NivelMejora> bifurcacion,
                                                    NivelMejora primero, NivelMejora segundo) {
        ListaDoble<NivelMejora> rama = new ListaDoble<>();
        rama.agregarFinal(primero);
        rama.agregarFinal(segundo);
        rama.getCabeza().setAnterior(bifurcacion);
        return rama.getCabeza();
    }

    /** true si "actual" es el nivel 2 base, donde se bifurcan las ramas. */
    private boolean estaEnBifurcacion() {
        return actual == progresion.getCola();
    }

    /** Avanza un nivel en la progresión de mejoras. */
    public void mejorar() {
        if (estaEnBifurcacion()) {
            throw new IllegalStateException("Debes elegir una rama de mejora primero (elegirRama).");
        }
        if (actual.getSiguiente() == null) {
            throw new IllegalStateException(getNombre() + " ya alcanzó el nivel máximo de su rama.");
        }
        actual = actual.getSiguiente();
    }

    /** Elige la rama de especialización (solo disponible al llegar al nivel 2). */
    public void elegirRama(RamaMejora rama) {
        if (!estaEnBifurcacion()) {
            throw new IllegalStateException("Solo puedes elegir rama al llegar al nivel 2.");
        }
        if (rama == RamaMejora.RAPIDA) {
            actual = inicioRamaRapida;
        } else if (rama == RamaMejora.DOBLE) {
            actual = inicioRamaDoble;
        } else {
            throw new IllegalArgumentException("Rama inválida.");
        }
    }

    /**
     * Retrocede un nivel (desmejora), aprovechando el puntero "anterior" de la lista doble.
     * Si se retrocede desde el primer nivel de una rama, se vuelve al nivel 2 base
     * y la rama queda sin elegir (se puede escoger de nuevo).
     */
    public void retroceder() {
        if (actual.getAnterior() == null) {
            throw new IllegalStateException(getNombre() + " ya está en su nivel mínimo.");
        }
        actual = actual.getAnterior();
    }

    /** true si la defensa ya está lista para elegir rama (llegó al nivel 2 sin rama elegida). */
    public boolean puedeElegirRama() {
        return estaEnBifurcacion();
    }

    /** Rama elegida actualmente (BASE si todavía no se ha elegido ninguna). */
    public RamaMejora getRamaActiva() {
        return actual.getDato().getRama();
    }

    public NivelMejora getNivelActual() {
        return actual.getDato();
    }

    public int getDanioCalculado() {
        return (int) Math.round(tipo.getDanioBase() * actual.getDato().getMultiplicadorDanio());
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

    public TipoDefensa getTipo() {
        return tipo;
    }

    public String getNombre() {
        return tipo.getNombre();
    }

    public int getRango() {
        return tipo.getRango();
    }

    public int getPosicionEnCamino() {
        return posicionEnCamino;
    }

    public void setPosicionEnCamino(int posicionEnCamino) {
        this.posicionEnCamino = posicionEnCamino;
    }

    /** Breve descripción del estilo de combate, tomada del TipoDefensa. */
    public String getDescripcionTipo() {
        return tipo.getDescripcion();
    }

    @Override
    public String toString() {
        return getNombre() + " [" + getDescripcionTipo() + "] Nv." + actual.getDato().getNumeroNivel()
                + " Danio:" + getDanioCalculado() + " Pos:" + posicionEnCamino + " Rango:" + getRango();
    }
}
