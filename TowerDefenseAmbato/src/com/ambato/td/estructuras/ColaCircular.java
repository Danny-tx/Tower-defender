package com.ambato.td.estructuras;

import java.util.List;
import java.util.NoSuchElementException;

/**
 * Cola circular enlazada genérica.
 *
 * Uso principal en el juego: el inventario/patrón de munición de CADA
 * defensa individual. Se le carga un patrón (ej. [Congelante, Normal,
 * Explosiva]) y ese patrón se repite indefinidamente en ciclo cada vez
 * que la torre dispara — nunca se agota sola, el jugador decide cuándo
 * cambiarlo comprando un patrón nuevo.
 */
public class ColaCircular<T> {

    private NodoSimple<T> cabeza;
    private NodoSimple<T> puntero; // apunta al próximo disparo
    private int tamanio;

    public ColaCircular() {
        limpiar();
    }

    /** Vacía por completo el patrón actual. */
    public void limpiar() {
        cabeza = null;
        puntero = null;
        tamanio = 0;
    }

    /** Agrega un elemento al final del ciclo circular. */
    public void agregar(T dato) {
        NodoSimple<T> nuevo = new NodoSimple<>(dato);
        if (cabeza == null) {
            cabeza = nuevo;
            nuevo.setSiguiente(cabeza);
            puntero = nuevo;
        } else {
            NodoSimple<T> actual = cabeza;
            while (actual.getSiguiente() != cabeza) {
                actual = actual.getSiguiente();
            }
            actual.setSiguiente(nuevo);
            nuevo.setSiguiente(cabeza);
        }
        tamanio++;
    }

    /**
     * Carga un patrón completo de una vez.
     * @param patron    lista de elementos que formarán el nuevo ciclo
     * @param reemplazar si true, borra el patrón anterior antes de cargar;
     *                    si false, extiende el patrón actual agregando al final
     */
    public void cargarPatron(List<T> patron, boolean reemplazar) {
        if (reemplazar) {
            limpiar();
        }
        for (T item : patron) {
            agregar(item);
        }
    }

    /** Devuelve el siguiente disparo del ciclo y avanza el puntero. O(1). */
    public T siguienteDisparo() {
        if (estaVacia()) {
            throw new NoSuchElementException("El inventario de munición está vacío.");
        }
        T dato = puntero.getDato();
        puntero = puntero.getSiguiente();
        return dato;
    }

    public boolean estaVacia() {
        return tamanio == 0;
    }

    public int getTamanio() {
        return tamanio;
    }

    /** Representación visual del patrón circular completo, marcando el próximo disparo. */
    public String representarComoTexto() {
        if (estaVacia()) {
            return "[ sin munición cargada ]";
        }
        StringBuilder sb = new StringBuilder();
        NodoSimple<T> actual = cabeza;
        for (int i = 0; i < tamanio; i++) {
            if (actual == puntero) {
                sb.append(">>[").append(actual.getDato()).append("]<< ");
            } else {
                sb.append("[").append(actual.getDato()).append("] ");
            }
            actual = actual.getSiguiente();
        }
        sb.append("(ciclo)");
        return sb.toString();
    }
}
