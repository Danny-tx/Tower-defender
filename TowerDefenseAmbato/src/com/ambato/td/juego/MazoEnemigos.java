package com.ambato.td.juego;

import com.ambato.td.estructuras.ListaCircular;
import com.ambato.td.modelo.CategoriaEnemigo;
import com.ambato.td.modelo.Enemigo;

/**
 * Contiene los 20 tipos de enemigo predefinidos del juego (plagas, animales
 * y clima que amenazan al Guaytambo), guardados en una ListaCircular. Cada
 * vez que se genera una oleada, se toman enemigos aleatoriamente de este
 * mazo (sin repetir hasta agotar el ciclo).
 */
public class MazoEnemigos {

    private final ListaCircular<Enemigo> mazo;

    public MazoEnemigos() {
        this.mazo = new ListaCircular<>();
        cargarEnemigosPredefinidos();
    }

    private void cargarEnemigosPredefinidos() {
        // ----- DÉBILES (6) -----
        mazo.agregar(new Enemigo("Mirlo comefruta", CategoriaEnemigo.DEBIL, 8, 3));
        mazo.agregar(new Enemigo("Hormiga arriera", CategoriaEnemigo.DEBIL, 7, 2));
        mazo.agregar(new Enemigo("Pulgón del durazno", CategoriaEnemigo.DEBIL, 6, 2));
        mazo.agregar(new Enemigo("Mosca de la fruta", CategoriaEnemigo.DEBIL, 6, 3));
        mazo.agregar(new Enemigo("Conejo silvestre", CategoriaEnemigo.DEBIL, 10, 3));
        mazo.agregar(new Enemigo("Cuy escapado", CategoriaEnemigo.DEBIL, 12, 2));

        // ----- NORMALES (7) -----
        mazo.agregar(new Enemigo("Torcaza hambrienta", CategoriaEnemigo.NORMAL, 18, 3));
        mazo.agregar(new Enemigo("Polilla oriental del durazno", CategoriaEnemigo.NORMAL, 20, 2));
        mazo.agregar(new Enemigo("Oídio (ceniza del durazno)", CategoriaEnemigo.NORMAL, 21, 1));
        mazo.agregar(new Enemigo("Cloca (hoja enrollada)", CategoriaEnemigo.NORMAL, 23, 1));
        mazo.agregar(new Enemigo("Tuza", CategoriaEnemigo.NORMAL, 22, 1));
        mazo.agregar(new Enemigo("Raposa", CategoriaEnemigo.NORMAL, 24, 2));
        mazo.agregar(new Enemigo("Viento de agosto", CategoriaEnemigo.NORMAL, 25, 3));

        // ----- FUERTES (5) -----
        mazo.agregar(new Enemigo("Monilia (pudrición del fruto)", CategoriaEnemigo.FUERTE, 42, 1));
        mazo.agregar(new Enemigo("Chivo trepador", CategoriaEnemigo.FUERTE, 44, 2));
        mazo.agregar(new Enemigo("Granizada", CategoriaEnemigo.FUERTE, 45, 2));
        mazo.agregar(new Enemigo("Ceniza del Tungurahua", CategoriaEnemigo.FUERTE, 48, 1));
        mazo.agregar(new Enemigo("Vaca suelta", CategoriaEnemigo.FUERTE, 50, 1));

        // ----- ÉLITE / JEFES (2) -----
        mazo.agregar(new Enemigo("Helada", CategoriaEnemigo.ELITE, 75, 1));
        mazo.agregar(new Enemigo("Sequía", CategoriaEnemigo.ELITE, 85, 1));
    }

    /** Devuelve un enemigo plantilla aleatorio del mazo, sin repetir hasta agotar el ciclo. */
    public Enemigo obtenerEnemigoAleatorio() {
        return mazo.siguienteAleatorioSinRepetir();
    }

    public int getCantidadTiposEnemigo() {
        return mazo.getTamanio();
    }
}
