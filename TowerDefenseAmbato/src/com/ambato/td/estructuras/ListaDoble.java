package com.ambato.td.estructuras;

/**
 * Lista doblemente enlazada genérica.
 *
 * Uso principal en el juego: la progresión de niveles/mejoras de cada
 * defensa. Al ser DOBLEMENTE enlazada, se puede avanzar (mejorar) y
 * retroceder (desmejorar / deshacer una mejora), aprovechando el puntero
 * "anterior" que una lista simple no tendría.
 *
 * Esta clase expone también los nodos (NodoDoble) directamente, porque
 * la lógica de "ramificación" (elegir entre rama rápida o rama doble)
 * se maneja a nivel de la clase Defensa enlazando manualmente dos
 * sub-listas distintas a partir de un mismo nodo de bifurcación.
 */
public class ListaDoble<T> {

    private NodoDoble<T> cabeza;
    private NodoDoble<T> cola;
    private int tamanio;

    public ListaDoble() {
        this.cabeza = null;
        this.cola = null;
        this.tamanio = 0;
    }

    /** Agrega un nuevo dato al final de la lista y retorna el nodo creado. */
    public NodoDoble<T> agregarFinal(T dato) {
        NodoDoble<T> nuevo = new NodoDoble<>(dato);
        if (cabeza == null) {
            cabeza = nuevo;
            cola = nuevo;
        } else {
            cola.setSiguiente(nuevo);
            nuevo.setAnterior(cola);
            cola = nuevo;
        }
        tamanio++;
        return nuevo;
    }

    public NodoDoble<T> getCabeza() {
        return cabeza;
    }

    public NodoDoble<T> getCola() {
        return cola;
    }

    public int getTamanio() {
        return tamanio;
    }

    public boolean estaVacia() {
        return tamanio == 0;
    }
}
