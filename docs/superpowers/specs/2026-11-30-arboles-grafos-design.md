# Guardianes del Guaytambo: expansión con árboles y grafos

Diseño para la nueva entrega de Estructura de Datos. Lo marcado con **(propuesta)** es una decisión mía que falta que apruebes.

## 1. Intención

Entregar un proyecto nuevo sobre la misma base: el juego web actual, ampliado con árboles (unidad 3) y grafos (unidad 4) del sílabo, y con más estrategia al jugar. Cada estructura debe poder verse en pantalla y explicarse en la sustentación.

## 2. Objetivos y límites

**Objetivos**

- Mapa como grafo con bifurcaciones y barricadas que cambian las rutas.
- Árbol binario de mejoras, árbol general convertido a binario y árbol binario de búsqueda.
- Conservar en uso las seis estructuras secuenciales actuales.
- Visor en vivo de las estructuras.

**No entra**

- Cambios a la versión Java (`TowerDefenseAmbato/`).
- Héroe controlable, 3D y juego en tiempo real.
- Red de torres, recarga de munición y sobrecarga.
- BFS, Dijkstra, Prim y Kruskal: no están en las unidades del sílabo ni en las diapositivas de grafos.

**Sería un fracaso si** compila pero ustedes no pueden explicar un algoritmo, si una estructura nueva está de adorno sin que el juego la use, o si se pierde algo que hoy funciona.

## 3. Restricciones

- HTML, CSS y JavaScript con módulos ES, sin librerías ni paso de build. Se sigue desplegando en Vercel.
- Estructuras hechas a mano en `js/estructuras/`, con JSDoc. Los arreglos de JavaScript solo para la matriz de adyacencia y tablas de dibujo.
- `js/motor/` no usa el DOM, para poder probarlo con Node.
- El juego sigue por turnos.
- Plazo supuesto: un día, el que menciona la propuesta del equipo **(propuesta)**.
- Se trabaja en este mismo repositorio; la versión anterior queda en el historial (commit `60284bd`) **(propuesta)**.

## 4. Enfoques considerados

| Enfoque | Cómo funciona | A favor | En contra |
|---|---|---|---|
| 1. Calle por calle | Una cola por calle, decisión en cada cruce | Barricadas en combate | Rehace movimiento, daño y dibujo |
| **2. Rutas completas** | El grafo calcula las rutas; una cola por ruta; el enemigo elige al empezar la oleada | Conserva casi todo el movimiento actual | Barricadas solo entre oleadas |
| 3. Mapa intacto | El grafo es una red entre torres | El más rápido | El grafo queda añadido, sin barricadas |

**Elegido: el 2.** Usa el grafo de verdad sin poner en riesgo lo que ya funciona.

## 5. El mapa

### 5.1 Grafo

Dirigido, acíclico y ponderado por los arcos (peso = pasos de la calle).

```
Ficoa ──5──> Catedral ──5──> Reloj ──5──> UTA ──5──> Campo de Guaytambos
  │             │              ^                          ^
  │             └──6──> Mercado Modelo ──────10───────────┘
  └──6──> Parque Montalvo ──5──┘
```

7 vértices, 8 arcos y exactamente 3 rutas **(propuesta)**:

| Ruta | Recorrido | Pasos |
|---|---|---|
| 1 | Ficoa, Catedral, Reloj, UTA, Campo | 20 |
| 2 | Ficoa, Parque Montalvo, Reloj, UTA, Campo | 21 |
| 3 | Ficoa, Catedral, Mercado Modelo, Campo | 21 |

Una calle de peso n tiene n − 1 casillas intermedias; con los 7 lugares son 46 casillas. Cada casilla tiene un identificador propio, que reemplaza al número de paso como posición de una defensa. La numeración de las rutas se fija al empezar la partida con el mapa completo; una ruta está abierta si todos sus arcos existen, así reinsertar un arco no cambia los números.

### 5.2 Estructura `Grafo`

Representado con **multilista**: nodo vértice (dato, lista de arcos, siguiente vértice, contador de referencia) y nodo arco (destino, peso, siguiente arco).

Operaciones: `estaVacio`, `insertarVertice`, `insertarArco`, `eliminarVertice`, `eliminarArco`, `sonAdyacentes`, `obtenerAdyacentes`, `obtenerIncidentes`, `gradoEntrada`, `gradoSalida`, `caminoDeLongitud`, `existeCamino`, `caminosSimples`, `esCiclico` y `matrizAdyacencia`.

- `caminosSimples(origen, destino)` es una búsqueda recursiva con vértices marcados que se desmarcan al volver. Devuelve todas las rutas.
- `matrizAdyacencia()` genera la matriz de pesos a partir de la multilista, para mostrar las dos representaciones.
- `eliminarVertice` no lo usa el juego; se implementa porque es operación del temario y se cubre con pruebas.

### 5.3 Rutas y movimiento

- Cada ruta guarda sus casillas en una **ListaDoble** y tiene su propia **Cola** de enemigos. En cada cola se mantiene la regla actual: nadie adelanta al de enfrente.
- La posición de un enemigo es su avance dentro de su ruta.
- Las rutas comparten casillas; el dibujo debe distinguir a los enemigos superpuestos.

### 5.4 Cómo eligen ruta

Cada una de las 20 plantillas recibe un tipo de amenaza:

| Tipo | Enemigos | Elige |
|---|---|---|
| Plaga | Hormiga, Pulgón, Mosca, Polilla, Oídio, Cloca, Monilia | La ruta abierta más corta |
| Animal | Mirlo, Conejo, Cuy, Torcaza, Tuza, Raposa, Chivo, Vaca | La ruta abierta con menos peligro; si empatan, la más corta |
| Clima | Viento, Granizada, Ceniza del Tungurahua, Helada, Sequía | Una ruta al azar, ignorando barricadas |

- **Peligro** de una ruta: suma, sobre sus casillas, del número de defensas que cubren cada una.
- Empate total: gana la de menor número. El azar usa `Azar.js`, así `?seed=` sigue reproduciendo partidas.

### 5.5 Fases de una oleada

1. **Preparación.** La oleada ya está generada y visible. Se muestra qué ruta tomaría cada tipo. Se pueden poner barricadas, defensas y mejoras.
2. **Combate.** Al pulsar Jugar, cada enemigo elige ruta y entra en esa cola, en el orden de la oleada. La elección no cambia durante la oleada.
3. Al morir o llegar el último enemigo, se quitan las barricadas, se genera la oleada siguiente y el juego se pausa en preparación.

En combate se puede comprar y mejorar como hoy.

### 5.6 Barricadas **(propuesta)**

- Cuestan 25 flores, duran una oleada y hay máximo 2.
- Se ponen tocando una casilla intermedia de una calle.
- Orden obligatorio: `eliminarArco`, luego `existeCamino(Ficoa, Campo)`. Si no hay camino, `insertarArco` y se rechaza sin cobrar.
- Quitarla durante la misma preparación devuelve el costo.
- Las rutas abiertas se recalculan tras cada cambio.

### 5.7 Defensas, alcance y daño

- Se colocan en cualquier casilla de calle. La **Pila** no cambia: solo se mueve o quita el tope.
- **Cobertura:** para cada ruta que pase por la casilla de la defensa, las casillas a distancia menor o igual al rango, recorriendo la ListaDoble con `anterior` y `siguiente`. La defensa dispara a cualquier enemigo que esté en una casilla cubierta.
- **ColaPrioridad:** gana el enemigo al que le faltan menos pasos para llegar.
- La munición explosiva alcanza a los que van detrás en la misma cola.

## 6. Árboles

### 6.1 Árbol binario de mejoras

`NodoArbol` con `izquierdo`, `derecho` y `padre`. Reemplaza las listas dobles de `Defensa.js`.

```
Nv1
 └─izq─ Nv2
         ├─izq─ Nv3 rápida ─izq─ Nv4 rápida
         └─der─ Nv3 doble  ─izq─ Nv4 doble
```

- Mejorar baja por el árbol; en Nv2 se elige rama; degradar sube por `padre`.
- `nivel()` es recursivo: 1 en la raíz, 1 más el nivel del padre en los demás.
- Degradar devuelve el 50% de lo que cuesta ese nivel **(propuesta)**. Hoy no devuelve nada.

### 6.2 Árbol general de tecnologías, convertido a binario **(propuesta)**

Mejoras globales de la partida, compradas con flores en cualquier fase. Una rama cuesta 30 y una hoja 60; hay que tener el padre.

| Rama | Hoja | Efecto |
|---|---|---|
| Cosecha | Abono orgánico | +1 flor por enemigo eliminado |
| Cosecha | Riego a tiempo | Curar cuesta la mitad (no aparece en Hardcore) |
| Oficios | Receta de la abuela | +10% de daño a todas las defensas |
| Oficios | Feria de proveedores | Munición 25% más barata |
| Minga | Madera de la zona | Barricadas a 15 flores |
| Minga | Cuadrilla extra | Una tercera barricada |

La raíz, "Comuna del Guaytambo", empieza desbloqueada. Las ramas no dan efecto por sí solas.

- Se construye como árbol general (cada nodo con su lista de hijos) y se transforma recursivamente a binario: izquierdo = primer hijo, derecho = siguiente hermano.
- El juego consulta el árbol binario resultante.
- El visor muestra ambos lado a lado y resalta el mismo nodo en los dos.

### 6.3 Árbol binario de búsqueda: Salón de la Fama

- Al terminar la partida se pide un nombre (máximo 12 caracteres; vacío = "Anónimo") **(propuesta)**. La partida se registra una sola vez, al pulsar Guardar o al volver al menú.
- Puntaje = oleada × 100 + enemigos eliminados **(propuesta)**.
- Clave: puntaje y, en empate, el orden de llegada.
- Operaciones: `insertar`, `buscar`, `eliminar` (los tres casos), `obtenerMayor`, `obtenerMenor`, `inorden`, `preorden`, `postorden`.
- La tabla usa inorden invertido (de mayor a menor), sin `sort`.
- Se guardan los 10 mejores por modo: al entrar el 11.º se elimina el menor. Cada fila tiene un botón para darla de baja.
- Se guarda en `localStorage` en preorden, para reconstruir el árbol con la misma forma. Datos dañados o almacenamiento bloqueado: ranking vacío, sin romper el juego.
- El récord por oleada (`Record.js`) se mantiene.

## 7. Visor en vivo

En "Estructuras en vivo":

- **Mapa:** multilista, matriz de adyacencia, grado de entrada y salida, indicador cíclico/acíclico, rutas con pasos y peligro.
- **Colas:** una por ruta.
- Pila de defensas y patrón de munición, como hoy.
- Árbol de mejoras de la defensa seleccionada y árbol de tecnologías (general y binario).
- Salón de la Fama (menú y fin de partida): dibujo del ABB y tabla.
- Botón "Ver recorrido": resalta paso a paso la búsqueda de rutas y el inorden del ranking. Es lo último en prioridad.

El panel crece bastante: agruparlo en pestañas es válido.

## 8. Mapa de usos

| Estructura | Uso |
|---|---|
| Cola | Enemigos de cada ruta |
| Pila | Defensas colocadas |
| ListaCircular | Mazo de enemigos |
| ColaCircular | Patrón de munición |
| ColaPrioridad | Objetivo de cada disparo |
| ListaDoble | Casillas de cada ruta (antes: mejoras) |
| Árbol binario con `padre` | Mejoras de torres |
| Árbol general y binario | Tecnologías |
| ABB | Salón de la Fama |
| Grafo (multilista y matriz) | Mapa, rutas y barricadas |

## 9. Verificación

Pruebas con `node --test`, fuera del despliegue (`.vercelignore`, igual que `docs/`):

- Grafo: cada operación; `caminosSimples` da las 3 rutas de la tabla.
- Barricadas: cerrar Ficoa-Catedral y UTA-Campo a la vez se rechaza y deja el grafo igual.
- Elección de ruta: un caso por tipo de amenaza, con y sin barricadas.
- Cobertura: defensa en casilla compartida y en casilla de una sola ruta.
- Árboles: mejorar, ramificar, degradar y `nivel()`; transformación general a binario; ABB con las bajas de hoja, un hijo y dos hijos; guardar y cargar conserva la forma.
- Balance: bots que juegan 100 partidas por modo, sin usar barricadas ni tecnologías. Objetivo **(propuesta)**: oleada media dentro de ±2 de la actual (Normal: 12 al azar y 19 jugando bien; Hardcore: 10 y 14, cifras del README de la fase 1; medir la versión web antes de cambiarla y usar esa medida si difiere). Se ajustan constantes, no reglas.
- Prueba manual en el navegador de una partida completa en ambos modos, sin errores en consola.

## 10. Orden de trabajo

Cada paso deja el juego jugable.

1. Árbol binario de mejoras.
2. `Grafo` con sus pruebas.
3. Mapa nuevo: rutas, colas, cobertura, elección y dibujo.
4. Fase de preparación y barricadas.
5. ABB y Salón de la Fama.
6. Árbol de tecnologías.
7. Visor, recorridos animados, balance y README.

Si falta tiempo, se recorta desde el final: primero los recorridos animados, después el árbol de tecnologías (con eso se perdería el tema 3.3, así que es el último recurso antes de tocar el resto).

## 11. Queda a criterio de quien construya

Distribución de casillas en el canvas (puede crecer, mientras el mapa se lea en una pantalla de 1366×768), dónde se dibuja cada defensa, diseño de paneles, organización de archivos y estilo de las barricadas.

## 12. Fuera de alcance, visto al revisar

Las barras de daño de la tienda usan un máximo de 16, pero los daños van de 28 a 56, así que siempre salen llenas (`Paneles.js`, `htmlAcciones`).
