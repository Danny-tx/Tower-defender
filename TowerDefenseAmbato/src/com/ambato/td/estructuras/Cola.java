package com.ambato.td.estructuras;

import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.function.Predicate;

/**
 * Cola FIFO (First In, First Out) implementada con nodos enlazados.
 *
 * Uso principal en el juego: modelar el camino de los enemigos.
 * El primero que entra a la cola es el primero en avanzar/salir; ningún
 * enemigo puede "adelantarse" a otro que ya estaba antes en el camino.
 *
 * Complejidad: encolar y desencolar son O(1) gracias a mantener
 * referencias tanto a la cabeza como a la cola de la lista.
 */
public class Cola<T> implements Iterable<T> {

    private NodoSimple<T> cabeza;
    private NodoSimple<T> cola;
    private int tamanio;

    public Cola() {
        this.cabeza = null;
        this.cola = null;
        this.tamanio = 0;
    }

    /** Agrega un elemento al final de la cola. O(1). */
    public void encolar(T dato) {
        NodoSimple<T> nuevo = new NodoSimple<>(dato);
        if (estaVacia()) {
            cabeza = nuevo;
            cola = nuevo;
        } else {
            cola.setSiguiente(nuevo);
            cola = nuevo;
        }
        tamanio++;
    }

    /** Remueve y retorna el elemento al frente de la cola. O(1). */
    public T desencolar() {
        if (estaVacia()) {
            throw new NoSuchElementException("La cola está vacía, no hay nada que desencolar.");
        }
        T dato = cabeza.getDato();
        cabeza = cabeza.getSiguiente();
        tamanio--;
        if (cabeza == null) {
            cola = null;
        }
        return dato;
    }

    /** Devuelve (sin remover) el elemento al frente de la cola. */
    public T verFrente() {
        if (estaVacia()) {
            throw new NoSuchElementException("La cola está vacía.");
        }
        return cabeza.getDato();
    }

    public boolean estaVacia() {
        return tamanio == 0;
    }

    public int getTamanio() {
        return tamanio;
    }

    /** Permite recorrer la cola de frente a fin SIN modificar su orden (solo lectura). */
    @Override
    public Iterator<T> iterator() {
        return new Iterator<T>() {
            private NodoSimple<T> actual = cabeza;

            @Override
            public boolean hasNext() {
                return actual != null;
            }

            @Override
            public T next() {
                if (!hasNext()) {
                    throw new NoSuchElementException();
                }
                T dato = actual.getDato();
                actual = actual.getSiguiente();
                return dato;
            }
        };
    }

    /**
     * Remueve de la cola todos los elementos que cumplan la condición dada,
     * SIN alterar el orden relativo de los que se quedan (ej. quitar enemigos
     * muertos sin desordenar a los que siguen vivos en el camino).
     * @return la lista de elementos que fueron removidos.
     */
    public List<T> extraerCoincidencias(Predicate<T> condicion) {
        List<T> extraidos = new ArrayList<>();
        NodoSimple<T> nuevaCabeza = null;
        NodoSimple<T> nuevaCola = null;
        int nuevoTamanio = 0;

        NodoSimple<T> actual = cabeza;
        while (actual != null) {
            T dato = actual.getDato();
            if (condicion.test(dato)) {
                extraidos.add(dato);
            } else {
                NodoSimple<T> copia = new NodoSimple<>(dato);
                if (nuevaCabeza == null) {
                    nuevaCabeza = copia;
                    nuevaCola = copia;
                } else {
                    nuevaCola.setSiguiente(copia);
                    nuevaCola = copia;
                }
                nuevoTamanio++;
            }
            actual = actual.getSiguiente();
        }

        cabeza = nuevaCabeza;
        cola = nuevaCola;
        tamanio = nuevoTamanio;
        return extraidos;
    }

    /** Representación visual del contenido de la cola, de frente a fin. */
    public String representarComoTexto() {
        if (estaVacia()) {
            return "[ vacía ]";
        }
        StringBuilder sb = new StringBuilder();
        for (T dato : this) {
            sb.append("[").append(dato).append("] -> ");
        }
        sb.append("FIN");
        return sb.toString();
    }
}
