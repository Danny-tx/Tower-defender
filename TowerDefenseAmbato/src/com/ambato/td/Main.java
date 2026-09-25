package com.ambato.td;

import com.ambato.td.juego.Juego;

import java.io.PrintStream;
import java.nio.charset.StandardCharsets;

public class Main {
    public static void main(String[] args) {
        // Forzamos UTF-8 en la salida para que tildes y "ñ" se vean bien
        // sin depender de la configuración regional del sistema operativo.
        System.setOut(new PrintStream(System.out, true, StandardCharsets.UTF_8));

        Juego juego = new Juego();
        juego.iniciar();
    }
}
