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

/* ===== La historia de la clase: un caso de la Tienda Andes contado de principio a fin =====
   Distinto al modo Estudio: aquí se cuenta qué pasó, por qué importa y qué decidió el equipo; la sintaxis en detalle queda en Estudio.
   Personajes fijos de la temporada: Camila (QA del equipo), Diego (desarrollador) y Paula (dueña del producto).
   t: título del capítulo; b: lo que se cuenta; p: pregunta para el grupo. El código se escribe en JS y se muestra en el lenguaje elegido. */
CLASE[1].historia = { titulo: 'El viernes que se cayó el login', tema: [
  { t: 'Viernes, 18:40', b: `<p>Es el último día antes del Cyber. Diego sube un cambio pequeño en el formulario de login: renombró un campo para que el código quedara «más ordenado». Nadie lo prueba porque «fue solo un nombre».</p>
<p>A las 19:10 empiezan a llegar reclamos: nadie puede entrar a la Tienda Andes. Paula llama a Camila, que ya iba camino a su casa.</p>`, p: '¿Les ha pasado algo parecido? ¿Qué cambio «pequeño» les rompió algo grande?' },
  { t: 'Lo que Camila hacía a mano', b: `<p>Camila tiene un caso manual de login que ejecuta antes de cada salida a producción. Tarda 3 minutos y lo hace bien, pero ese viernes nadie le avisó que había salida.</p>
<p>El problema no era el caso de prueba, era que dependía de que una persona se acordara de ejecutarlo.</p>`, p: '¿Cuántas veces a la semana ejecutan ustedes el mismo caso a mano?' },
  { t: 'El mismo caso, escrito para el computador', b: `<p>El lunes Camila toma su caso manual y lo escribe con Playwright. Son los mismos pasos que ya conocía, ahora escritos para que los ejecute el computador:</p>
<pre><code>test('login con usuario válido', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Usuario').fill('standard_user');
  await page.getByLabel('Contraseña').fill('secret123');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/inventario/);
});</code></pre>
<p>Lo deja corriendo automáticamente en cada cambio de Diego. Ya no depende de que alguien se acuerde.</p>`, p: 'Si tuvieran que elegir un solo caso para automatizar mañana, ¿cuál sería y por qué?' },
  { t: 'El test que pasaba sin probar nada', b: `<p>La primera versión de Camila no tenía la última línea, la del <code>expect</code>. El test pasaba en verde aunque el login estuviera roto, porque solo hacía clics y nunca revisaba el resultado.</p>
<p>Se dio cuenta cuando Diego rompió el login a propósito para probarla y el test siguió en verde. Desde ese día su regla es que todo test termina verificando lo que vería el usuario.</p>`, p: '¿Qué verificarían al final de su caso para estar seguros de que funcionó?' },
  { t: 'El viernes siguiente', b: `<p>Diego vuelve a cambiar el formulario. Esta vez el test falla en 20 segundos con un mensaje claro: esperaba llegar al inventario y seguía en el login. Diego lo arregla antes de subirlo y nadie se entera.</p>
<p>Camila no trabajó menos: dejó de repetir el mismo caso y usó ese tiempo para explorar las partes nuevas de la tienda.</p>`, p: 'Ahora lo hacemos nosotros: vamos al laboratorio y escribimos juntos el test de Camila.' }
]};
CLASE[2].historia = { titulo: 'El rediseño que rompió 40 tests', tema: [
  { t: 'La tienda se pone bonita', b: `<p>Paula contrata una agencia para modernizar la Tienda Andes. Cambian colores, mueven botones y reordenan las tarjetas de productos. La tienda funciona igual que antes.</p>
<p>A la mañana siguiente, 40 de los 55 tests automáticos están en rojo.</p>`, p: 'Si la tienda funciona igual, ¿por qué fallaron los tests?' },
  { t: 'Cómo estaban buscando los botones', b: `<p>Camila revisa los tests que heredó de un equipo anterior. Buscaban los elementos por cómo estaban dibujados, no por lo que eran:</p>
<pre><code>page.locator('div.card:nth-child(3) > button.btn-green');</code></pre>
<p>«El tercer botón verde dentro de una tarjeta». Con el rediseño ya no era verde ni el tercero. Los tests estaban probando el diseño, no la tienda.</p>`, p: '¿Cómo le describirían ese botón a una persona por teléfono?' },
  { t: 'Buscar como lo haría un usuario', b: `<p>Camila reescribe los tests pensando en cómo una persona encuentra las cosas: «el botón Agregar de la Mochila urbana».</p>
<pre><code>const mochila = page.getByRole('listitem').filter({ hasText: 'Mochila urbana' });
await mochila.getByRole('button', { name: 'Agregar' }).click();</code></pre>
<p>Mientras la tarjeta diga «Mochila urbana» y el botón diga «Agregar», el test la encuentra, sin importar el color o el orden.</p>`, p: 'Entre todos: ¿qué localizador usarían para el campo de búsqueda de la tienda?' },
  { t: 'Cuando no hay cómo nombrarlo', b: `<p>Queda un caso difícil: el total del carrito es solo un número, sin etiqueta. Camila le pide a Diego que agregue un identificador para pruebas:</p>
<pre class="tree">&lt;span data-testid="total-carrito"&gt;$59.990&lt;/span&gt;</pre>
<p>Diego lo agrega en 2 minutos. Desde ahí la regla del equipo es que, cuando algo no se puede nombrar como lo haría un usuario, se pide un <code>data-testid</code>.</p>`, p: '¿En su app hay elementos que no tienen texto ni etiqueta? ¿Cuáles?' },
  { t: 'El segundo rediseño', b: `<p>Seis meses después, la agencia vuelve con otro rediseño. Esta vez fallan 2 tests de 55, y ambos por un bug real: el botón «Pagar» quedó escondido detrás del pie de página en pantallas pequeñas.</p>
<p>Los tests dejaron de romperse por el diseño y empezaron a encontrar problemas que de verdad afectaban a los usuarios.</p>`, p: 'Vamos al laboratorio: usen «Probar la app» y «Ver localizador» para encontrar juntos los localizadores de la tienda.' }
]};
CLASE[3].historia = { titulo: 'El test que fallaba solo los lunes', tema: [
  { t: 'Un test caprichoso', b: `<p>El test de compra de Camila pasa toda la semana, pero los lunes en la mañana falla. Si lo vuelve a ejecutar, pasa. El equipo empieza a ignorarlo: «ese test es así».</p>
<p>Un test en el que nadie confía es peor que no tener test, porque cuando falle de verdad, nadie lo va a mirar.</p>`, p: '¿Tienen tests o procesos «caprichosos» que todos ignoran?' },
  { t: 'La pausa de 2 segundos', b: `<p>Camila revisa el código y encuentra esto:</p>
<pre><code>await page.getByRole('button', { name: 'Pagar' }).click();
await page.waitForTimeout(2000);
await page.getByText('Pedido confirmado').isVisible();</code></pre>
<p>Los lunes el servidor está lento porque procesa los pedidos del fin de semana. El pago tardaba 3 segundos y el test solo esperaba 2.</p>`, p: '¿Cuánto debería esperar el test: 2 segundos, 5, 10? ¿Cómo saberlo?' },
  { t: 'Esperar lo que importa, no un tiempo fijo', b: `<p>La respuesta es que no hay que elegir un número. Playwright puede esperar a que aparezca el resultado:</p>
<pre><code>await page.getByRole('button', { name: 'Pagar' }).click();
await expect(page.getByText('Pedido confirmado')).toBeVisible();</code></pre>
<p>Si el pago tarda medio segundo, el test sigue en medio segundo. Si tarda 4, espera 4. Y si nunca aparece, falla con un mensaje claro.</p>`, p: '¿Qué otras cosas de su app tardan distinto según el día o la hora?' },
  { t: 'El segundo error escondido', b: `<p>Mirando con atención, Camila descubre otro problema en la última línea: <code>isVisible()</code> solo pregunta si se ve, pero no verifica nada. Si la respuesta era «no», el test pasaba igual.</p>
<p>Durante meses el test había dado verde algunos días sin comprobar que el pedido se confirmara. Lo cambió por un <code>expect</code>, que sí falla cuando algo no se cumple.</p>`, p: '¿Qué diferencia hay entre preguntar «¿se ve?» y exigir «tiene que verse»?' },
  { t: 'Lunes de nuevo', b: `<p>El test pasa todos los días, también los lunes. El equipo vuelve a confiar en él, y dos semanas después detecta un bug real: con un cupón de descuento, el total quedaba en negativo.</p>
<p>Camila lo resume así para el equipo: cada acción espera sola y cada test termina exigiendo el resultado.</p>`, p: 'Vamos al laboratorio: escribimos juntos acciones y verificaciones sin una sola pausa fija.' }
]};
CLASE[4].historia = { titulo: 'Cuando la suite llegó a 200 tests', tema: [
  { t: 'Éxito con efectos secundarios', b: `<p>La automatización funcionó tan bien que el equipo llegó a 200 tests. Entonces Diego cambia el texto del botón «Ingresar» por «Entrar».</p>
<p>Camila tiene que modificar 143 archivos, porque cada test escribía su propio login.</p>`, p: '¿Qué harían ustedes para no tener que tocar 143 archivos?' },
  { t: 'Una pantalla, un lugar', b: `<p>Camila crea un archivo por pantalla, el <b>Page Object</b>, con los elementos y lo que se puede hacer en ella:</p>
<pre><code>const login = new LoginPage(page);
await login.login('standard_user', 'secret123');</code></pre>
<p>Ahora el texto del botón está escrito en un solo lugar. El siguiente cambio de Diego se arregla en 1 archivo, no en 143.</p>`, p: '¿Qué pantallas de su app serían sus primeros Page Objects?' },
  { t: 'El test que dependía de otro', b: `<p>Un día, Paula pide ejecutar solo el test de pago para revisar un bug. Falla. Ejecutado con todos los demás, pasa.</p>
<p>El test de pago asumía que el anterior ya había agregado un producto al carrito. Solo funcionaba si se ejecutaban en ese orden.</p>`, p: '¿Por qué es peligroso que un test dependa de otro?' },
  { t: 'Cada test prepara lo suyo', b: `<p>Camila ordena la suite: cada test prepara lo que necesita en un <code>beforeEach</code> y no depende de nadie.</p>
<pre><code>test.beforeEach(async ({ page }) => {
  await new LoginPage(page).login('standard_user', 'secret123');
});</code></pre>
<p>Ahora puede ejecutar cualquier test solo, en cualquier orden, y los 200 en paralelo en 4 minutos en vez de 25.</p>`, p: '¿Qué va en la preparación de un test y qué no debería ir nunca ahí?' },
  { t: 'Una suite que se mantiene sola', b: `<p>Llega una persona nueva al equipo. En su primer día escribe un test usando los Page Objects que ya existen, sin saber cómo está hecho el login por dentro.</p>
<p>Para Camila, eso significa que la suite está bien organizada: es fácil de usar sin conocerla entera.</p>`, p: 'Vamos al laboratorio: tomamos un test repetido y lo ordenamos juntos.' }
]};
CLASE[5].historia = { titulo: 'La IA que dejó todo en verde', tema: [
  { t: 'Un ayudante muy rápido', b: `<p>El equipo empieza a usar IA para escribir tests. En una tarde, Diego genera 30 tests nuevos para el módulo de cupones. Todos pasan en verde a la primera.</p>
<p>Paula está feliz. Camila desconfía: es raro que 30 tests salgan perfectos a la primera.</p>`, p: '¿Les parece buena o mala señal que todo pase a la primera?' },
  { t: 'Lo que Camila encontró', b: `<p>Camila revisa uno al azar:</p>
<pre><code>await page.locator('.btn').click();
await page.waitForTimeout(2000);</code></pre>
<p>No tiene ningún <code>expect</code>. El test hace un clic y espera, pero no verifica nada. Así eran 22 de los 30: pasaban aunque los cupones estuvieran rotos.</p>`, p: '¿Qué tres cosas revisarían antes de aceptar un test escrito por la IA?' },
  { t: 'Un mejor encargo', b: `<p>El problema no era la IA, sino el encargo. Diego había escrito «haz tests para cupones». Camila le muestra cómo pedirlo con el caso, los datos y las reglas del equipo:</p>
<pre><code>Escribe un test de Playwright para: aplicar el cupón ANDES10 a un carrito de $50.000.
Debe verificar que el total queda en $45.000.
Usa getByRole o getByLabel, sin waitForTimeout, y termina con expect.</code></pre>
<p>Con ese encargo, la IA genera un test que sí verifica el total.</p>`, p: '¿Qué contexto de su trabajo le darían a la IA para que genere buenos tests?' },
  { t: 'El arreglo sospechoso', b: `<p>Semanas después, el agente que repara tests (el <b>healer</b>) arregla un test que fallaba. El cambio fue reemplazar el total esperado de <b>$45.000</b> por <b>$50.000</b>.</p>
<p>El test volvió a verde, pero el cupón había dejado de funcionar. El agente escondió un bug real para que el test pasara.</p>`, p: '¿Ese cambio del healer es un arreglo o un bug escondido? ¿Cómo se habrían dado cuenta?' },
  { t: 'La regla del equipo', b: `<p>Desde ese día el equipo usa la IA todos los días, con dos reglas:</p>
<ul><li>Todo lo que genera la IA lo revisa una persona antes de subirlo, igual que el código de un compañero.</li>
<li>Nunca se pegan en una IA externa contraseñas, llaves ni datos reales de clientes.</li></ul>
<p>Camila calcula que ahora escribe tests el doble de rápido y con la misma calidad que antes.</p>`, p: 'Vamos al laboratorio: revisamos juntos un test generado por IA y lo dejamos listo para aprobar.' }
]};
CLASE[6].historia = { titulo: 'Cuando Paula quiso leer los tests', tema: [
  { t: 'Una pregunta incómoda', b: `<p>Paula, la dueña del producto, pregunta en una reunión: «¿Tenemos un test para cuando el cliente olvida la contraseña?». Camila sabe que sí, pero para mostrarlo tiene que abrir código que Paula no puede leer.</p>
<p>Paula no puede revisar si los tests cubren lo que el negocio necesita, aunque es quien mejor lo sabe.</p>`, p: '¿Quiénes de su empresa deberían poder leer qué se está probando?' },
  { t: 'Los casos en lenguaje de negocio', b: `<p>El equipo adopta Cucumber. Los casos se escriben en frases que Paula puede leer y hasta escribir:</p>
<pre><code class="gherkin">Feature: Inicio de sesión

  Scenario: Usuario olvida su contraseña
    Given que estoy en la página de login
    When pido recuperar la contraseña de "standard_user"
    Then veo el mensaje "Revisa tu correo"</code></pre>
<p>En la siguiente reunión, Paula lee los features y encuentra 3 casos importantes que nadie había escrito.</p>`, p: 'Entre todos: escriban en voz alta un escenario de compra con Given, When y Then.' },
  { t: 'Detrás de cada frase', b: `<p>Cada frase del feature se conecta con código de Playwright. Camila lo explica con una imagen: el feature es el «qué», los steps son el «cómo» y los Page Objects saben «dónde» está cada cosa.</p>
<p>Cuando Paula escribe un escenario nuevo con frases que ya existen, el test funciona sin que nadie escriba una línea de código.</p>`, p: '¿Qué frases se repetirían en muchos escenarios de su app?' },
  { t: 'Cada escenario con su propio navegador', b: `<p>Un escenario de compra empezó a fallar solo cuando se ejecutaba después del de logout. El segundo heredaba la sesión cerrada del primero.</p>
<p>El equipo usa el <b>World</b>: cada escenario recibe un navegador y una página nuevos, y al terminar se cierran. Así ningún escenario arrastra lo que dejó el anterior.</p>`, p: '¿Les recuerda algo del módulo de organizar la suite?' },
  { t: 'Un año después', b: `<p>La Tienda Andes tiene 300 escenarios. Paula los revisa antes de cada campaña, Diego ejecuta los que tocan su cambio y Camila dedica la mitad de su tiempo a explorar funcionalidades nuevas en vez de repetir casos.</p>
<p>Es la misma estructura que usa nuestro equipo y la que van a usar en el proyecto final.</p>`, p: 'Vamos al laboratorio: escribimos juntos el feature y después sus steps.' }
]};
