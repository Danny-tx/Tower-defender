package com.ambato.td.estructuras;

/**
 * Nodo genérico para estructuras doblemente enlazadas (ej. ListaDoble de mejoras).
 * Guarda referencia al nodo anterior Y al siguiente, para poder avanzar
 * y retroceder (por ejemplo, para "desmejorar" una defensa).
 */
public class NodoDoble<T> {

    private T dato;
    private NodoDoble<T> anterior;
    private NodoDoble<T> siguiente;

    public NodoDoble(T dato) {
        this.dato = dato;
        this.anterior = null;
        this.siguiente = null;
    }

    public T getDato() {
        return dato;
    }

    public void setDato(T dato) {
        this.dato = dato;
    }

    public NodoDoble<T> getAnterior() {
        return anterior;
    }

    public void setAnterior(NodoDoble<T> anterior) {
        this.anterior = anterior;
    }

    public NodoDoble<T> getSiguiente() {
        return siguiente;
    }

    public void setSiguiente(NodoDoble<T> siguiente) {
        this.siguiente = siguiente;
    }
}
