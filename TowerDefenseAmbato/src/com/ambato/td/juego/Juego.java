package com.ambato.td.juego;

import com.ambato.td.estructuras.Cola;
import com.ambato.td.estructuras.ColaPrioridad;
import com.ambato.td.estructuras.Pila;
import com.ambato.td.modelo.*;

import java.io.*;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Scanner;

/**
 * Orquesta el game loop completo: genera oleadas, mueve enemigos, hace
 * disparar a las defensas, gestiona la economía y muestra el menú de
 * consola al jugador. Esta es la Fase 1 (solo consola) del proyecto.
 */
public class Juego {

    // Un récord por modo (Normal y Hardcore no son comparables)
    private static final String ARCHIVO_RECORD_NORMAL = "record_normal.txt";
    private static final String ARCHIVO_RECORD_HARDCORE = "record_hardcore.txt";
    // Cada defensa nueva cuesta un 10% más por cada defensa que ya está en la pila:
    // premia mejorar pocas defensas en lugar de llenar el camino.
    private static final double INCREMENTO_COSTO_POR_DEFENSA = 0.10;

    // Hitos de Ambato sobre el camino de 20 pasos: uno cada 5 pasos (0, 5, 10, 15, 20)
    private static final int PASOS_ENTRE_HITOS = 5;
    private static final String[] HITOS = {
            "Ficoa", "Catedral", "Reloj de Ambato", "UTA", "Campo de Guaytambos"
    };

    private final Scanner sc = new Scanner(System.in);
    private final MazoEnemigos mazo = new MazoEnemigos();

    private Jugador jugador;
    private GestorOleadas gestorOleadas;
    private Pila<Defensa> defensas;
    private Cola<Enemigo> colaActual;
    private boolean juegoActivo;

    public void iniciar() {
        mostrarBienvenida();
        boolean hardcore = preguntarModoHardcore();
        if (hardcore) {
            System.out.println("Consejo: en Hardcore un solo enemigo que llegue arruina la cosecha."
                    + " Los helados del Carro frenan a las plagas más rápidas.");
        }

        jugador = new Jugador(hardcore);
        gestorOleadas = new GestorOleadas(mazo, hardcore);
        defensas = new Pila<>();
        colaActual = gestorOleadas.generarOleada(jugador.getOleadaActual());
        juegoActivo = true;

        while (juegoActivo) {
            mostrarEstado();
            mostrarMenu();
            int opcion = leerEntero("Elige una opción: ");
            procesarOpcion(opcion);

            if (!jugador.estaVivo()) {
                terminarJuego();
            }
        }
    }

    // ------------------------------------------------------------------
    // MENÚ Y ACCIONES DEL JUGADOR
    // ------------------------------------------------------------------

    private void mostrarMenu() {
        System.out.println("\n--- MENÚ ---");
        System.out.println("1. Colocar nueva defensa");
        System.out.println("2. Mover/quitar última defensa (tope de la pila)");
        System.out.println("3. Mejorar una defensa");
        System.out.println("4. Comprar/cambiar munición de una defensa");
        if (!jugador.isModoHardcore()) {
            System.out.println("5. Curar los Guaytambos (+15 de salud, costo: " + jugador.getCostoProximaCompraDeVida() + " pts)");
        }
        System.out.println("6. Avanzar turno");
        System.out.println("7. Ver detalles de una defensa");
        System.out.println("0. Salir del juego");
    }

    private void procesarOpcion(int opcion) {
        switch (opcion) {
            case 1: colocarDefensa(); break;
            case 2: moverOQuitarDefensa(); break;
            case 3: mejorarDefensa(); break;
            case 4: cambiarMunicion(); break;
            case 5:
                if (!jugador.isModoHardcore()) comprarVida();
                else System.out.println("No disponible en modo hardcore.");
                break;
            case 6: avanzarTurno(); break;
            case 7: verDetalleDefensa(); break;
            case 0: juegoActivo = false; break;
            default: System.out.println("Opción inválida.");
        }
    }

    private void colocarDefensa() {
        TipoDefensa[] tipos = TipoDefensa.values();
        System.out.println("Elige el tipo de defensa:");
        for (int i = 0; i < tipos.length; i++) {
            System.out.println((i + 1) + ". " + tipos[i].getNombre() + " (" + tipos[i].getDescripcion()
                    + ") - " + costoColocar(tipos[i]) + " pts");
        }
        int opcion = leerEntero("Tipo: ");
        if (opcion < 1 || opcion > tipos.length) {
            System.out.println("Tipo inválido.");
            return;
        }
        TipoDefensa tipo = tipos[opcion - 1];

        int costo = costoColocar(tipo);
        if (!jugador.gastarPuntos(costo)) {
            System.out.println("No tienes suficientes puntos (necesitas " + costo + ").");
            return;
        }

        mostrarMapaDelCamino();
        int posicion = leerEntero("¿En qué posición del camino la colocas? (0 a " + Enemigo.getTotalPasosCamino() + "): ");
        Defensa nueva = new Defensa(tipo, posicion);
        defensas.apilar(nueva);
        System.out.println(nueva.getNombre() + " colocado(a) en la posición " + posicion
                + " (" + describirUbicacion(posicion) + ").");
    }

    /**
     * Costo de colocar una defensa de ese tipo ahora: el costo base sube un 10%
     * por cada defensa que ya está en la pila.
     */
    private int costoColocar(TipoDefensa tipo) {
        return costoConDefensasEnPila(tipo, defensas.getTamanio());
    }

    private static int costoConDefensasEnPila(TipoDefensa tipo, int defensasEnPila) {
        return (int) Math.round(tipo.getCosto() * (1 + INCREMENTO_COSTO_POR_DEFENSA * defensasEnPila));
    }

    private void moverOQuitarDefensa() {
        if (defensas.estaVacia()) {
            System.out.println("No hay defensas colocadas.");
            return;
        }
        Defensa tope = defensas.verTope();
        System.out.println("La última defensa colocada es: " + tope);
        System.out.println("1. Moverla a otra posición");
        // Como solo se quita el tope, cuando se colocó había (tamaño - 1) defensas
        // en la pila: el reembolso es exactamente lo que se pagó por ella.
        int reembolso = costoConDefensasEnPila(tope.getTipo(), defensas.getTamanio() - 1);
        System.out.println("2. Quitarla del mapa (reembolso: " + reembolso + " pts)");
        System.out.println("0. Cancelar");
        int opcion = leerEntero("Elige: ");

        if (opcion == 1) {
            mostrarMapaDelCamino();
            int nuevaPos = leerEntero("Nueva posición (0 a " + Enemigo.getTotalPasosCamino() + "): ");
            tope.setPosicionEnCamino(nuevaPos);
            System.out.println(tope.getNombre() + " se movió a la posición " + nuevaPos
                    + " (" + describirUbicacion(nuevaPos) + ").");
        } else if (opcion == 2) {
            Defensa removida = defensas.desapilar();
            jugador.reembolsarPuntos(reembolso);
            System.out.println(removida.getNombre() + " fue removido(a) del mapa. Reembolso: +" + reembolso + " pts.");
        } else {
            System.out.println("Cancelado.");
        }
    }

    // Mejorar cuesta un porcentaje del costo base de la defensa: mejorar una
    // defensa cara (Carro de Helados) cuesta más que mejorar una barata (Panadero).
    private static final double PORCENTAJE_MEJORA_NIVEL_2 = 0.35;
    private static final double PORCENTAJE_ELEGIR_RAMA = 0.55;
    private static final double PORCENTAJE_MEJORA_NIVEL_4 = 0.75;

    /** Costo del siguiente paso de mejora de esa defensa, según su nivel actual. */
    private int costoMejora(Defensa d) {
        double porcentaje;
        switch (d.getNivelActual().getNumeroNivel()) {
            case 1: porcentaje = PORCENTAJE_MEJORA_NIVEL_2; break;
            case 2: porcentaje = PORCENTAJE_ELEGIR_RAMA; break;
            default: porcentaje = PORCENTAJE_MEJORA_NIVEL_4; break;
        }
        return (int) Math.round(d.getTipo().getCosto() * porcentaje);
    }

    private void mejorarDefensa() {
        Defensa d = elegirDefensa();
        if (d == null) return;
        int costo = costoMejora(d);

        if (d.puedeElegirRama()) {
            System.out.println(d.getNombre() + " está lista para elegir rama de mejora (costo: "
                    + costo + " pts):");
            System.out.println("1. Rama RÁPIDA (más disparos por turno)");
            System.out.println("2. Rama DOBLE (proyectil doble, más daño)");
            int rama = leerEntero("Elige rama: ");
            RamaMejora ramaElegida;
            if (rama == 1) {
                ramaElegida = RamaMejora.RAPIDA;
            } else if (rama == 2) {
                ramaElegida = RamaMejora.DOBLE;
            } else {
                System.out.println("Opción inválida.");
                return;
            }
            if (!jugador.gastarPuntos(costo)) {
                System.out.println("No tienes suficientes puntos (necesitas " + costo + ").");
                return;
            }
            try {
                d.elegirRama(ramaElegida);
                System.out.println("¡" + d.getNombre() + " eligió su rama de especialización!");
            } catch (IllegalStateException e) {
                System.out.println("Error: " + e.getMessage());
                jugador.reembolsarPuntos(costo); // reembolso si algo salió mal
            }
            return;
        }

        System.out.println("Mejorar " + d.getNombre() + " cuesta " + costo + " pts.");
        if (!jugador.gastarPuntos(costo)) {
            System.out.println("No tienes suficientes puntos (necesitas " + costo + ").");
            return;
        }
        try {
            d.mejorar();
            System.out.println(d.getNombre() + " ahora está en: " + d.getNivelActual());
        } catch (IllegalStateException e) {
            System.out.println("Error: " + e.getMessage());
            jugador.reembolsarPuntos(costo); // reembolso si no se pudo mejorar
        }
    }

    private void cambiarMunicion() {
        Defensa d = elegirDefensa();
        if (d == null) return;

        System.out.println("Elige municiones para el patrón (puedes elegir varias = combo):");
        System.out.println("1. Normal (Choclo con queso) - gratis");
        System.out.println("2. Helado, ralentiza (Helado de mora) - 5 pts c/u");
        System.out.println("3. Perforante (Espina de cabuya) - 6 pts c/u");
        System.out.println("4. Explosiva (Pólvora de vísperas) - 8 pts c/u");
        System.out.println("Ingresa los números separados por espacio (ej: 2 2 1 4) y ENTER:");
        String linea = sc.nextLine();
        String[] partes = linea.trim().split("\\s+");

        List<Municion> patron = new ArrayList<>();
        int costoTotal = 0;
        for (String parte : partes) {
            Municion m = crearMunicionPorOpcion(parte.trim());
            if (m == null) {
                System.out.println("Opción inválida ignorada: " + parte);
                continue;
            }
            patron.add(m);
            costoTotal += m.getCosto();
        }

        if (patron.isEmpty()) {
            System.out.println("No se cargó ningún patrón.");
            return;
        }

        if (!jugador.gastarPuntos(costoTotal)) {
            System.out.println("No tienes suficientes puntos (necesitas " + costoTotal + ").");
            return;
        }

        System.out.println("¿Reemplazar el patrón actual (1) o extenderlo (2)?");
        int modo = leerEntero("Elige: ");
        boolean reemplazar = (modo != 2);
        d.cargarMunicion(patron, reemplazar);
        System.out.println("Patrón de munición actualizado para " + d.getNombre() + ": " + d.getInventario().representarComoTexto());
    }

    private Municion crearMunicionPorOpcion(String opcion) {
        switch (opcion) {
            case "1": return new Municion(TipoMunicion.NORMAL);
            case "2": return new Municion(TipoMunicion.HELADO);
            case "3": return new Municion(TipoMunicion.PERFORANTE);
            case "4": return new Municion(TipoMunicion.EXPLOSIVA);
            default: return null;
        }
    }

    private void comprarVida() {
        int costo = jugador.getCostoProximaCompraDeVida();
        boolean exito = jugador.comprarVida();
        if (exito) {
            System.out.println("Guaytambos curados. Salud del cultivo: " + jugador.getVida() + "/" + Jugador.VIDA_MAXIMA);
        } else if (jugador.getVida() >= Jugador.VIDA_MAXIMA) {
            System.out.println("Los Guaytambos ya están en su salud máxima.");
        } else {
            System.out.println("No tienes suficientes puntos (necesitas " + costo + ").");
        }
    }

    private void verDetalleDefensa() {
        Defensa d = elegirDefensa();
        if (d == null) return;
        System.out.println("\n--- " + d.getNombre() + " ---");
        System.out.println("Tipo: " + d.getDescripcionTipo());
        System.out.println("Nivel: " + d.getNivelActual());
        System.out.println("Daño calculado: " + d.getDanioCalculado());
        System.out.println("Disparos por turno: " + d.getDisparosPorTurno());
        System.out.println("Posición en camino: " + d.getPosicionEnCamino() + " (" + describirUbicacion(d.getPosicionEnCamino())
                + ") | Rango: " + d.getRango());
        System.out.println("Munición: " + d.getInventario().representarComoTexto());
    }

    /** Muestra la pila de defensas numerada y deja elegir una (solo para consultar/mejorar/municionar). */
    private Defensa elegirDefensa() {
        if (defensas.estaVacia()) {
            System.out.println("No hay defensas colocadas.");
            return null;
        }
        List<Defensa> lista = new ArrayList<>();
        System.out.println("Defensas colocadas (1 = tope de la pila = la más reciente):");
        int i = 1;
        for (Defensa d : defensas) {
            System.out.println(i + ". " + d);
            lista.add(d);
            i++;
        }
        int indice = leerEntero("Elige el número de la defensa: ");
        if (indice < 1 || indice > lista.size()) {
            System.out.println("Selección inválida.");
            return null;
        }
        return lista.get(indice - 1);
    }

    // ------------------------------------------------------------------
    // LÓGICA DE TURNO (GAME LOOP)
    // ------------------------------------------------------------------

    private void avanzarTurno() {
        System.out.println("\n===== Procesando turno =====");

        // 1) Avanzar a todos los enemigos de la cola, de frente a fin.
        //    Cada enemigo tiene como límite la posición del que va justo
        //    delante de él: así, aunque tenga más velocidad, nunca lo "adelanta"
        //    (se respeta la invariante de la Cola FIFO).
        int limite = Integer.MAX_VALUE;
        for (Enemigo e : colaActual) {
            e.avanzar(limite);
            limite = e.getPosicion();
        }

        // 2) Los que llegaron al final (siempre desde el frente, por la
        //    invariante de "no adelantarse" de la Cola FIFO)
        while (!colaActual.estaVacia() && colaActual.verFrente().getPosicion() >= Enemigo.getTotalPasosCamino()) {
            Enemigo llego = colaActual.desencolar();
            System.out.println("¡" + llego.getNombre() + " llegó al Campo de Guaytambos! Daño al cultivo: "
                    + llego.getDanioAlLlegar());
            jugador.recibirDanio(llego.getDanioAlLlegar());
            if (!jugador.estaVivo()) {
                System.out.println("¡Los Guaytambos se perdieron!");
                return;
            }
        }

        // 3) Snapshot de orden actual para calcular "quién está detrás" (splash)
        List<Enemigo> ordenCamino = new ArrayList<>();
        for (Enemigo e : colaActual) {
            ordenCamino.add(e);
        }

        // 4) Cada defensa dispara a su objetivo de mayor prioridad dentro de rango
        for (Defensa d : defensas) {
            for (int disparo = 0; disparo < d.getDisparosPorTurno(); disparo++) {
                Enemigo objetivo = buscarObjetivoPrioritario(d, ordenCamino);
                if (objetivo == null) {
                    break; // no hay más enemigos en rango para esta defensa
                }
                Municion balaUsada = d.getInventario().siguienteDisparo();
                boolean murio = balaUsada.aplicarEfecto(objetivo, d.getDanioCalculado());
                System.out.println(d.getNombre() + " dispara [" + balaUsada.getNombre() + "] a "
                        + objetivo.getNombre() + (murio ? " (¡ELIMINADO!)" : ""));

                if (balaUsada.esDeArea()) {
                    aplicarDanioDeArea(d, objetivo, balaUsada, ordenCamino);
                }
            }
        }

        // 5) Remover enemigos muertos y otorgar puntos
        List<Enemigo> muertos = colaActual.extraerCoincidencias(e -> e.getVidaActual() <= 0);
        for (Enemigo m : muertos) {
            int puntosGanados = gestorOleadas.calcularPuntosPorEliminacion(m, jugador.getOleadaActual());
            jugador.ganarPuntos(puntosGanados);
            jugador.registrarEliminacion();
            System.out.println(m.getNombre() + " eliminado. +" + puntosGanados + " puntos.");
        }

        // 6) Si la oleada terminó, generar la siguiente
        if (colaActual.estaVacia()) {
            jugador.avanzarOleada();
            System.out.println("\n¡Oleada " + (jugador.getOleadaActual() - 1) + " superada! Preparando oleada "
                    + jugador.getOleadaActual() + "...");
            colaActual = gestorOleadas.generarOleada(jugador.getOleadaActual());
        }
    }

    private Enemigo buscarObjetivoPrioritario(Defensa d, List<Enemigo> ordenCamino) {
        ColaPrioridad<Enemigo> cp = new ColaPrioridad<>((a, b) -> Integer.compare(a.getPosicion(), b.getPosicion()));
        for (Enemigo e : ordenCamino) {
            if (e.getVidaActual() <= 0) continue;
            int distancia = Math.abs(e.getPosicion() - d.getPosicionEnCamino());
            if (distancia <= d.getRango()) {
                cp.insertar(e);
            }
        }
        return cp.estaVacia() ? null : cp.extraerMax();
    }

    /** Aplica daño de área a los enemigos inmediatamente detrás del objetivo en la cola. */
    private void aplicarDanioDeArea(Defensa d, Enemigo objetivo, Municion municion, List<Enemigo> ordenCamino) {
        int indice = ordenCamino.indexOf(objetivo);
        if (indice < 0) return;
        int danioArea = (int) Math.round(d.getDanioCalculado() * municion.getPorcentajeDanioArea());
        int alcanzados = 0;
        for (int i = indice + 1; i < ordenCamino.size() && alcanzados < municion.getAlcanceArea(); i++) {
            Enemigo vecino = ordenCamino.get(i);
            if (vecino.getVidaActual() <= 0) continue;
            boolean murio = vecino.recibirDanio(danioArea);
            System.out.println("   -> Onda expansiva golpea a " + vecino.getNombre() + (murio ? " (¡ELIMINADO!)" : ""));
            alcanzados++;
        }
    }

    // ------------------------------------------------------------------
    // VISUALIZACIÓN DE ESTADO (muestra las estructuras en acción)
    // ------------------------------------------------------------------

    private void mostrarEstado() {
        System.out.println("\n==================================================");
        System.out.println("Modo: " + (jugador.isModoHardcore() ? "HARDCORE" : "NORMAL")
                + " | Oleada: " + jugador.getOleadaActual()
                + " | Puntos: " + jugador.getPuntos());
        if (!jugador.isModoHardcore()) {
            System.out.println("Salud de los Guaytambos: " + jugador.getVida() + "/" + Jugador.VIDA_MAXIMA);
        } else {
            System.out.println("Salud de los Guaytambos: N/A (un solo enemigo en el campo = game over)");
        }
        System.out.println("Enemigos eliminados: " + jugador.getEnemigosEliminados());
        System.out.println("--- Cola de enemigos (FIFO - frente a fin del camino) ---");
        System.out.println(colaActual.representarComoTexto());
        for (Enemigo e : colaActual) {
            System.out.println("   " + e.getNombre() + ": " + describirUbicacion(e.getPosicion()));
        }
        System.out.println("--- Pila de defensas (tope = última colocada) ---");
        System.out.println(defensas.representarComoTexto());
        System.out.println("==================================================");
    }

    private void mostrarBienvenida() {
        System.out.println("=========================================================");
        System.out.println("   TOWER DEFENSE GUAYTAMBO - Fase 1 (consola) - Estructuras de Datos");
        System.out.println("=========================================================");
        System.out.println("Plagas, animales y el clima avanzan desde Ficoa hacia el");
        System.out.println("Campo de Guaytambos. ¡Defiende la cosecha de Ambato!");
        mostrarMapaDelCamino();
    }

    // ------------------------------------------------------------------
    // HITOS DEL CAMINO (Ficoa -> Campo de Guaytambos)
    // ------------------------------------------------------------------

    /** Describe una posición del camino según los hitos de Ambato (ej. "entre Catedral y Reloj de Ambato"). */
    private static String describirUbicacion(int posicion) {
        int pos = Math.max(0, Math.min(posicion, Enemigo.getTotalPasosCamino()));
        int tramo = pos / PASOS_ENTRE_HITOS;
        if (pos % PASOS_ENTRE_HITOS == 0) {
            return "en " + HITOS[tramo];
        }
        return "entre " + HITOS[tramo] + " y " + HITOS[tramo + 1];
    }

    private void mostrarMapaDelCamino() {
        StringBuilder sb = new StringBuilder("Camino: ");
        for (int i = 0; i < HITOS.length; i++) {
            if (i > 0) sb.append(" ---- ");
            sb.append(HITOS[i]).append("(").append(i * PASOS_ENTRE_HITOS).append(")");
        }
        System.out.println(sb);
    }

    private boolean preguntarModoHardcore() {
        System.out.println("Elige el modo de juego:");
        System.out.println("1. Normal (los Guaytambos tienen barra de salud)");
        System.out.println("2. Hardcore (un solo enemigo en el campo = game over)");
        int opcion = leerEntero("Elige: ");
        return opcion == 2;
    }

    // ------------------------------------------------------------------
    // GAME OVER Y RÉCORD
    // ------------------------------------------------------------------

    private void terminarJuego() {
        juegoActivo = false;
        int oleadaAlcanzada = jugador.getOleadaActual();
        int mejorRecordPrevio = leerRecordGuardado();

        System.out.println("\n===================== GAME OVER =====================");
        System.out.println("Modo: " + (jugador.isModoHardcore() ? "Hardcore" : "Normal"));
        System.out.println("Oleada alcanzada: " + oleadaAlcanzada);
        System.out.println("Enemigos eliminados: " + jugador.getEnemigosEliminados());
        System.out.println("Puntos totales acumulados: " + jugador.getPuntosTotalesAcumulados());

        if (oleadaAlcanzada > mejorRecordPrevio) {
            System.out.println("\n¡NUEVO RÉCORD en modo " + (jugador.isModoHardcore() ? "Hardcore" : "Normal")
                    + "! (anterior: oleada " + mejorRecordPrevio + ")");
            guardarRecord(oleadaAlcanzada);
        } else {
            System.out.println("Récord actual: oleada " + mejorRecordPrevio);
        }
        System.out.println("======================================================");
    }

    private String archivoRecord() {
        return jugador.isModoHardcore() ? ARCHIVO_RECORD_HARDCORE : ARCHIVO_RECORD_NORMAL;
    }

    private int leerRecordGuardado() {
        File archivo = new File(archivoRecord());
        if (!archivo.exists()) {
            return 0;
        }
        try (BufferedReader br = new BufferedReader(new FileReader(archivo))) {
            String linea = br.readLine();
            return linea != null ? Integer.parseInt(linea.trim()) : 0;
        } catch (IOException | NumberFormatException e) {
            return 0;
        }
    }

    private void guardarRecord(int oleada) {
        try (PrintWriter pw = new PrintWriter(new FileWriter(archivoRecord()))) {
            pw.println(oleada);
        } catch (IOException e) {
            System.out.println("(No se pudo guardar el récord: " + e.getMessage() + ")");
        }
    }

    // ------------------------------------------------------------------
    // UTILIDAD DE LECTURA
    // ------------------------------------------------------------------

    private int leerEntero(String mensaje) {
        while (true) {
            System.out.print(mensaje);
            String entrada = sc.nextLine();
            try {
                return Integer.parseInt(entrada.trim());
            } catch (NumberFormatException e) {
                System.out.println("Por favor ingresa un número válido.");
            }
        }
    }
}
