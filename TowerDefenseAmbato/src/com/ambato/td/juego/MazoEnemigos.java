package com.ambato.td.juego;

import com.ambato.td.estructuras.ListaCircular;
import com.ambato.td.modelo.CategoriaEnemigo;
import com.ambato.td.modelo.Enemigo;

/**
 * Contiene los 30 tipos de enemigo predefinidos del juego, guardados en
 * una ListaCircular. Cada vez que se genera una oleada, se toman
 * enemigos aleatoriamente de este mazo (sin repetir hasta agotar el ciclo).
 */
public class MazoEnemigos {

    private final ListaCircular<Enemigo> mazo;

    public MazoEnemigos() {
        this.mazo = new ListaCircular<>();
        cargarEnemigosPredefinidos();
    }

    private void cargarEnemigosPredefinidos() {
        // ----- DÉBILES (10) -----
        mazo.agregar(new Enemigo("Ratón de campo", CategoriaEnemigo.DEBIL, 10, 2));
        mazo.agregar(new Enemigo("Gusano de tierra", CategoriaEnemigo.DEBIL, 8, 1));
        mazo.agregar(new Enemigo("Babosa", CategoriaEnemigo.DEBIL, 9, 1));
        mazo.agregar(new Enemigo("Pulgón", CategoriaEnemigo.DEBIL, 7, 2));
        mazo.agregar(new Enemigo("Cuy silvestre", CategoriaEnemigo.DEBIL, 12, 2));
        mazo.agregar(new Enemigo("Tuza", CategoriaEnemigo.DEBIL, 11, 2));
        mazo.agregar(new Enemigo("Mosca blanca", CategoriaEnemigo.DEBIL, 6, 3));
        mazo.agregar(new Enemigo("Chinche", CategoriaEnemigo.DEBIL, 8, 2));
        mazo.agregar(new Enemigo("Ácaro rojo", CategoriaEnemigo.DEBIL, 7, 2));
        mazo.agregar(new Enemigo("Trips de la flor", CategoriaEnemigo.DEBIL, 9, 3));

        // ----- NORMALES (10) -----
        mazo.agregar(new Enemigo("Plaga de gusano cogollero", CategoriaEnemigo.NORMAL, 20, 2));
        mazo.agregar(new Enemigo("Sequía leve", CategoriaEnemigo.NORMAL, 22, 1));
        mazo.agregar(new Enemigo("Mancha foliar", CategoriaEnemigo.NORMAL, 18, 1));
        mazo.agregar(new Enemigo("Roya del café", CategoriaEnemigo.NORMAL, 19, 1));
        mazo.agregar(new Enemigo("Escarabajo perforador", CategoriaEnemigo.NORMAL, 24, 2));
        mazo.agregar(new Enemigo("Polilla de la papa", CategoriaEnemigo.NORMAL, 21, 2));
        mazo.agregar(new Enemigo("Nemátodo del suelo", CategoriaEnemigo.NORMAL, 23, 1));
        mazo.agregar(new Enemigo("Oidio (ceniza)", CategoriaEnemigo.NORMAL, 20, 1));
        mazo.agregar(new Enemigo("Viento fuerte", CategoriaEnemigo.NORMAL, 25, 3));
        mazo.agregar(new Enemigo("Langosta migratoria", CategoriaEnemigo.NORMAL, 22, 3));

        // ----- FUERTES (7) -----
        mazo.agregar(new Enemigo("Helada ligera", CategoriaEnemigo.FUERTE, 40, 1));
        mazo.agregar(new Enemigo("Granizada", CategoriaEnemigo.FUERTE, 45, 2));
        mazo.agregar(new Enemigo("Fusarium (marchitez)", CategoriaEnemigo.FUERTE, 42, 1));
        mazo.agregar(new Enemigo("Tizón tardío", CategoriaEnemigo.FUERTE, 44, 1));
        mazo.agregar(new Enemigo("Inundación", CategoriaEnemigo.FUERTE, 48, 1));
        mazo.agregar(new Enemigo("Deslave", CategoriaEnemigo.FUERTE, 50, 1));
        mazo.agregar(new Enemigo("Tormenta eléctrica", CategoriaEnemigo.FUERTE, 46, 2));

        // ----- ÉLITE / JEFES (3) -----
        mazo.agregar(new Enemigo("Sequía severa", CategoriaEnemigo.ELITE, 70, 1));
        mazo.agregar(new Enemigo("Granizada fuerte", CategoriaEnemigo.ELITE, 75, 2));
        mazo.agregar(new Enemigo("El Monstruo del Carnaval", CategoriaEnemigo.ELITE, 90, 1));
    }

    /** Devuelve un enemigo plantilla aleatorio del mazo, sin repetir hasta agotar el ciclo. */
    public Enemigo obtenerEnemigoAleatorio() {
        return mazo.siguienteAleatorioSinRepetir();
    }

    public int getCantidadTiposEnemigo() {
        return mazo.getTamanio();
    }
}
