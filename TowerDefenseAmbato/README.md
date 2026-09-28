# Tower Defense Guaytambo — Fase 1 (Consola)

Proyecto de estructuras de datos en Java. Simulación completa de un tower
defense por consola en el que se defiende el Campo de Guaytambos de Ambato
de plagas, animales y clima que avanzan desde Ficoa, pasando por la
Catedral, el Reloj de Ambato y la UTA: enemigos en oleadas (Cola FIFO), defensas colocadas
en pila (LIFO), progresión de mejoras (Lista Doblemente Enlazada), mazo
de 20 enemigos (Lista Circular), munición por patrones (Cola Circular) y
selección de objetivo (Cola de Prioridad).

## Requisitos

- JDK 11 o superior instalado (`javac -version` para verificar).

## Cómo compilar

Desde la carpeta raíz del proyecto (`TowerDefenseAmbato/`):

```bash
find src -name "*.java" > sources.txt
javac -d bin -encoding UTF-8 @sources.txt
```

Esto genera los `.class` compilados dentro de la carpeta `bin/`.

## Cómo ejecutar

```bash
java -cp bin com.ambato.td.Main
```

El juego se ejecuta completamente por consola: elige el modo (Normal o
Hardcore), coloca defensas, mejóralas, cambia su munición, y avanza
turno por turno para sobrevivir la mayor cantidad de oleadas posible.

Al terminar la partida se genera (o actualiza) un archivo `record.txt`
en la misma carpeta desde donde ejecutaste el programa, con la oleada
más alta alcanzada hasta ahora.

## Estructura del proyecto

```
src/com/ambato/td/
├── Main.java                  Punto de entrada
├── estructuras/                Estructuras de datos genéricas y reutilizables
│   ├── NodoSimple.java
│   ├── NodoDoble.java
│   ├── Cola.java               FIFO -> camino de los enemigos
│   ├── Pila.java                LIFO -> colocación de defensas
│   ├── ListaCircular.java      Mazo de 20 enemigos
│   ├── ListaDoble.java         Progresión de mejoras
│   ├── ColaCircular.java       Patrones de munición por defensa
│   └── ColaPrioridad.java      Selección de objetivo (targeting)
├── modelo/                      Clases del dominio del juego (POO)
│   ├── CategoriaEnemigo.java
│   ├── Enemigo.java
│   ├── Municion.java + TipoMunicion.java (enum)
│   ├── InventarioMunicion.java
│   ├── RamaMejora.java, NivelMejora.java
│   ├── Defensa.java + TipoDefensa.java (enum)
│   └── Jugador.java
└── juego/                        Orquestación del game loop
    ├── MazoEnemigos.java
    ├── GestorOleadas.java        Fórmulas de escalado de dificultad
    └── Juego.java                Menú de consola y game loop
```

## Fórmulas de escalado de dificultad

| | Normal | Hardcore |
|---|---|---|
| Enemigos por oleada | `3 + 3*(n-1)` | `3 + 2*(n-1)` |
| Multiplicador de vida y daño (exponencial) | `1.13^(n-1)` | `1.20^(n-1)` |
| Puntos por enemigo | `10 + vidaOriginal/5` (no escala) | igual |
| Bono por superar la oleada n | `15 + 3*n` | igual |

- La oleada 1 solo trae enemigos DÉBIL; los NORMAL aparecen desde la oleada 2,
  los FUERTE desde la 3 y los ÉLITE (Helada y Sequía) desde la 5.
- Como la dificultad crece exponencialmente y los puntos solo linealmente,
  toda partida termina en algún momento: cada oleada extra de récord cuesta más.
- Resultado de simular 500 partidas por modo con bots: en Normal los jugadores
  llegan en promedio a la oleada 21-25; en Hardcore, a la 10-14 (abrir con el
  Carro de Helados es la mejor estrategia: casi nunca se pierde temprano).

## Notas para el equipo

- Cada estructura de datos está implementada desde cero (sin usar las de
  `java.util` como `LinkedList`, `Stack`, `PriorityQueue`, etc.) para que
  se note el trabajo de implementación propia.
- `Cola<T>`, `Pila<T>`, `ListaCircular<T>`, `ListaDoble<T>`, `ColaCircular<T>`
  y `ColaPrioridad<T>` son genéricas y están desacopladas del juego — se
  podrían reutilizar en cualquier otro proyecto.
- El jugador empieza con 40 puntos (alcanza para 1 Vendedora de Choclos o 2 Panaderos de Pinllo) (constante `PUNTOS_INICIALES` en
  `Jugador.java`) para poder comprar su primera defensa.
- Ajustar el balance del juego (costos, daños, escalado) se hace
  modificando constantes puntuales en `Jugador.java`, `CategoriaEnemigo.java`
  y `GestorOleadas.java` — no hace falta tocar la lógica de las estructuras.
