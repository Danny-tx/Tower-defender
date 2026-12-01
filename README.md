# Guardianes del Guaytambo: Tower Defense Ambato

Proyecto de Estructuras de Datos.

- **Fase 1** (consola, Java): carpeta `TowerDefenseAmbato/`.
- **Fase 2** (web): interfaz gráfica con las estructuras secuenciales.
- **Fase 3** (web, actual): árboles y grafos. Es HTML, CSS y JavaScript puro con módulos ES, sin frameworks ni paso de build.

```
index.html
css/estilos.css
js/estructuras/   Cola, Pila, ListaCircular, ListaDoble, ColaCircular, ColaPrioridad,
                  Grafo, ArbolABB, ArbolGeneral, NodoArbol (+ nodos)
js/motor/         Juego, Mapa, GestorOleadas, Tecnologias, SalonFama, Defensa, Enemigo...
js/ui/            Render (canvas), Disposicion, Paneles, VisorMapa, VisorArboles, Sprites
js/main.js        pantallas y game loop
tests/            pruebas con Node y bots de balance
assets/sprites/   arte pixel art (PNG)
```

## Cómo se juega

- Los enemigos avanzan desde **Ficoa** hasta el **Campo de Guaytambos** por tres rutas. Las defensas se colocan en cualquier casilla del camino y disparan a lo largo de las rutas que pasan por ella.
- Cada tipo de amenaza elige distinto: las **plagas** toman la ruta abierta más corta, los **animales** la menos vigilada y el **clima** cualquiera, ignorando las barricadas.
- Entre oleadas el juego se detiene en **preparación**: se pueden poner hasta 2 barricadas (25 flores, duran una oleada) y se ve por qué ruta vendrá cada tipo. Nunca se puede cerrar todos los caminos.
- Las torres suben y bajan por un árbol de mejoras; degradar devuelve la mitad del nivel.
- Las **tecnologías** son mejoras globales de la partida.
- Al terminar, el puntaje (oleada × 100 + enemigos eliminados) entra al **Salón de la Fama** de ese modo.

## Mapa

```
Ficoa ──5──> Catedral ──5──> Reloj ──5──> UTA ──5──> Campo de Guaytambos
  │             │              ^                          ^
  │             └──6──> Mercado Modelo ──────10───────────┘
  └──6──> Parque Montalvo ──5──┘
```

| Ruta | Recorrido | Pasos |
|---|---|---|
| 1 | Ficoa, Catedral, Reloj, UTA, Campo | 20 |
| 2 | Ficoa, Parque Montalvo, Reloj, UTA, Campo | 21 |
| 3 | Ficoa, Catedral, Mercado Modelo, Campo | 21 |

## Estructuras (hechas a mano, con JSDoc `@template T`)

| Estructura | Uso en el juego | Dónde verla |
| --- | --- | --- |
| `Cola` | Enemigos de cada ruta (FIFO) | Pestaña Colas y Pila |
| `Pila` | Defensas colocadas; solo se mueve o quita el tope | Pestaña Colas y Pila |
| `ListaCircular` | Mazo de 20 enemigos, barajado sin repetir | |
| `ColaCircular` | Patrón de munición de cada defensa | Pestaña Colas y Pila |
| `ColaPrioridad` | Objetivo de cada disparo (al que le faltan menos pasos) | |
| `ListaDoble` | Casillas de cada ruta; el alcance usa `anterior` y `siguiente` | |
| Árbol binario (`NodoArbol`, con `padre`) | Mejoras de torres; `nivel()` recursivo | Pestaña Árboles |
| Árbol general → binario (`ArbolGeneral`) | Tecnologías (primer hijo / siguiente hermano) | Pestaña Árboles |
| Árbol binario de búsqueda (`ArbolABB`) | Salón de la Fama: alta, baja, mayor, menor, recorridos | Menú y fin de partida |
| `Grafo` (multilista y matriz de adyacencia) | Mapa, rutas (caminos simples) y barricadas | Pestaña Mapa |

Para la barricada se usa `eliminarArco`, después `existeCamino` hacia el campo y, si no hay camino, `insertarArco` lo restaura en la misma posición de la multilista. Al quitar la barricada el arco también vuelve a su lugar, así el grafo queda exactamente como estaba.

El motor (`js/motor/`) y las estructuras no usan el DOM, así que se prueban desde Node.

## Correr en local

Los módulos ES no funcionan abriendo el archivo con doble clic (`file://`), así que hace falta un servidor estático. Cualquiera de estos sirve:

```bash
python -m http.server 8000
```

```bash
npx serve .
```

Después abre `http://localhost:8000` (o el puerto que indique `serve`). En VS Code también funciona la extensión Live Server.

Para el modo debug con semilla fija: `http://localhost:8000/?seed=123`.

## Pruebas

Requiere Node 22 o superior:

```bash
node --test
```

Incluye una prueba de balance: bots juegan 100 partidas por modo y estilo, y la oleada media debe quedar a ±2 de la que tenía la versión de un solo camino (`tests/balance-base.json`). Para ver las cifras: `node tests/medir-balance.js`.

## Desplegar en Vercel

1. Sube el repo a GitHub.
2. En Vercel elige **Add New → Project** e importa el repo.
3. En **Framework Preset** elige **Other**. Deja vacío el comando de build y usa la raíz como directorio de salida.
4. Pulsa **Deploy**.

El archivo `.vercelignore` deja fuera la carpeta de Java, las pruebas y la documentación.

## Arte

Los sprites de `assets/sprites/` son PNG pixel art: 16×16 para defensas y enemigos, 8×8 para munición e íconos, 24×24 para el guaytambo y 32×32 para los hitos. Se pueden editar en cualquier editor de pixel art (Piskel, Aseprite) sin cambiar el código, siempre que se mantenga el nombre del archivo.
