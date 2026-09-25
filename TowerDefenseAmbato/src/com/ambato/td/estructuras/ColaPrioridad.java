package com.ambato.td.estructuras;

import java.util.Comparator;
import java.util.NoSuchElementException;

/**
 * Cola de prioridad genérica, implementada con una lista enlazada
 * ordenada por prioridad (inserción ordenada).
 *
 * Uso principal en el juego: cuando una defensa tiene varios enemigos
 * dentro de su rango de ataque, esta estructura decide a cuál dispararle
 * primero: siempre al de MAYOR prioridad, definida aquí como el enemigo
 * con más progreso recorrido en el camino (el más cercano al final).
 *
 * Como la Cola FIFO del camino ya garantiza que dos enemigos nunca
 * ocupan exactamente la misma posición, esta estructura nunca necesita
 * resolver empates.
 *
 * Complejidad: insertar es O(n) (se busca la posición correcta),
 * extraer el máximo es O(1) porque siempre queda al frente.
 * Para el tamaño de datos de este juego (pocos enemigos en rango a la vez)
 * es más que suficiente y mantiene el código simple de explicar.
 */
public class ColaPrioridad<T> {

    private NodoSimple<T> cabeza;
    private int tamanio;
    private final Comparator<T> comparador;

    /**
     * @param comparador define el orden de prioridad: dado a y b,
     *                    debe retornar positivo si "a" tiene MAYOR prioridad que "b".
     */
    public ColaPrioridad(Comparator<T> comparador) {
        this.comparador = comparador;
        this.cabeza = null;
        this.tamanio = 0;
    }

    /** Inserta un elemento respetando el orden de prioridad. O(n). */
    public void insertar(T dato) {
        NodoSimple<T> nuevo = new NodoSimple<>(dato);
        if (cabeza == null || comparador.compare(dato, cabeza.getDato()) > 0) {
            nuevo.setSiguiente(cabeza);
            cabeza = nuevo;
        } else {
            NodoSimple<T> actual = cabeza;
            while (actual.getSiguiente() != null
                    && comparador.compare(dato, actual.getSiguiente().getDato()) <= 0) {
                actual = actual.getSiguiente();
            }
            nuevo.setSiguiente(actual.getSiguiente());
            actual.setSiguiente(nuevo);
        }
        tamanio++;
    }

    /** Extrae el elemento de mayor prioridad. O(1). */
    public T extraerMax() {
        if (estaVacia()) {
            throw new NoSuchElementException("La cola de prioridad está vacía.");
        }
        T dato = cabeza.getDato();
        cabeza = cabeza.getSiguiente();
        tamanio--;
        return dato;
    }

    public boolean estaVacia() {
        return tamanio == 0;
    }

    public int getTamanio() {
        return tamanio;
    }
}
