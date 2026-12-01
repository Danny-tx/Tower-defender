# Árboles y grafos: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ampliar el tower defense web con un mapa en grafo (rutas y barricadas), árbol binario de mejoras, árbol general de tecnologías y Salón de la Fama en ABB.

**Architecture:** Las estructuras nuevas viven en `js/estructuras/` sin conocer el juego. `js/motor/` (sin DOM) las usa y se prueba con Node. `js/ui/` solo dibuja y recoge clics.

**Tech Stack:** HTML, CSS, JavaScript con módulos ES, `node --test` (Node 24).

**Spec:** `docs/superpowers/specs/2026-11-30-arboles-grafos-design.md`

## Global Constraints

- Sin librerías ni paso de build; se sigue desplegando en Vercel.
- Estructuras hechas a mano, con JSDoc `@template T`. Arreglos de JavaScript solo para la matriz de adyacencia, tablas de dibujo, serialización del ranking y las pruebas.
- `js/motor/` y `js/estructuras/` no usan el DOM.
- El juego sigue por turnos. `TowerDefenseAmbato/` no se toca.
- Textos, identificadores y comentarios en español, como el código actual.
- Siguen en uso: Cola, Pila, ListaCircular, ColaCircular, ColaPrioridad y ListaDoble.
- Fuera: BFS, Dijkstra, Prim, Kruskal, héroe, 3D, red de torres, munición limitada.
- Cada tarea termina con `node --test` en verde y el juego jugable en el navegador.
- Cada mensaje de commit termina con `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus

1. `localStorage` con JSON válido pero con otra forma (`{}`, `[{"x":1}]`) o basura → ranking vacío y el juego sigue (tarea 7).
2. Nombre de jugador con HTML (`<img src=x>`) → se ve como texto (tarea 7).
3. Guardar dos veces (botón, Enter, volver al menú) → una sola entrada (tarea 7).
4. Barricada en combate, sobre un lugar o sin flores → rechazo sin cobrar y grafo intacto (tarea 6).
5. Partida nueva tras otra con barricadas y tecnologías → mapa completo y árbol bloqueado (tarea 8).

## Estructura de archivos

| Archivo | Responsabilidad |
|---|---|
| `js/estructuras/NodoArbol.js` | Nodo binario con `padre` |
| `js/estructuras/NodoVertice.js`, `NodoArco.js`, `Grafo.js` | Grafo en multilista |
| `js/estructuras/ArbolABB.js` | Árbol binario de búsqueda |
| `js/estructuras/ArbolGeneral.js` | Nodo general y transformación a binario |
| `js/motor/Mapa.js` | Lugares, calles, casillas, rutas, cobertura, cierres |
| `js/motor/SalonFama.js` | Ranking y su persistencia |
| `js/motor/Tecnologias.js` | Árbol de tecnologías |
| `js/ui/Disposicion.js` | Celda del canvas de cada casilla (sin DOM) |
| `js/ui/VisorMapa.js`, `VisorArboles.js` | HTML del visor |
| `tests/` | Pruebas y bots; fuera del despliegue |

---

### Task 1: Pruebas y línea base de balance

Se hace antes de cambiar el juego: mide la versión actual.

**Files:**
- Create: `package.json`, `tests/bots.js`, `tests/medir-balance.js`, `tests/balance-base.json`, `tests/bots.test.js`
- Modify: `.vercelignore` (añadir `tests/`, `docs/`, `package.json`)

**Interfaces:**
- Produces: `jugarPartida(hardcore: boolean, estilo: 'azar'|'bien', semilla: number): number` (oleada alcanzada); `medir(): { normal: {azar, bien}, hardcore: {azar, bien} }` con la media de las semillas 1 a 100.

- [ ] **Step 1:** `package.json`: `{ "private": true, "type": "module", "scripts": { "test": "node --test" } }`.
- [ ] **Step 2: Prueba**

```js
test('la partida de un bot termina y es reproducible', () => {
  const a = jugarPartida(false, 'bien', 7);
  assert.ok(a > 1);
  assert.equal(jugarPartida(false, 'bien', 7), a);
});
```

- [ ] **Step 3:** `node --test` → FALLA (no existe `bots.js`).
- [ ] **Step 4: Implementar `tests/bots.js`.** Llama `sembrar(semilla)`; antes de cada turno compra y luego `avanzarTurno()`, hasta morir o 3000 turnos.
  - `azar`: mientras haya alguna acción pagable (colocar un tipo en una posición, mejorar, elegir rama), ejecuta una al azar con `azarEntero`.
  - `bien`: repite: si hay menos de 3 defensas, coloca el tipo pagable más caro en la mejor posición; si no, mejora la defensa pagable de menor nivel (rama `DOBLE`); si todas están al máximo, coloca otra; si nada es pagable, pasa. La mejor posición maximiza la cantidad de casillas cubiertas (hoy: pasos 0 a 20 a distancia ≤ rango; empate, el paso mayor).
- [ ] **Step 5:** `node --test` → PASA. `node tests/medir-balance.js > tests/balance-base.json` y comprobar que tiene los 4 números.
- [ ] **Step 6: Commit** (incluye `docs/`): `test: bots y línea base de balance`.

---

### Task 2: Árbol binario de mejoras

**Files:**
- Create: `js/estructuras/NodoArbol.js`, `tests/mejoras.test.js`
- Modify: `js/motor/Defensa.js`, `js/motor/Juego.js:197-209`, `js/ui/Paneles.js` (`htmlAcciones`, `htmlArbol`, `cadenaNiveles`), `css/estilos.css`

**Interfaces:**
- Produces: `NodoArbol<T>` con `dato`, `izquierdo`, `derecho`, `padre`, `ponerIzquierdo(dato): NodoArbol<T>`, `ponerDerecho(dato): NodoArbol<T>`, `nivel(): number` (recursivo), `esHoja(): boolean`.
- `Defensa`: `mejorar()`, `elegirRama(rama)`, `degradar()`, `puedeElegirRama()`, `puedeMejorar()`, `puedeDegradar()`, `getRaizMejoras()`, `getNodoActual()`. Desaparecen `retroceder`, `getProgresion` y `getInicioRama*`.
- `Juego.reembolsoDegradar(d): number` = `Math.round(costoDelNivelActual * 0.5)`, donde el costo del nivel 2, 3 y 4 es `Math.round(costoBase * 0.35 | 0.55 | 0.75)`; 0 en el nivel 1.

- [ ] **Step 1: Pruebas**

```js
test('mejorar, ramificar y degradar por el árbol', () => {
  const d = new Defensa(TipoDefensa.VENDEDORA_CHOCLO, 0);
  assert.equal(d.getNodoActual().nivel(), 1);
  d.mejorar();
  assert.equal(d.puedeElegirRama(), true);
  assert.throws(() => d.mejorar());
  d.elegirRama('DOBLE');
  assert.equal(d.getNodoActual(), d.getRaizMejoras().izquierdo.derecho);
  d.mejorar();
  assert.equal(d.getNodoActual().nivel(), 4);
  assert.equal(d.puedeMejorar(), false);
  d.degradar(); d.degradar();
  assert.equal(d.puedeElegirRama(), true);
});

test('degradar devuelve la mitad del nivel', () => {
  const j = new Juego(false);                       // 110 flores
  j.colocarDefensa(TipoDefensa.VENDEDORA_CHOCLO, 0); // 50
  const d = j.defensas.verTope();
  j.mejorar(d);                                      // 29
  assert.equal(j.reembolsoDegradar(d), 11);
  j.desmejorar(d);
  assert.equal(j.jugador.getPuntos(), 40);
  assert.equal(j.desmejorar(d).ok, false);
  assert.equal(j.jugador.getPuntos(), 40);
});
```

- [ ] **Step 2:** `node --test` → FALLA.
- [ ] **Step 3: Implementar.** El árbol es el de la sección 6.1 de la spec, con los mismos `NivelMejora` actuales; un hijo único va a la izquierda; `RAPIDA` es izquierda y `DOBLE` derecha. `getNumeroNivel()` debe coincidir con `nivel()`.
- [ ] **Step 4:** En `Paneles.js`, dibujar el árbol recorriéndolo recursivamente desde la raíz; el botón pasa a "Degradar" con "+N flores"; actualizar la etiqueta ("Árbol binario · subir = padre").
- [ ] **Step 5:** `node --test` → PASA. Commit: `feat: mejoras de torres en árbol binario`.

---

### Task 3: Grafo en multilista

**Files:**
- Create: `js/estructuras/NodoVertice.js`, `NodoArco.js`, `Grafo.js`, `tests/grafo.test.js`

**Interfaces:**
- `NodoVertice<T>`: `dato`, `primerArco`, `siguiente`, `referencias`, `marcado`. `NodoArco<T>`: `destino: NodoVertice<T>`, `peso`, `siguiente`.
- `Grafo<T>` dirigido; vértices comparados con `===`; arcos agregados al final de su lista:
  - `insertarVertice(v): boolean`, `insertarArco(a, b, peso): boolean`, `eliminarVertice(v): boolean`, `eliminarArco(a, b): boolean` (false si ya existe o no existe, según el caso)
  - `estaVacio()`, `getCantidadVertices()`, `sonAdyacentes(a, b)` (hay arco a→b), `getPeso(a, b): number|null`
  - `obtenerAdyacentes(v): Cola<T>`, `obtenerIncidentes(v): Cola<T>` (orígenes, en orden de vértices), `gradoEntrada(v)` (contador de referencia), `gradoSalida(v)`
  - `caminoDeLongitud(a, b, k): Cola<T>|null` (puede repetir vértices), `existeCamino(a, b): boolean` (true si a === b)
  - `caminosSimples(a, b, alVisitar?: (v: T) => void): Cola<Cola<T>>` en orden de exploración
  - `esCiclico(): boolean`, `matrizAdyacencia(): { vertices: T[], pesos: number[][] }` (0 = sin arco)
  - `[Symbol.iterator]()` sobre los datos de los vértices

- [ ] **Step 1: Pruebas** con el ejemplo de las diapositivas del profesor:

```js
const g = new Grafo();
for (const v of 'ABCDE') g.insertarVertice(v);
for (const [a, b] of ['AC', 'AD', 'BC', 'CD', 'CE', 'DE', 'ED']) g.insertarArco(a, b, 1);
const lista = (cola) => [...cola].join('');

assert.deepEqual(g.matrizAdyacencia().pesos, [
  [0,0,1,1,0], [0,0,1,0,0], [0,0,0,1,1], [0,0,0,0,1], [0,0,0,1,0]]);
assert.equal(g.gradoEntrada('D'), 3);
assert.equal(g.gradoSalida('D'), 1);
assert.equal(lista(g.obtenerIncidentes('D')), 'ACE');
assert.equal(lista(g.obtenerAdyacentes('A')), 'CD');
assert.equal(g.esCiclico(), true);
assert.equal(g.existeCamino('D', 'A'), false);
assert.equal(lista(g.caminoDeLongitud('A', 'E', 3)), 'ACDE');
assert.deepEqual([...g.caminosSimples('A', 'E')].map(lista), ['ACDE', 'ACE', 'ADE']);
assert.equal(g.insertarArco('A', 'C', 1), false);

assert.equal(g.eliminarVertice('D'), true);
assert.equal(g.gradoEntrada('E'), 1);
assert.equal(g.esCiclico(), false);
assert.equal(g.sonAdyacentes('A', 'D'), false);
assert.equal(g.getCantidadVertices(), 4);
```

Añadir: grafo vacío (`estaVacio`, `esCiclico` false), vértice inexistente (consultas devuelven vacío, 0 o false sin lanzar), bucle A→A hace `esCiclico` true, y llamar dos veces a `caminosSimples` da lo mismo (las marcas se limpian).

- [ ] **Step 2:** `node --test` → FALLA.
- [ ] **Step 3: Implementar.** Búsquedas recursivas; `caminosSimples` marca al entrar y desmarca al volver; `esCiclico` usa marcas de "en la pila de recursión" y de "ya revisado"; `eliminarVertice` quita los arcos entrantes y descuenta las referencias de sus adyacentes.
- [ ] **Step 4:** `node --test` → PASA. Commit: `feat: grafo en multilista`.

---

### Task 4: Mapa de Ambato

El juego todavía no lo usa.

**Files:**
- Create: `js/motor/Mapa.js`, `tests/mapa.test.js`
- Modify: `js/estructuras/ListaDoble.js` (iterador de datos)

**Interfaces:**
- Consumes: `Grafo`, `ListaDoble`, `ColaPrioridad`.
- Lugares (claves): `ficoa, catedral, montalvo, reloj, mercado, uta, campo`. Calles en este orden: F-C 5, F-M 6, C-R 5, C-K 6, M-R 5, R-U 5, U-G 5, K-G 10 (K = mercado, G = campo).
- `Casilla = { id, lugar: string|null, calle: {origen, destino}|null }`. Ids 0..6 para los lugares en su orden; luego las intermedias calle por calle.
- `Ruta = { numero, lugares: Cola<string>, casillas: ListaDoble<Casilla>, pasos }`, con `casillaEn(pos): Casilla` y `nodoDe(id): NodoDoble<Casilla>|null`.
- `Mapa`: `grafo`, `getRutas(): Cola<Ruta>`, `estaAbierta(ruta)`, `getRutasAbiertas(): Cola<Ruta>`, `cerrarCalle(o, d): boolean`, `abrirCalle(o, d)`, `getCasilla(id): Casilla|null`, `getCasillas(): Cola<Casilla>`, `casillaDeLugar(lugar): number`, `casillaDeCalle(o, d, i): number` (i de 1 a peso−1), `cubre(idDefensa, rango, idObjetivo): boolean`, `casillasCubiertas(idDefensa, rango): Cola<number>` (sin repetidos), `describirUbicacion(id): string` ("en Catedral" / "entre Ficoa y Catedral").
- Numeración fija de rutas: por pasos ascendentes; en empate, la de más lugares primero.

- [ ] **Step 1: Pruebas**

```js
const m = new Mapa();
assert.equal([...m.getCasillas()].length, 46);
assert.deepEqual([...m.getRutas()].map((r) => [...r.lugares].join('-')), [
  'ficoa-catedral-reloj-uta-campo',
  'ficoa-montalvo-reloj-uta-campo',
  'ficoa-catedral-mercado-campo']);
assert.deepEqual([...m.getRutas()].map((r) => r.pasos), [20, 21, 21]);

const ck1 = m.casillaDeCalle('catedral', 'mercado', 1);
assert.equal(m.cubre(ck1, 2, m.casillaDeCalle('ficoa', 'catedral', 4)), true);
assert.equal(m.cubre(ck1, 2, m.casillaDeCalle('catedral', 'reloj', 1)), false);
const cat = m.casillaDeLugar('catedral');
assert.equal(m.cubre(cat, 2, m.casillaDeCalle('catedral', 'reloj', 1)), true);
assert.equal(m.cubre(cat, 2, ck1), true);
assert.equal(m.cubre(cat, 2, m.casillaDeCalle('montalvo', 'reloj', 1)), false);

assert.equal(m.cerrarCalle('ficoa', 'catedral'), true);
assert.deepEqual([...m.getRutasAbiertas()].map((r) => r.numero), [2]);
assert.equal(m.cerrarCalle('uta', 'campo'), false);
assert.equal(m.grafo.sonAdyacentes('uta', 'campo'), true);
assert.equal(m.grafo.getPeso('uta', 'campo'), 5);
m.abrirCalle('ficoa', 'catedral');
assert.deepEqual([...m.getRutas()].map((r) => r.numero), [1, 2, 3]);
assert.equal(m.grafo.esCiclico(), false);
```

- [ ] **Step 2:** `node --test` → FALLA.
- [ ] **Step 3: Implementar.** `cubre` recorre, en cada ruta que contiene la casilla de la defensa, hasta `rango` nodos por `anterior` y por `siguiente`. `cerrarCalle` hace `eliminarArco`, luego `existeCamino('ficoa','campo')` y reinserta si es false. Cada `Mapa` es una instancia propia, sin estado de módulo.
- [ ] **Step 4:** `node --test` → PASA. Commit: `feat: mapa de Ambato sobre el grafo`.

---

### Task 5: El juego pasa a las tres rutas

**Files:**
- Create: `js/ui/Disposicion.js`, `tests/rutas.test.js`, `tests/disposicion.test.js`
- Modify: `js/motor/Juego.js`, `Enemigo.js`, `MazoEnemigos.js`, `Defensa.js`, `js/ui/Render.js`, `Paneles.js`, `js/main.js`, `css/estilos.css`, `index.html`, `tests/bots.js`, `tests/mejoras.test.js`

**Interfaces:**
- `Enemigo(nombre, categoria, vidaBase, velocidadBase, amenaza: 'PLAGA'|'ANIMAL'|'CLIMA')`; `getAmenaza()`, `setRuta(ruta)`, `getRuta()`, `getPasosRestantes()`; `avanzar(limite)` termina en `ruta.pasos`. Amenaza de cada plantilla: tabla 5.4 de la spec. Se elimina `TOTAL_PASOS_CAMINO`.
- `Defensa`: `getCasilla()`, `setCasilla(id)` reemplazan a `getPosicionEnCamino/set…`.
- `Juego`: `mapa`, `getFase(): 'PREPARACION'|'COMBATE'`, `getOleadaPendiente(): Cola<Enemigo>`, `getColaDeRuta(ruta): Cola<Enemigo>`, `getEnemigos(): Generator<Enemigo>` (colas por ruta, en orden), `elegirRuta(amenaza): Ruta`, `peligroDe(ruta): number`, `puntajeCobertura(tipo, id): number` (casillas cubiertas contadas una vez por ruta), `colocarDefensa(tipo, id)`, `moverTope(id)`. Se eliminan `getColaEnemigos`, `HITOS`, `PASOS_ENTRE_HITOS` y `describirUbicacion` (ahora en `Mapa`).
- `Disposicion.js`: `COLS`, `FILAS`, `CELDAS: [col,fila][]` y `RANURAS: [col,fila][]`, ambos indexados por id de casilla.

- [ ] **Step 1: Pruebas del motor** (`m` = `j.mapa`):

```js
const j = new Juego(false);
assert.equal(j.getFase(), 'PREPARACION');
assert.equal(j.getOleadaPendiente().getTamanio(), 3);
assert.equal(j.elegirRuta('PLAGA').numero, 1);
assert.equal(j.elegirRuta('ANIMAL').numero, 1);
j.colocarDefensa(TipoDefensa.PANADERO_PINLLO, j.mapa.casillaDeCalle('catedral', 'reloj', 2));
const [r1, r2, r3] = [...j.mapa.getRutas()];
assert.deepEqual([j.peligroDe(r1), j.peligroDe(r2), j.peligroDe(r3)], [7, 1, 2]);
assert.equal(j.elegirRuta('ANIMAL').numero, 2);
assert.equal(j.elegirRuta('PLAGA').numero, 1);
j.mapa.cerrarCalle('ficoa', 'montalvo');
assert.equal(j.elegirRuta('ANIMAL').numero, 3);
j.mapa.abrirCalle('ficoa', 'montalvo');
j.mapa.cerrarCalle('catedral', 'reloj');
assert.equal(j.elegirRuta('PLAGA').numero, 2);
sembrar(1);
assert.equal(new Set(Array.from({ length: 60 }, () => j.elegirRuta('CLIMA').numero)).size, 3);
assert.equal(j.colocarDefensa(TipoDefensa.PANADERO_PINLLO, 999).ok, false);
```

Más tres pruebas:
- Sin defensas, el primer `avanzarTurno()` deja fase `COMBATE`, pendiente vacía y 3 enemigos repartidos; mover una defensa en combate no cambia la ruta de ningún enemigo.
- Avanzando hasta `huboOleadaNueva()`: fase `PREPARACION`, oleada 2, pendiente con 6, colas vacías, menos vida que 100.
- Ningún enemigo supera la posición del anterior en su cola, comprobado en 200 turnos con semilla 5.

- [ ] **Step 2: Prueba de disposición:** `CELDAS` y `RANURAS` tienen 46 entradas, todas dentro de `COLS`×`FILAS` y sin ninguna celda repetida entre ambas; casillas consecutivas de cada ruta quedan a distancia de Chebyshev 1; `COLS ≤ 16` y `FILAS ≤ 12`.

  Los pasos diagonales son obligatorios: el grafo tiene ciclos de longitud impar (21 y 31), que no caben en una cuadrícula con solo pasos rectos.

- [ ] **Step 3:** `node --test` → FALLA.
- [ ] **Step 4: Implementar el motor.** `avanzarTurno()` en preparación reparte la oleada pendiente (cada enemigo llama a `elegirRuta` en orden de oleada) y juega el turno. Avance y llegadas, ruta por ruta; la fase de disparos usa `mapa.cubre`; prioridad: menos pasos restantes; área: la cola de la ruta del objetivo. La oleada termina con las tres colas vacías.
- [ ] **Step 5: Implementar la interfaz.** `Render.js` toma `COLS`, `FILAS`, `CELDAS` y `RANURAS` de `Disposicion.js`, dibuja el camino por casillas, los 7 lugares con letrero (los dos nuevos reutilizan sprites o un letrero sin sprite) y separa enemigos que comparten casilla. `pasoEnPunto` pasa a `casillaEnPunto(lienzo, x, y): number|null`. `Paneles.js`: una cinta por ruta y la oleada pendiente en preparación; ubicaciones con `describirUbicacion`. `main.js` y los textos que dicen "paso 0–20" usan casillas.
- [ ] **Step 6:** Actualizar `tests/bots.js` (la mejor posición usa `puntajeCobertura`). `node --test` → PASA.
- [ ] **Step 7:** Abrir el juego (`python -m http.server 8000`), jugar 3 oleadas, consola sin errores. Commit: `feat: tres rutas con colas y elección por amenaza`.

---

### Task 6: Preparación y barricadas

**Files:**
- Create: `tests/barricadas.test.js`
- Modify: `js/motor/Juego.js`, `js/main.js`, `js/ui/Render.js`, `js/ui/Paneles.js`, `css/estilos.css`

**Interfaces:**
- `Barricada = { origen, destino, casilla, costo }`
- `Juego`: `ponerBarricada(idCasilla): Resultado`, `quitarBarricada(idCasilla): Resultado`, `getBarricadas(): Cola<Barricada>`, `costoBarricada(): number` (25), `maxBarricadas(): number` (2), `getRutaPrevista(amenaza): Ruta|null` (null para `CLIMA`; no consume azar).

- [ ] **Step 1: Pruebas**

```js
const j = new Juego(false);                       // 110 flores
const en = (o, d) => j.mapa.casillaDeCalle(o, d, 2);
assert.equal(j.ponerBarricada(j.mapa.casillaDeLugar('catedral')).ok, false);
assert.equal(j.ponerBarricada(en('ficoa', 'catedral')).ok, true);
assert.equal(j.jugador.getPuntos(), 85);
assert.equal(j.ponerBarricada(en('uta', 'campo')).ok, false);   // dejaría sin camino
assert.equal(j.ponerBarricada(en('ficoa', 'catedral')).ok, false); // calle ya cerrada
assert.equal(j.jugador.getPuntos(), 85);
assert.equal(j.getRutaPrevista('PLAGA').numero, 2);
assert.equal(j.getRutaPrevista('CLIMA'), null);
assert.equal(j.quitarBarricada(en('ficoa', 'catedral')).ok, true);
assert.equal(j.jugador.getPuntos(), 110);
j.ponerBarricada(en('catedral', 'reloj'));
j.ponerBarricada(en('montalvo', 'reloj'));                      // queda la ruta 3
assert.equal(j.ponerBarricada(en('uta', 'campo')).ok, false);   // máximo 2
assert.equal(j.jugador.getPuntos(), 60);
```

Más: en `COMBATE`, poner y quitar fallan sin cambiar flores; sin flores suficientes falla y `sonAdyacentes` sigue true; al superar la oleada no quedan barricadas, las 3 rutas están abiertas y no hay reembolso.

- [ ] **Step 2:** `node --test` → FALLA. **Step 3:** Implementar sobre `Mapa.cerrarCalle/abrirCalle`.
- [ ] **Step 4:** Interfaz: botón "Barricada" (con costo y usadas/máximo), tocar casilla pone o quita, dibujo de la barricada, panel "Por dónde vendrán" (plaga, animal, clima = "al azar"). En `main.js`, si `huboOleadaNueva()` la partida se pausa.
- [ ] **Step 5:** `node --test` → PASA; probar en navegador. Commit: `feat: fase de preparación y barricadas`.

---

### Task 7: Salón de la Fama

**Files:**
- Create: `js/estructuras/ArbolABB.js`, `js/motor/SalonFama.js`, `tests/abb.test.js`, `tests/salon.test.js`
- Modify: `js/main.js`, `js/ui/Paneles.js`, `index.html`, `css/estilos.css`

**Interfaces:**
- `ArbolABB<T>(comparador)`: `insertar(d)`, `buscar(d): T|null`, `eliminar(d): boolean`, `obtenerMayor()`, `obtenerMenor()` (null si vacío), `inorden()`, `preorden()`, `postorden()` (cada uno `Cola<T>`), `getTamanio()`, `getRaiz(): NodoArbol<T>|null` (mantiene `padre`).
- `Entrada = { nombre, oleada, eliminados, puntaje, orden }`
- `SalonFama(almacen: {getItem, setItem}, hardcore)`: `static MAXIMO = 10`, `static puntaje(oleada, eliminados) = oleada*100 + eliminados`, `registrar(nombre, oleada, eliminados): Entrada`, `darDeBaja(orden): boolean`, `tabla(): Cola<Entrada>` (mayor a menor), `getArbol()`.
- `registroUnico(salon, oleada, eliminados): (nombre) => Entrada|null` (null desde la segunda llamada).
- `Paneles.htmlSalon(salon): string`.
- Comparador: `a.puntaje - b.puntaje || b.orden - a.orden`. Claves: `td-ambato-salon-normal` y `-hardcore`. Se guarda el preorden como JSON.

- [ ] **Step 1: Pruebas del ABB**

```js
const t = new ArbolABB((a, b) => a - b);
for (const n of [50, 30, 70, 20, 40, 60, 80]) t.insertar(n);
assert.deepEqual([...t.preorden()], [50, 30, 20, 40, 70, 60, 80]);
assert.deepEqual([...t.postorden()], [20, 40, 30, 60, 80, 70, 50]);
assert.equal(t.obtenerMayor(), 80);
assert.equal(t.obtenerMenor(), 20);
assert.equal(t.eliminar(20), true);   // hoja
assert.equal(t.eliminar(30), true);   // un hijo
assert.equal(t.eliminar(50), true);   // dos hijos, en la raíz
assert.equal(t.eliminar(99), false);
assert.deepEqual([...t.inorden()], [40, 60, 70, 80]);
assert.equal(t.getTamanio(), 4);
assert.equal(t.getRaiz().padre, null);
```

Además comprobar que todo hijo apunta a su `padre` tras las bajas, y que vaciar el árbol deja raíz y mayor en null.

- [ ] **Step 2: Pruebas del salón** (almacén falso con un `Map`):
  - `puntaje(5, 12) === 512`.
  - Nombres: `'  Ana  '` → `'Ana'`; vacío → `'Anónimo'`; 20 caracteres → 12.
  - Tras 11 registros quedan 10 y falta el menor; en empate la entrada más antigua queda arriba.
  - Recargar desde el mismo almacén reproduce el mismo `preorden`.
  - `darDeBaja` persiste.
  - Almacén con `'{}'`, `'[{"x":1}]'`, `'no-json'`, o que lanza en `getItem`/`setItem` → no lanza; tabla vacía al cargar.
  - `htmlSalon` con nombre `<img src=x>` no contiene `<img src=x>`.
  - `registroUnico`: segunda llamada devuelve null y la tabla tiene 1 entrada.
- [ ] **Step 3:** `node --test` → FALLA. **Step 4:** Implementar estructura y salón.
- [ ] **Step 5:** Interfaz: en fin de partida, campo de nombre (`maxlength="12"`), botón Guardar (y Enter); "Volver al menú" guarda si falta. Tabla en menú (ambos modos) y fin de partida con botón de baja por fila. `Record.js` no cambia. Salir a mitad de partida no registra.
- [ ] **Step 6:** `node --test` → PASA; probar en navegador. Commit: `feat: Salón de la Fama con árbol binario de búsqueda`.

---

### Task 8: Tecnologías (árbol general a binario)

**Files:**
- Create: `js/estructuras/ArbolGeneral.js`, `js/motor/Tecnologias.js`, `tests/tecnologias.test.js`
- Modify: `js/motor/Juego.js`, `Jugador.js`, `js/main.js`, `js/ui/Paneles.js`, `css/estilos.css`

**Interfaces:**
- `NodoGeneral<T>`: `dato`, `hijos: Cola<NodoGeneral<T>>`, `agregarHijo(dato): NodoGeneral<T>`. `transformarABinario(raiz): NodoArbol<T>` (recursiva; izquierdo = primer hijo, derecho = siguiente hermano; `padre` = padre binario).
- `Tecnologias`: `getRaizGeneral()`, `getRaizBinaria()`, `buscar(clave): NodoArbol|null` (recursiva), `padreGeneral(clave): string|null` (sube por `padre` hasta llegar desde un hijo izquierdo), `estaDesbloqueada(clave)`, `puedeDesbloquear(clave)`, `desbloquear(clave): boolean`.
- Datos `{clave, nombre, costo, descripcion}`: `comuna` 0 (desbloqueada); `cosecha` 30 → `abono` 60, `riego` 60; `oficios` 30 → `receta` 60, `feria` 60; `minga` 30 → `madera` 60, `cuadrilla` 60. Nombres y efectos: tabla 6.2 de la spec.
- `Juego`: `tecnologias`, `desbloquearTecnologia(clave): Resultado`, `danioDe(d): number`, `costoPatron(patron): number`, `costoVida(): number`. `Jugador.comprarVida(costo = this.getCostoProximaCompraDeVida())`.
- Efectos: `abono` +1 flor por baja; `riego` `Math.round(costo/2)`, rechazada en Hardcore; `receta` `Math.round(daño*1.1)`; `feria` `Math.round(total*0.75)`; `madera` barricada 15; `cuadrilla` máximo 3.

- [ ] **Step 1: Pruebas**

```js
const t = new Tecnologias();
const raiz = t.getRaizBinaria();
assert.equal(raiz.derecho, null);
assert.equal(raiz.izquierdo.dato.clave, 'cosecha');
assert.equal(raiz.izquierdo.derecho.dato.clave, 'oficios');
assert.equal(raiz.izquierdo.derecho.derecho.dato.clave, 'minga');
assert.equal(raiz.izquierdo.izquierdo.dato.clave, 'abono');
assert.equal(raiz.izquierdo.izquierdo.derecho.dato.clave, 'riego');
assert.equal(t.padreGeneral('riego'), 'cosecha');
assert.equal(t.padreGeneral('minga'), 'comuna');
assert.equal(t.desbloquear('abono'), false);
assert.equal(t.desbloquear('cosecha'), true);
assert.equal(t.desbloquear('cosecha'), false);
assert.equal(t.desbloquear('abono'), true);
assert.equal(t.desbloquear('nada'), false);
```

Más una prueba por efecto con los valores de arriba (usar `j.jugador.ganarPuntos(500)`): Vendedora `danioDe` 49 → 54; patrón de dos municiones `EXPLOSIVA` 16 → 12; primera cura 15 → 8; barricada 25 → 15 y máximo 3; sin flores no se desbloquea ni cobra. Y: tras desbloquear y poner barricadas, `new Juego(false)` tiene 3 rutas abiertas y solo `comuna`.

- [ ] **Step 2:** `node --test` → FALLA. **Step 3:** Implementar; todos los disparos, el daño de área y los paneles usan `danioDe`, `costoPatron` y `costoVida`.
- [ ] **Step 4:** Interfaz: sección "Tecnologías" con botones por nodo (bloqueado, disponible, comprado), disponible en cualquier fase; `riego` oculto en Hardcore.
- [ ] **Step 5:** `node --test` → PASA; probar en navegador. Commit: `feat: árbol de tecnologías transformado a binario`.

---

### Task 9: Visor, balance y entrega

**Files:**
- Create: `js/ui/VisorMapa.js`, `js/ui/VisorArboles.js`, `tests/visor.test.js`, `tests/balance.test.js`
- Modify: `js/ui/Paneles.js`, `js/ui/Render.js`, `js/main.js`, `index.html`, `css/estilos.css`, `README.md`

**Interfaces:**
- `htmlVisorMapa(juego): string`: multilista, matriz, grados, "acíclico/cíclico", rutas con pasos, peligro y abierta/cerrada.
- `htmlArbolBinario(raiz: NodoArbol, texto: (dato) => string, resaltado?): string` y `htmlArbolGeneral(raiz: NodoGeneral, texto, resaltado?): string`.

- [ ] **Step 1: Pruebas del visor:** el HTML del mapa contiene los 7 nombres, `acíclico` y, con una calle cerrada, `cerrada`; los dos visores de árbol contienen las 10 tecnologías y marcan el mismo nodo resaltado.
- [ ] **Step 2:** Implementar y repartir "Estructuras en vivo" en pestañas Mapa, Colas y Árboles. El ABB del salón se dibuja con `htmlArbolBinario` junto a la tabla. Commit: `feat: visor de estructuras`.
- [ ] **Step 3: Balance.** `balance.test.js`: cada una de las 4 medias de `medir()` está a ±2 de `balance-base.json`. Si falla, ajustar solo constantes (`GestorOleadas.CRECIMIENTO_*`, `DIVISOR_VIDA_PUNTOS`, `Jugador.PUNTOS_INICIALES*`, enemigos por oleada) y actualizar los comentarios que las citan. Si no se logra, detenerse e informar las cifras. Commit: `fix: balance con tres rutas`.
- [ ] **Step 4: Recorridos animados** (lo primero que se recorta): botón "Ver recorrido" que resalta cada 500 ms los vértices que entrega `caminosSimples(..., alVisitar)` en el mapa y el `inorden` en el árbol del salón. Se detiene al cambiar de pantalla. Commit: `feat: recorridos animados`.
- [ ] **Step 5:** README: mapa, tabla de usos de la sección 8 de la spec, `node --test`.
- [ ] **Step 6: Verificación final:** `node --test` → todo PASA. En el navegador: una partida completa en cada modo, guardar en el salón, recargar y ver que persiste; consola sin errores; el mapa y los controles se ven a 1366×768. Commit: `docs: README de la nueva entrega`.
