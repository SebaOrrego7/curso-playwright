/* ===== Material para la clase en vivo (solo administrador) =====
   Preguntas para conversar y ejercicios para resolver en conjunto. Son distintos a los de la evaluación. */
const IMP = "import { test, expect } from '@playwright/test';\n\n";
const CLASE = {
  1: {
    intro: 'Primera clase: que el equipo vea un test correr y entienda qué parte del trabajo manual reemplaza.',
    resumen: 'Qué es un test automatizado, cómo se instala Playwright y cómo se traduce un caso de prueba manual a código que se ejecuta solo.',
    claves: ['Leer la estructura de un test: <code>test</code>, <code>page</code> y <code>expect</code>.', 'Pasar un caso manual (pasos y resultado esperado) a un test.', 'Ejecutar los tests y entender el reporte cuando algo falla.'],
    preguntas: [
      { q: '¿Qué caso de prueba manual de tu día a día automatizarías primero, y por qué ese?', g: 'Busca casos repetitivos, estables y de alto valor: login, flujo de compra, regresión de un bug que volvió. Evita lo que cambia cada semana o lo que solo se prueba una vez.' },
      { q: 'Si un test automatizado pasa, ¿significa que la funcionalidad está bien?', g: 'Solo significa que lo que el test verifica está bien. Un test sin aserciones o con aserciones pobres pasa aunque la app esté rota. Por eso cada test termina verificando un resultado visible para el usuario.' },
      { q: '¿Por qué Playwright espera solo y no usamos pausas de 3 segundos?', g: 'Las pausas fijas son lentas cuando la app es rápida y fallan cuando es lenta. Playwright espera a que el elemento esté listo (auto-wait) y las aserciones reintentan hasta el timeout.' }
    ],
    ejercicios: [
      { t: 'Login exitoso, paso a paso', task: '<p>Escriban entre todos un test que inicie sesión con <b>standard_user</b> / <b>secret123</b> y verifique que llegamos al inventario. Pidan a alguien que dicte cada paso como si fuera un caso manual, y tradúzcanlo a código.</p>', app: 'tienda',
        start: IMP + "test('login exitoso', async ({ page }) => {\n  await page.goto('/login');\n\n});",
        sol: IMP + "test('login exitoso', async ({ page }) => {\n  await page.goto('/login');\n  await page.getByLabel('Usuario').fill('standard_user');\n  await page.getByLabel('Contraseña').fill('secret123');\n  await page.getByRole('button', { name: 'Ingresar' }).click();\n  await expect(page).toHaveURL(/inventario/);\n  await expect(page.getByRole('heading', { name: 'Inventario' })).toBeVisible();\n});" },
      { t: 'El caso negativo', task: '<p>Ahora el caso que más bugs encuentra: dejar la contraseña vacía. ¿Qué mensaje debería aparecer? Escriban el test y después cambien el texto esperado a propósito para ver cómo falla.</p>', app: 'tienda',
        start: IMP + "test('login sin contraseña', async ({ page }) => {\n  await page.goto('/login');\n\n});",
        sol: IMP + "test('login sin contraseña', async ({ page }) => {\n  await page.goto('/login');\n  await page.getByLabel('Usuario').fill('standard_user');\n  await page.getByRole('button', { name: 'Ingresar' }).click();\n  await expect(page.getByRole('alert')).toHaveText('La contraseña es obligatoria');\n});" }
    ]
  },
  2: {
    intro: 'Clase de localizadores: usen «Probar la app» y luego «Ver localizador» en el navegador del laboratorio para que el equipo vea qué localizador sugiere cada elemento.',
    resumen: 'Cómo encontrar los elementos de la pantalla de la forma en que los ve un usuario, para que los tests no se rompan con cada cambio de diseño.',
    claves: ['Elegir el localizador correcto: <code>getByRole</code>, <code>getByLabel</code>, <code>getByText</code> y <code>getByTestId</code>.', 'Usar «Ver localizador» para encontrar el mejor localizador de un elemento.', 'Resolver el error «strict mode violation» cuando un localizador encuentra varios elementos.'],
    preguntas: [
      { q: 'Si desarrollo cambia el color o la clase CSS de un botón, ¿qué tests deberían romperse?', g: 'Ninguno, si usamos getByRole o getByLabel. Los tests que dependen de clases CSS se rompen con cambios que el usuario ni nota.' },
      { q: '¿Por qué getByRole va primero en la lista de localizadores?', g: 'Porque busca como lo hace una persona (y un lector de pantalla): un botón que dice "Ingresar". Además, si falla, suele revelar un problema real de accesibilidad.' },
      { q: 'Playwright reclama "strict mode violation". ¿Es un problema del test o de la app?', g: 'Del test: el localizador encontró más de un elemento. Se arregla acotando (filter, un contenedor, exact), no con first(), que esconde el problema.' }
    ],
    ejercicios: [
      { t: 'Leer una tabla', task: '<p>En <code>/productos</code> verifiquen que el <b>Monitor 24 pulgadas</b> tiene stock <b>3</b>, sin depender del orden de las filas. Discutan: ¿qué pasa si mañana agregan un producto arriba?</p>', app: 'buscador',
        start: IMP + "test('stock del monitor', async ({ page }) => {\n  await page.goto('/productos');\n\n});",
        sol: IMP + "test('stock del monitor', async ({ page }) => {\n  await page.goto('/productos');\n  const fila = page.getByRole('row').filter({ hasText: 'Monitor 24 pulgadas' });\n  await expect(fila.getByRole('cell').nth(2)).toHaveText('3');\n});" },
      { t: 'Contar sin contar a mano', task: '<p>Verifiquen que el inventario muestra exactamente <b>4</b> productos y que la <b>Botella térmica</b> cuesta <b>$12.990</b>.</p>', app: 'tienda',
        start: IMP + "test('inventario completo', async ({ page }) => {\n  await page.goto('/inventario');\n\n});",
        sol: IMP + "test('inventario completo', async ({ page }) => {\n  await page.goto('/inventario');\n  await expect(page.getByRole('listitem')).toHaveCount(4);\n  const botella = page.getByRole('listitem').filter({ hasText: 'Botella térmica' });\n  await expect(botella).toContainText('$12.990');\n});" }
    ]
  },
  3: {
    intro: 'Clase de acciones y aserciones: el foco es que cada test termine verificando algo que vería el usuario.',
    resumen: 'Las acciones que hace un usuario (escribir, hacer clic, elegir) y las aserciones que verifican el resultado, sin pausas fijas.',
    claves: ['Usar <code>fill</code>, <code>click</code>, <code>selectOption</code> y <code>check</code>.', 'Verificar con <code>expect</code>: texto, visibilidad, URL y cantidad.', 'Entender las esperas automáticas y por qué cada acción lleva <code>await</code>.'],
    preguntas: [
      { q: '¿Qué diferencia hay entre toHaveText y toContainText? Den un ejemplo donde elegir mal oculte un bug.', g: 'toHaveText exige el texto completo. Si el total muestra "Total: $0" y verificamos con toContainText("Total"), el test pasa aunque el monto esté mal.' },
      { q: '¿Por qué olvidar un await es tan peligroso?', g: 'El test sigue sin esperar la acción y puede terminar en verde sin haber verificado nada. Es el error más común al empezar.' },
      { q: 'La app muestra un spinner de 2 segundos. ¿Necesitamos esperar algo a mano?', g: 'No: la aserción del resultado espera sola. Si se quiere ser explícito, se verifica que el spinner desaparece con toBeHidden.' }
    ],
    ejercicios: [
      { t: 'La lista de tareas de Bart', task: '<p>Agreguen la tarea <b>Copiar 100 veces la plana</b>, verifiquen que hay <b>3 pendientes</b>, márquenla como completada y verifiquen que quedan <b>2</b>.</p>', app: 'tareas',
        start: IMP + "test('agregar y completar tarea', async ({ page }) => {\n  await page.goto('/tareas');\n\n});",
        sol: IMP + "test('agregar y completar tarea', async ({ page }) => {\n  await page.goto('/tareas');\n  await page.getByLabel('Nueva tarea').fill('Copiar 100 veces la plana');\n  await page.getByRole('button', { name: 'Agregar' }).click();\n  await expect(page.getByTestId('pendientes')).toHaveText('3 pendientes');\n  await page.getByLabel('Completar Copiar 100 veces la plana').check();\n  await expect(page.getByTestId('pendientes')).toHaveText('2 pendientes');\n});" },
      { t: 'Buscar con Enter', task: '<p>Busquen <b>teclado</b> presionando Enter y verifiquen que aparecen <b>2 productos</b>. Pregunten al grupo: ¿por qué no hace falta esperar a que termine de cargar?</p>', app: 'buscador',
        start: IMP + "test('buscar teclados', async ({ page }) => {\n  await page.goto('/productos');\n\n});",
        sol: IMP + "test('buscar teclados', async ({ page }) => {\n  await page.goto('/productos');\n  const buscar = page.getByLabel('Buscar productos');\n  await buscar.fill('teclado');\n  await buscar.press('Enter');\n  await expect(page.getByTestId('resultados')).toHaveText('2 productos');\n});" }
    ]
  },
  4: {
    intro: 'Clase de organización: el objetivo es que el equipo vea por qué una suite ordenada se mantiene sola.',
    resumen: 'Cómo ordenar una suite para que crezca sin volverse inmanejable: hooks, Page Objects y configuración.',
    claves: ['Agrupar tests con <code>describe</code> y preparar datos con <code>beforeEach</code>.', 'Crear Page Objects para no repetir localizadores.', 'Escribir tests independientes que corren en cualquier orden.'],
    preguntas: [
      { q: 'Si mañana cambia el texto del botón "Ingresar", ¿cuántos archivos tendríamos que tocar?', g: 'Con un Page Object, uno solo. Sin él, todos los tests que inician sesión.' },
      { q: '¿Por qué cada test debe poder correr solo y en cualquier orden?', g: 'Porque se ejecutan en paralelo y en otro orden. Si un test depende de lo que dejó otro, falla de forma intermitente y nadie confía en la suite.' },
      { q: '¿Un Page Object debería tener expect adentro?', g: 'En general no: el page sabe cómo hacer las cosas, el test decide qué verificar. Así el mismo page sirve para casos positivos y negativos.' }
    ],
    ejercicios: [
      { t: 'Del copiar y pegar a beforeEach', task: '<p>Armen un <code>describe</code> con un <code>beforeEach</code> que inicie sesión, y dos tests: uno agrega la <b>Mochila urbana</b> (contador en 1) y otro cierra sesión (vuelve al login).</p>', app: 'tienda',
        start: IMP + "test.describe('tienda con sesión iniciada', () => {\n\n});",
        sol: IMP + "test.describe('tienda con sesión iniciada', () => {\n  test.beforeEach(async ({ page }) => {\n    await page.goto('/login');\n    await page.getByLabel('Usuario').fill('standard_user');\n    await page.getByLabel('Contraseña').fill('secret123');\n    await page.getByRole('button', { name: 'Ingresar' }).click();\n    await expect(page).toHaveURL(/inventario/);\n  });\n\n  test('agregar mochila', async ({ page }) => {\n    const mochila = page.getByRole('listitem').filter({ hasText: 'Mochila urbana' });\n    await mochila.getByRole('button', { name: 'Agregar al carro' }).click();\n    await expect(page.getByTestId('cart-count')).toHaveText('1');\n  });\n\n  test('cerrar sesión', async ({ page }) => {\n    await page.getByRole('button', { name: 'Cerrar sesión' }).click();\n    await expect(page).toHaveURL(/login/);\n  });\n});" },
      { t: 'Nuestro primer Page Object', task: '<p>Creen la clase <code>LoginPage</code> con los localizadores y un método <code>ingresar(usuario, clave)</code>. Úsenla en un test. Discutan qué ganamos y qué cuesta.</p>', app: 'tienda',
        start: IMP + "class LoginPage {\n  constructor(page) {\n    this.page = page;\n  }\n}\n\ntest('login con page object', async ({ page }) => {\n\n});",
        sol: IMP + "class LoginPage {\n  constructor(page) {\n    this.page = page;\n    this.usuario = page.getByLabel('Usuario');\n    this.clave = page.getByLabel('Contraseña');\n    this.boton = page.getByRole('button', { name: 'Ingresar' });\n  }\n  async abrir() {\n    await this.page.goto('/login');\n  }\n  async ingresar(usuario, clave) {\n    await this.usuario.fill(usuario);\n    await this.clave.fill(clave);\n    await this.boton.click();\n  }\n}\n\ntest('login con page object', async ({ page }) => {\n  const login = new LoginPage(page);\n  await login.abrir();\n  await login.ingresar('standard_user', 'secret123');\n  await expect(page).toHaveURL(/inventario/);\n});" }
    ]
  },
  5: {
    intro: 'Clase de IA: la idea es que el equipo use la IA como copiloto y aprenda a revisar lo que genera.',
    resumen: 'Cómo usar la IA como copiloto para generar, revisar y reparar tests, y los agentes de Playwright que planifican, generan y arreglan tests.',
    claves: ['Darle a la IA el contexto justo para que genere un buen test.', 'Revisar con criterio de QA lo que genera antes de aceptarlo.', 'Saber qué datos nunca se pegan en una IA externa.'],
    preguntas: [
      { q: '¿Qué datos de nuestro trabajo nunca deberíamos pegar en una IA externa?', g: 'Credenciales, datos de clientes, código o URLs internas que la política de la empresa no permita compartir. Ante la duda, anonimizar.' },
      { q: 'La IA generó un test que pasa en verde. ¿Qué revisan antes de aceptarlo?', g: 'Que verifique lo que pide el caso, que use localizadores estables, que no tenga pausas fijas ni first() de más, y que falle si la funcionalidad se rompe.' },
      { q: '¿En qué tareas de QA la IA ahorra más tiempo? ¿En cuáles puede hacer daño?', g: 'Ahorra en borradores, datos de prueba, explicar errores y refactorizar. Hace daño si se acepta código sin leerlo o si inventa funcionalidades que no existen.' }
    ],
    ejercicios: [
      { t: 'Revisar el código que generó la IA', task: '<p>Este test lo escribió una IA y pasa en verde. Encuentren juntos todo lo que lo hace frágil (selectores CSS, pausas fijas, sin verificación final) y reescríbanlo.</p>', app: 'tienda',
        start: IMP + "test('login', async ({ page }) => {\n  await page.goto('/login');\n  await page.locator('#u').fill('standard_user');\n  await page.locator('#p').fill('secret123');\n  await page.locator('.btn-x7f2').click();\n  await page.waitForTimeout(3000);\n});",
        sol: IMP + "test('login', async ({ page }) => {\n  await page.goto('/login');\n  await page.getByLabel('Usuario').fill('standard_user');\n  await page.getByLabel('Contraseña').fill('secret123');\n  await page.getByRole('button', { name: 'Ingresar' }).click();\n  await expect(page).toHaveURL(/inventario/);\n});" },
      { t: 'Escribir el prompt en conjunto', task: '<p>Redacten entre todos un prompt para pedirle a la IA los steps del escenario «Tony Stark se registra desde Estados Unidos». Comparen con la propuesta.</p>',
        sol: 'Actúa como QA automatizador. Usamos Cucumber.js + Playwright con un World (this.page y pages en this).\nEscribe los steps en JavaScript para este escenario, usando function (no flechas) y localizadores getByRole/getByLabel:\n\nScenario: Registro desde Estados Unidos\n  Given abro la página de registro\n  When me registro como "Tony Stark" con el correo "tony.stark@starkindustries.com" desde "Estados Unidos"\n  Then veo el mensaje "Cuenta creada para Tony Stark"\n\nCampos de la pantalla: Nombre completo, Correo, Confirmar correo, País (select), casilla de términos, botón Crear cuenta.\nNo inventes campos que no aparezcan en la lista. Explica en una línea cada step.' }
    ]
  },
  6: {
    intro: 'Clase final: conecten el curso con su repositorio real. Si pueden, proyecten un feature del equipo y compárenlo con los ejemplos.',
    resumen: 'El proyecto final con la estructura del equipo: Cucumber con Playwright, features en Gherkin, steps, Page Objects y World.',
    claves: ['Escribir features y escenarios en Gherkin.', 'Conectar cada paso con su step definition.', 'Usar el World para compartir la página entre pasos y escenarios.'],
    preguntas: [
      { q: '¿Quién debería poder leer un .feature y entenderlo sin saber programar?', g: 'Producto, negocio y QA manual. Si el feature habla de clics y selectores, perdió su valor: debe describir comportamiento.' },
      { q: '¿Qué diferencia hay entre un step reutilizable y uno que solo sirve una vez?', g: 'El reutilizable usa parámetros ({string}, {int}) y describe una intención ("agrego {string} al carro"), no un detalle de pantalla.' },
      { q: '¿Por qué el World crea un objeto nuevo por escenario?', g: 'Para que cada escenario parta limpio: su propio navegador, página y pages. Si compartieran estado, un escenario podría romper al siguiente.' }
    ],
    ejercicios: [
      { t: 'Escribir el feature en la pizarra', task: '<p>Escriban juntos el feature de <b>Finalizar compra</b> en la tienda: un Background con el login y dos escenarios (compra exitosa y carro vacío). Palabras clave en inglés, texto en español.</p>',
        sol: 'Feature: Finalizar compra\n\n  Background:\n    Given inicio sesión como "standard_user"\n\n  Scenario: Compra exitosa\n    Given agrego "Gorro de lana" al carro\n    When finalizo la compra\n    Then veo el mensaje "¡Gracias por tu compra!"\n\n  Scenario: Carro vacío\n    When abro el carro\n    Then veo el mensaje "Tu carro está vacío"' },
      { t: 'Del feature a los steps', task: '<p>Ahora escriban el step <code>agrego {string} al carro</code> usando el World y la page de inventario. ¿Qué pasa si usamos una función flecha?</p>',
        sol: "const { When } = require('@cucumber/cucumber');\n\nWhen('agrego {string} al carro', async function (producto) {\n  await this.inventario.agregar(producto);\n});\n\n// En pages/InventarioPage.js\nasync agregar(nombre) {\n  const tarjeta = this.page.getByRole('listitem').filter({ hasText: nombre });\n  await tarjeta.getByRole('button', { name: 'Agregar al carro' }).click();\n}\n\n// Con una función flecha, this no es el World: this.inventario sería undefined." }
    ]
  }
};

/* ===== El tema de la clase: lo que el administrador explica antes de los laboratorios =====
   t: título de la parte; b: explicación con ejemplos (el código se escribe en JS y se muestra en el lenguaje elegido). */
CLASE[1].tema = [
  { t: 'Del caso manual al test automatizado', b: `<p>Un test automatizado es un caso de prueba manual escrito para que lo ejecute el computador. Tiene lo mismo que ya conocen: precondición, pasos y resultado esperado. La diferencia es que se ejecuta igual cada vez, en segundos, y a cualquier hora.</p>
<table class="cmp"><thead><tr><th>Caso manual</th><th>Test con Playwright</th></tr></thead><tbody>
<tr><td>1. Abrir la página de login</td><td><code>await page.goto('/login')</code></td></tr>
<tr><td>2. Escribir el usuario</td><td><code>await page.getByLabel('Usuario').fill('standard_user')</code></td></tr>
<tr><td>3. Hacer clic en «Ingresar»</td><td><code>await page.getByRole('button', { name: 'Ingresar' }).click()</code></td></tr>
<tr><td>Resultado esperado: se ve el inventario</td><td><code>await expect(page).toHaveURL(/inventario/)</code></td></tr></tbody></table>
<p>Lo que conviene automatizar primero: lo repetitivo, lo estable y lo que más duele si se rompe (login, compra, regresiones).</p>` },
  { t: 'Qué es Playwright y cómo se instala', b: `<p>Playwright es una herramienta de Microsoft que abre un navegador real (Chromium, Firefox o WebKit) y lo maneja como lo haría una persona. Se instala en un proyecto con un solo comando:</p>
<pre><code>npm init playwright@latest
npx playwright test          # ejecuta todos los tests
npx playwright test --ui     # abre la interfaz para verlos paso a paso
npx playwright show-report   # abre el reporte HTML</code></pre>
<p>El instalador crea la carpeta <code>tests/</code>, el archivo de configuración y un test de ejemplo para partir.</p>` },
  { t: 'Anatomía de un test', b: `<p>Todo test tiene la misma forma. Léanlo en voz alta como si fuera un caso manual:</p>
<pre><code>import { test, expect } from '@playwright/test';

test('login con usuario válido', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Usuario').fill('standard_user');
  await page.getByLabel('Contraseña').fill('secret123');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/inventario/);
});</code></pre>
<ul><li><code>test('nombre', ...)</code>: el nombre es el título del caso y aparece en el reporte.</li>
<li><code>page</code>: una pestaña nueva y limpia para este test.</li>
<li><code>expect</code>: el resultado esperado. Sin <code>expect</code>, el test no verifica nada.</li></ul>` },
  { t: 'async y await: esperar a que cada paso termine', b: `<p>Cada acción en el navegador toma tiempo. <code>await</code> le dice al test «espera a que este paso termine antes de seguir». Por eso casi todas las líneas empiezan con <code>await</code>, y la función del test lleva <code>async</code>.</p>
<pre><code>// ✗ Sin await: el clic se lanza y el test sigue sin esperar
page.getByRole('button', { name: 'Ingresar' }).click();

// ✓ Con await: el test espera a que el clic ocurra
await page.getByRole('button', { name: 'Ingresar' }).click();</code></pre>
<p>Olvidar un <code>await</code> es el error más común al empezar: el test puede pasar en verde sin haber hecho lo que creemos.</p>` },
  { t: 'Leer el resultado: verde, rojo y por qué', b: `<p>Cuando un test falla, Playwright dice qué esperaba, qué encontró y en qué línea. Ejemplo:</p>
<pre><code>Error: expect(page).toHaveURL(expected) failed
Expected pattern: /inventario/
Received string:  "https://demo.qa-lab.cl/login"
  at prueba.spec.ts:8</code></pre>
<p>Se lee así: esperábamos llegar al inventario, pero seguimos en el login. Lo siguiente es revisar si la contraseña estaba bien o si el botón de verdad se presionó. Con <b>Codegen</b> (<code>npx playwright codegen</code>) pueden grabar lo que hacen en el navegador y ver el código que genera, para aprender cómo se escribe cada paso.</p>` }
];
CLASE[2].tema = [
  { t: 'Por qué importa cómo encontramos un elemento', b: `<p>Un test se rompe con mucha más frecuencia por un localizador frágil que por un bug real. Si buscamos un botón por su clase CSS o por su posición en la página, cualquier cambio de diseño rompe el test aunque la app funcione bien.</p>
<pre><code>// ✗ Frágil: depende del diseño
page.locator('div.form > button.btn-primary:nth-child(3)');

// ✓ Robusto: lo encuentra como lo encuentra un usuario
page.getByRole('button', { name: 'Ingresar' });</code></pre>
<p>La regla: buscar los elementos como los ve y los nombra una persona.</p>` },
  { t: 'getByRole: el primero de la lista', b: `<p><code>getByRole</code> busca por el tipo de elemento (botón, enlace, encabezado, casilla) y su nombre visible. Es el mismo criterio que usan los lectores de pantalla, así que además ayuda a revisar la accesibilidad.</p>
<pre><code>await page.getByRole('button', { name: 'Agregar al carrito' }).click();
await page.getByRole('link', { name: 'Inventario' }).click();
await expect(page.getByRole('heading', { name: 'Tu carrito' })).toBeVisible();
await page.getByRole('checkbox', { name: 'Recordarme' }).check();</code></pre>` },
  { t: 'getByLabel, getByText, getByPlaceholder y getByTestId', b: `<ul><li><b>getByLabel</b>: campos de formulario por su etiqueta. <code>page.getByLabel('Correo')</code></li>
<li><b>getByText</b>: textos que no son botones ni enlaces. <code>page.getByText('Pedido confirmado')</code></li>
<li><b>getByPlaceholder</b>: campos sin etiqueta, por el texto gris de ayuda. <code>page.getByPlaceholder('Buscar producto')</code></li>
<li><b>getByTestId</b>: cuando nada de lo anterior sirve, desarrollo agrega <code>data-testid</code>. <code>page.getByTestId('total-carrito')</code></li></ul>
<p>Orden recomendado: getByRole › getByLabel › getByText › getByTestId. CSS y XPath quedan como último recurso.</p>` },
  { t: 'Cuando hay varios iguales: filtrar y acotar', b: `<p>Si un localizador encuentra varios elementos y queremos hacer clic, Playwright se detiene con <b>strict mode violation</b>. No es un bug de la app: el test tiene que decir cuál quiere.</p>
<pre><code>// Hay un botón «Agregar» por producto: acotamos a la tarjeta de la mochila
const tarjeta = page.getByRole('listitem').filter({ hasText: 'Mochila urbana' });
await tarjeta.getByRole('button', { name: 'Agregar' }).click();

// Para contar no hace falta elegir uno
await expect(page.getByRole('listitem')).toHaveCount(6);</code></pre>` },
  { t: 'Herramientas para encontrar el localizador', b: `<p>No hay que adivinar. En el laboratorio del curso usen <b>«Probar la app»</b> y luego <b>«Ver localizador»</b>: al tocar un elemento se muestra el localizador sugerido y cuántos elementos encuentra. En su proyecto real, lo mismo se hace con:</p>
<pre><code>npx playwright codegen https://su-app.com   # graba y sugiere localizadores
npx playwright test --ui                    # botón «Pick locator»</code></pre>
<p>Un buen localizador encuentra <b>exactamente 1</b> elemento y se entiende sin ver el HTML.</p>` }
];
CLASE[3].tema = [
  { t: 'Las acciones: lo que hace el usuario', b: `<p>Cada paso de un caso manual se convierte en una acción sobre un localizador:</p>
<pre><code>await page.getByLabel('Nombre').fill('Tony Stark');          // escribir
await page.getByRole('button', { name: 'Guardar' }).click();  // clic
await page.getByLabel('País').selectOption('Chile');          // elegir en una lista
await page.getByRole('checkbox', { name: 'Acepto' }).check(); // marcar
await page.getByLabel('Buscar').press('Enter');               // tecla</code></pre>
<p><code>fill</code> borra lo que había antes de escribir, igual que seleccionar todo y escribir encima.</p>` },
  { t: 'Las aserciones: el resultado esperado', b: `<p>Un test sin aserciones solo demuestra que la página no explotó. <code>expect</code> es el «resultado esperado» del caso manual:</p>
<pre><code>await expect(page).toHaveURL(/carrito/);
await expect(page.getByRole('heading', { name: 'Tu carrito' })).toBeVisible();
await expect(page.getByTestId('total')).toHaveText('$59.990');
await expect(page.getByRole('listitem')).toHaveCount(2);
await expect(page.getByRole('button', { name: 'Pagar' })).toBeEnabled();</code></pre>
<p>Elijan la aserción más precisa: <code>toHaveText</code> compara el texto completo y <code>toContainText</code> solo una parte. Elegir mal puede ocultar un bug.</p>` },
  { t: 'Esperas automáticas: nada de pausas fijas', b: `<p>Playwright espera solo: antes de hacer clic comprueba que el elemento exista, se vea, esté habilitado y no se mueva. Las aserciones reintentan hasta 5 segundos.</p>
<pre><code>// ✗ Pausa fija: lenta si la app es rápida, insuficiente si es lenta
await page.waitForTimeout(3000);

// ✓ Espera a que aparezca lo que importa
await expect(page.getByText('Pedido confirmado')).toBeVisible();</code></pre>
<p>Si la app muestra un spinner de 2 segundos, no hay que hacer nada especial: la aserción espera a que aparezca el resultado.</p>` },
  { t: 'expect.soft: revisar varias cosas sin cortar el test', b: `<p>Un <code>expect</code> normal detiene el test en el primer error. <code>expect.soft</code> anota el error y sigue, útil para revisar varios campos de una misma pantalla:</p>
<pre><code>await expect.soft(page.getByTestId('nombre')).toHaveText('Kylian Mbappé');
await expect.soft(page.getByTestId('pais')).toHaveText('Francia');
await expect.soft(page.getByTestId('correo')).toHaveText('kylian@x.com');</code></pre>
<p>Al final el test falla igual si alguna no se cumplió, pero el reporte muestra todas las diferencias de una vez.</p>` },
  { t: 'Un test completo, de principio a fin', b: `<p>Juntando todo, un caso de compra queda así. Léanlo como un caso manual:</p>
<pre><code>test('comprar una mochila', async ({ page }) => {
  await page.goto('/inventario');
  const mochila = page.getByRole('listitem').filter({ hasText: 'Mochila urbana' });
  await mochila.getByRole('button', { name: 'Agregar' }).click();
  await page.getByRole('link', { name: 'Carrito' }).click();
  await expect(page.getByRole('listitem')).toHaveCount(1);
  await expect(page.getByText('Mochila urbana')).toBeVisible();
});</code></pre>` }
];
CLASE[4].tema = [
  { t: 'El problema: copiar y pegar', b: `<p>Con 5 tests todo funciona. Con 200, si cada test repite el login y los localizadores, un cambio en la pantalla obliga a tocar 200 archivos. Organizar la suite es lo que permite que crezca sin volverse inmanejable.</p>
<pre><code>// Este bloque repetido en cada test es una señal de alerta
await page.goto('/login');
await page.getByLabel('Usuario').fill('standard_user');
await page.getByLabel('Contraseña').fill('secret123');
await page.getByRole('button', { name: 'Ingresar' }).click();</code></pre>` },
  { t: 'describe y beforeEach', b: `<p><code>test.describe</code> agrupa tests de una misma funcionalidad y <code>beforeEach</code> ejecuta la preparación antes de cada uno:</p>
<pre><code>test.describe('Carrito', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/inventario');
  });

  test('agregar un producto', async ({ page }) => { /* ... */ });
  test('quitar un producto', async ({ page }) => { /* ... */ });
});</code></pre>
<p>En <code>beforeEach</code> va la precondición, nunca la verificación del caso.</p>` },
  { t: 'Page Objects: cada pantalla en un solo lugar', b: `<p>Un Page Object es una clase que guarda los localizadores y acciones de una pantalla. Si la pantalla cambia, se arregla en un solo archivo.</p>
<pre><code>export class LoginPage {
  constructor(page) {
    this.page = page;
    this.usuario = page.getByLabel('Usuario');
    this.clave = page.getByLabel('Contraseña');
    this.ingresar = page.getByRole('button', { name: 'Ingresar' });
  }
  async login(u, c) {
    await this.page.goto('/login');
    await this.usuario.fill(u);
    await this.clave.fill(c);
    await this.ingresar.click();
  }
}

// En el test:
await new LoginPage(page).login('standard_user', 'secret123');</code></pre>` },
  { t: 'Tests independientes', b: `<p>Cada test debe poder correr solo, en cualquier orden y en paralelo. Playwright le da a cada test un navegador limpio, así que un test nunca debe depender de lo que dejó el anterior.</p>
<pre><code>// ✗ Depende del test anterior que agregó la mochila
test('pagar', async ({ page }) => { await page.goto('/carrito'); /* ... */ });

// ✓ Prepara lo que necesita
test('pagar', async ({ page }) => {
  await agregarAlCarrito(page, 'Mochila urbana');
  await page.goto('/carrito');
});</code></pre>` },
  { t: 'La configuración: playwright.config', b: `<p>Lo que comparten todos los tests va en el archivo de configuración: la URL base, los navegadores, los reintentos y qué guardar cuando algo falla.</p>
<pre><code>export default defineConfig({
  use: {
    baseURL: 'https://demo.qa-lab.cl',
    screenshot: 'only-on-failure',
    trace: 'on-first-retry',
  },
  retries: 1,
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});</code></pre>
<p>Con <code>baseURL</code>, los tests escriben <code>page.goto('/login')</code> en vez de la URL completa.</p>` }
];
CLASE[5].tema = [
  { t: 'La IA como copiloto, no como piloto', b: `<p>La IA escribe tests rápido, pero no sabe qué es importante para el negocio ni si el resultado esperado es correcto. El criterio de QA sigue siendo nuestro: la IA propone y nosotros revisamos.</p>
<ul><li>Sirve mucho para: borradores de tests, sugerir casos borde, explicar errores, pasar casos manuales a código.</li>
<li>Hay que cuidarla en: aserciones débiles, localizadores frágiles, y «arreglos» que cambian el resultado esperado para que pase.</li></ul>` },
  { t: 'Un buen prompt para generar un test', b: `<p>La calidad de lo que devuelve depende del contexto que le damos. Un prompt útil tiene el caso, los datos y las reglas del equipo:</p>
<pre><code>Escribe un test de Playwright en TypeScript para este caso:
- Ir a /login, ingresar standard_user / secret123
- Verificar que se ve el inventario con 6 productos
Reglas: usa getByRole o getByLabel, nada de CSS ni waitForTimeout,
y termina con expect que verifiquen lo que ve el usuario.</code></pre>` },
  { t: 'Revisar lo que generó la IA', b: `<p>Antes de aceptar un test generado, revisen con esta lista:</p>
<ul><li>¿Tiene <code>expect</code> que verifiquen el resultado del caso, o solo hace clics?</li>
<li>¿Los localizadores son por rol, etiqueta o texto?</li>
<li>¿Usa pausas fijas (<code>waitForTimeout</code>)?</li>
<li>¿Falla si la funcionalidad se rompe? Pruébenlo cambiando el valor esperado.</li></ul>
<pre><code>// Generado por IA: pasa en verde, pero no verifica nada
await page.locator('.btn').click();
await page.waitForTimeout(2000);</code></pre>` },
  { t: 'Los agentes de Playwright', b: `<p>Playwright trae agentes de IA que trabajan sobre el navegador real:</p>
<ul><li><b>Planner</b>: explora la app y escribe un plan de pruebas en Markdown.</li>
<li><b>Generator</b>: convierte ese plan en tests de Playwright.</li>
<li><b>Healer</b>: ejecuta los tests que fallan e intenta repararlos.</li></ul>
<pre><code>npx playwright init-agents --loop=vscode</code></pre>
<p>Ojo con el healer: si «arregla» un test cambiando el texto esperado, puede estar escondiendo un bug real. Siempre se revisa el cambio.</p>` },
  { t: 'Qué nunca pegar en una IA externa', b: `<ul><li>Contraseñas, tokens, llaves de API o archivos <code>.env</code>.</li>
<li>Datos reales de clientes: nombres, RUT, correos, tarjetas.</li>
<li>Código o documentos que la empresa marcó como confidenciales.</li></ul>
<p>Si hace falta un ejemplo, usen datos de prueba como los del curso (Tony Stark, standard_user). Y revisen la política de su empresa sobre qué herramientas de IA están permitidas.</p>` }
];
CLASE[6].tema = [
  { t: 'BDD: escribir el comportamiento en lenguaje de negocio', b: `<p>Con Cucumber, los casos se escriben en <b>Gherkin</b>: frases que entiende cualquier persona del equipo, aunque no programe. Luego cada frase se conecta con código de Playwright.</p>
<pre><code class="gherkin">Feature: Inicio de sesión

  Scenario: Login con usuario válido
    Given que estoy en la página de login
    When ingreso con "standard_user" y "secret123"
    Then veo el inventario</code></pre>
<p>En el equipo las palabras clave van en inglés (Feature, Given, When, Then) y el texto en español.</p>` },
  { t: 'La estructura del proyecto', b: `<p>Es la misma estructura que usamos en el equipo. Cada archivo tiene una sola responsabilidad:</p>
<pre class="tree">proyecto/
├── cucumber.js                 configuración: dónde están features y steps
├── features/
│   ├── login.feature           QUÉ se prueba, en Gherkin
│   ├── step_definitions/
│   │   └── login.steps.js      CÓMO se ejecuta cada línea del feature
│   └── support/
│       └── world.js            World y hooks: abre y cierra el navegador
└── pages/
    └── LoginPage.js            localizadores y acciones de la pantalla</pre>` },
  { t: 'Steps: de la frase al código', b: `<p>Cada paso del feature busca una step definition con el mismo texto. Lo que va entre comillas llega como parámetro:</p>
<pre><code>Given('que estoy en la página de login', async function () {
  await this.loginPage.abrir();
});

When('ingreso con {string} y {string}', async function (usuario, clave) {
  await this.loginPage.login(usuario, clave);
});

Then('veo el inventario', async function () {
  await expect(this.page).toHaveURL(/inventario/);
});</code></pre>
<p>Un step bien escrito se reutiliza en muchos escenarios.</p>` },
  { t: 'El World y los hooks', b: `<p>El <b>World</b> es un objeto nuevo para cada escenario: guarda la página y los Page Objects, y es el <code>this</code> de los steps. Los hooks abren y cierran el navegador:</p>
<pre><code>Before(async function () {
  this.browser = await chromium.launch();
  this.page = await this.browser.newPage();
  this.loginPage = new LoginPage(this.page);
});

After(async function () {
  await this.browser.close();
});</code></pre>
<p>Como cada escenario tiene su propio World, ninguno arrastra datos del anterior.</p>` },
  { t: 'Scenario Outline y Background', b: `<p><b>Background</b> evita repetir la precondición en cada escenario. <b>Scenario Outline</b> ejecuta el mismo escenario con varios datos:</p>
<pre><code class="gherkin">Background:
  Given que estoy en la página de login

Scenario Outline: Login con datos inválidos
  When ingreso con "&lt;usuario&gt;" y "&lt;clave&gt;"
  Then veo el error "&lt;mensaje&gt;"

  Examples:
    | usuario       | clave     | mensaje                      |
    |               | secret123 | El usuario es obligatorio    |
    | standard_user |           | La contraseña es obligatoria |</code></pre>` }
];
