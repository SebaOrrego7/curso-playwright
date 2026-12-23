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
