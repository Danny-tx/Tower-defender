package com.ambato.td.estructuras;

import java.util.ArrayList;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Random;

/**
 * Lista circular simplemente enlazada.
 *
 * Uso principal en el juego: el "mazo" de 30 tipos de enemigos predefinidos.
 * Se recorre en ciclos aleatorios sin repetir un enemigo dos veces dentro
 * del mismo ciclo; al completar una vuelta completa (los 30 ya salieron),
 * se vuelve a barajar y se reinicia el ciclo automáticamente.
 */
public class ListaCircular<T> {

    private NodoSimple<T> cabeza;
    private int tamanio;
    private final Random rng = new Random();

    // Control del ciclo de selección aleatoria sin repetición
    private List<T> ordenDelCiclo;
    private int indiceCiclo;

    public ListaCircular() {
        this.cabeza = null;
        this.tamanio = 0    ;
    }

    /** Agrega un elemento al final de la lista circular. */
    public void agregar(T dato) {
        NodoSimple<T> nuevo = new NodoSimple<>(dato);
        if (cabeza == null) {
            cabeza = nuevo;
            nuevo.setSiguiente(cabeza); // se apunta a sí mismo -> circular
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

    public int getTamanio() {
        return tamanio;
    }

    public boolean estaVacia() {
        return tamanio == 0;
    }

    /**
     * Devuelve el siguiente elemento aleatorio del mazo, sin repetir
     * hasta que se agote el ciclo completo (las 30 unidades). Al agotarse,
     * se vuelve a barajar automáticamente y se reinicia el ciclo.
     */
    public T siguienteAleatorioSinRepetir() {
        if (estaVacia()) {
            throw new NoSuchElementException("La lista circular está vacía.");
        }
        if (ordenDelCiclo == null || indiceCiclo >= ordenDelCiclo.size()) {
            barajarNuevoCiclo();
        }
        T dato = ordenDelCiclo.get(indiceCiclo);
        indiceCiclo++;
        return dato;
    }

    /** Recorre la lista circular actual y genera un nuevo orden aleatorio (shuffle). */
    private void barajarNuevoCiclo() {
        ordenDelCiclo = new ArrayList<>();
        NodoSimple<T> actual = cabeza;
        for (int i = 0; i < tamanio; i++) {
            ordenDelCiclo.add(actual.getDato());
            actual = actual.getSiguiente();
        }
        // Fisher-Yates shuffle
        for (int i = ordenDelCiclo.size() - 1; i > 0; i--) {
            int j = rng.nextInt(i + 1);
            T temp = ordenDelCiclo.get(i);
            ordenDelCiclo.set(i, ordenDelCiclo.get(j));
            ordenDelCiclo.set(j, temp);
        }
        indiceCiclo = 0;
    }

    /** Devuelve todos los elementos como lista (útil para mostrar el mazo completo). */
    public List<T> comoLista() {
        List<T> lista = new ArrayList<>();
        if (estaVacia()) {
            return lista;
        }
        NodoSimple<T> actual = cabeza;
        do {
            lista.add(actual.getDato());
            actual = actual.getSiguiente();
        } while (actual != cabeza);
        return lista;
    }
}
