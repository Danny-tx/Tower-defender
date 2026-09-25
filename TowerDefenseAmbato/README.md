# Tower Defense Ambateño — Fase 1 (Consola)

Proyecto de estructuras de datos en Java. Simulación completa de un tower
defense por consola: enemigos en oleadas (Cola FIFO), defensas colocadas
en pila (LIFO), progresión de mejoras (Lista Doblemente Enlazada), mazo
de 30 enemigos (Lista Circular), munición por patrones (Cola Circular) y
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
│   ├── ListaCircular.java      Mazo de 30 enemigos
│   ├── ListaDoble.java         Progresión de mejoras
│   ├── ColaCircular.java       Patrones de munición por defensa
│   └── ColaPrioridad.java      Selección de objetivo (targeting)
├── modelo/                      Clases del dominio del juego (POO)
│   ├── CategoriaEnemigo.java
│   ├── Enemigo.java
│   ├── Municion.java (interfaz) + 4 implementaciones
│   ├── InventarioMunicion.java
│   ├── RamaMejora.java, NivelMejora.java
│   ├── Defensa.java (abstracta) + 3 subclases
│   └── Jugador.java
└── juego/                        Orquestación del game loop
    ├── MazoEnemigos.java
    ├── GestorOleadas.java        Fórmulas de escalado de dificultad
    └── Juego.java                Menú de consola y game loop
```

## Fórmulas de escalado de dificultad

| | Normal | Hardcore |
|---|---|---|
| Enemigos por oleada | `3 + 3*(n-1)` | `3 + 4*(n-1)` |
| Multiplicador de stats | `1 + 0.12*(n-1)` | `1 + 0.15*(n-1)` |

## Notas para el equipo

- Cada estructura de datos está implementada desde cero (sin usar las de
  `java.util` como `LinkedList`, `Stack`, `PriorityQueue`, etc.) para que
  se note el trabajo de implementación propia.
- `Cola<T>`, `Pila<T>`, `ListaCircular<T>`, `ListaDoble<T>`, `ColaCircular<T>`
  y `ColaPrioridad<T>` son genéricas y están desacopladas del juego — se
  podrían reutilizar en cualquier otro proyecto.
- El jugador empieza con 30 puntos (constante `PUNTOS_INICIALES` en
  `Jugador.java`) para poder comprar su primera defensa.
- Ajustar el balance del juego (costos, daños, escalado) se hace
  modificando constantes puntuales en `Jugador.java`, `CategoriaEnemigo.java`
  y `GestorOleadas.java` — no hace falta tocar la lógica de las estructuras.
