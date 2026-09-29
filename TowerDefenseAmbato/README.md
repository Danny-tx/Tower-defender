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

Al terminar la partida se genera (o actualiza) un archivo de récord en la
misma carpeta desde donde ejecutaste el programa, con la oleada más alta
alcanzada hasta ahora. Hay un récord por modo: `record_normal.txt` y
`record_hardcore.txt`.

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
| Multiplicador de vida y daño (exponencial) | `1.13^(n-1)` | `1.18^(n-1)` |
| Puntos por enemigo | `2 + vidaOriginal/8` (no escala) | igual |
| Bono por superar una oleada | no hay | no hay |

- La oleada 1 solo trae enemigos DÉBIL; los NORMAL aparecen desde la oleada 2,
  los FUERTE desde la 3 y los ÉLITE (Helada y Sequía) desde la 5.
- Como la dificultad crece exponencialmente y los puntos solo linealmente,
  toda partida termina en algún momento: cada oleada extra de récord cuesta más.
- Resultado de simular 100 partidas por modo y estilo de juego con bots:
  un jugador que compra y mejora al azar llega en Normal a la oleada ~12 y en
  Hardcore a la ~10; uno que elige bien entre comprar y mejorar, a la ~19 y ~14.
- El dinero es escaso a propósito: al llegar a la oleada 10 se han ganado en
  total unas 780 flores, en esa oleada se ganan ~160 (dos compras) y casi nunca
  sobran más de ~75 flores sin gastar.

## Economía de las defensas

| Defensa | Daño | Rango | Costo base | Munición inicial |
|---|---|---|---|---|
| Vendedora de Choclos | 49 | 4 | 60 | Choclo con queso |
| Panadero de Pinllo | 28 | 3 | 45 | Choclo con queso |
| Carro de Helados del Parque Montalvo | 56 | 5 | 80 | Helado de mora |

- **Costo creciente:** cada defensa nueva cuesta un 10% más por cada defensa que
  ya está en la pila (`costo base x (1 + 0.10 x defensas en la pila)`). Así
  conviene mejorar pocas defensas en vez de llenar el camino.
- **Mejoras (lista doble):** Nv1 x1.0 -> Nv2 x1.6 -> rama RÁPIDA (x1.5 con 2
  disparos, x1.8 con 3) o rama DOBLE (x2.5, x3.5).
- **Costo de las mejoras:** un porcentaje del costo base de la defensa: 35% para
  el nivel 2, 55% para elegir rama y 75% para el nivel 4 (Vendedora 21/33/45,
  Panadero 16/25/34, Carro 28/44/60).
- **Desapilar reembolsa lo pagado:** como solo se puede quitar el tope, al
  quitarlo la pila vuelve al tamaño que tenía cuando se colocó, así que el
  reembolso es exactamente lo que costó. Mejoras y munición no se reembolsan.
- Los reembolsos no cuentan para los "puntos totales acumulados" del resumen.

## Notas para el equipo

- Cada estructura de datos está implementada desde cero (sin usar las de
  `java.util` como `LinkedList`, `Stack`, `PriorityQueue`, etc.) para que
  se note el trabajo de implementación propia.
- `Cola<T>`, `Pila<T>`, `ListaCircular<T>`, `ListaDoble<T>`, `ColaCircular<T>`
  y `ColaPrioridad<T>` son genéricas y están desacopladas del juego — se
  podrían reutilizar en cualquier otro proyecto.
- El jugador empieza con 110 puntos en Normal y 170 en Hardcore (constantes
  `PUNTOS_INICIALES` y `PUNTOS_INICIALES_HARDCORE` en `Jugador.java`): en
  Hardcore un solo enemigo que llegue termina la partida, así que se necesita
  una defensa decente desde la oleada 1.
- Ajustar el balance del juego (costos, daños, escalado) se hace
  modificando constantes puntuales en `TipoDefensa.java`, `Defensa.java`,
  `Jugador.java`, `CategoriaEnemigo.java`, `GestorOleadas.java` y
  `Juego.java` (`INCREMENTO_COSTO_POR_DEFENSA`, `PORCENTAJE_MEJORA_*`) — no hace
  falta tocar la lógica de las estructuras.
