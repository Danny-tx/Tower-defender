package com.ambato.td.estructuras;

/**
 * Nodo genérico para estructuras enlazadas simples (Cola, Pila, ListaCircular).
 * Cada nodo guarda un dato y una referencia al siguiente nodo.
 */
public class NodoSimple<T> {

    private T dato;
    private NodoSimple<T> siguiente;

    public NodoSimple(T dato) {
        this.dato = dato;
        this.siguiente = null;
    }

    public T getDato() {
        return dato;
    }

    public void setDato(T dato) {
        this.dato = dato;
    }

    public NodoSimple<T> getSiguiente() {
        return siguiente;
    }

    public void setSiguiente(NodoSimple<T> siguiente) {
        this.siguiente = siguiente;
    }
}
