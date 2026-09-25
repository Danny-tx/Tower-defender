package com.ambato.td.estructuras;

import java.util.Iterator;
import java.util.NoSuchElementException;

/**
 * Pila LIFO (Last In, First Out) implementada con nodos enlazados.
 *
 * Uso principal en el juego: colocación de defensas. Solo se puede
 * mover o quitar la ÚLTIMA defensa colocada (el tope de la pila).
 *
 * Complejidad: apilar (push) y desapilar (pop) son O(1).
 */
public class Pila<T> implements Iterable<T> {

    private NodoSimple<T> tope;
    private int tamanio;

    public Pila() {
        this.tope = null;
        this.tamanio = 0;
    }

    /** Coloca un elemento en el tope de la pila. O(1). */
    public void apilar(T dato) {
        NodoSimple<T> nuevo = new NodoSimple<>(dato);
        nuevo.setSiguiente(tope);
        tope = nuevo;
        tamanio++;
    }

    /** Remueve y retorna el elemento en el tope de la pila. O(1). */
    public T desapilar() {
        if (estaVacia()) {
            throw new NoSuchElementException("La pila está vacía, no hay defensas para quitar.");
        }
        T dato = tope.getDato();
        tope = tope.getSiguiente();
        tamanio--;
        return dato;
    }

    /** Devuelve (sin remover) el elemento en el tope. */
    public T verTope() {
        if (estaVacia()) {
            throw new NoSuchElementException("La pila está vacía.");
        }
        return tope.getDato();
    }

    public boolean estaVacia() {
        return tamanio == 0;
    }

    public int getTamanio() {
        return tamanio;
    }

    /** Recorre la pila del tope hacia la base, SIN modificarla (solo lectura). */
    @Override
    public Iterator<T> iterator() {
        return new Iterator<T>() {
            private NodoSimple<T> actual = tope;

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

    /** Representación visual de la pila, del tope hacia la base. */
    public String representarComoTexto() {
        if (estaVacia()) {
            return "[ vacía ]";
        }
        StringBuilder sb = new StringBuilder();
        sb.append("TOPE -> ");
        for (T dato : this) {
            sb.append("[").append(dato).append("]\n         ");
        }
        sb.append("(base)");
        return sb.toString();
    }
}
