/* ===== Material para la clase en vivo (solo administrador) =====
   Preguntas para conversar y ejercicios para resolver en conjunto. Son distintos a los de la evaluación. */
const IMP = "import { test, expect } from '@playwright/test';\n\n";
const CLASE = {
  1: {
    intro: 'Primera clase: que el equipo vea un test correr y entienda qué parte del trabajo manual reemplaza.',
    preguntas: [
      { q: '¿Qué caso de prueba manual de tu día a día automatizarías primero, y por qué ese?', g: 'Busca casos repetitivos, estables y de alto valor: login, flujo de compra, regresión de un bug que volvió. Evita lo que cambia cada semana o lo que solo se prueba una vez.' },
      { q: 'Si un test automatizado pasa, ¿significa que la funcionalidad está bien?', g: 'Solo significa que lo que el test verifica está bien. Un test sin aserciones o con aserciones pobres pasa aunque la app esté rota. Por eso cada test termina verificando un resultado visible para el usuario.' },
      { q: '¿Qué hace un QA manual que un test automatizado no puede hacer?', g: 'Explorar, notar cosas raras que nadie pidió revisar, juzgar usabilidad y diseño. La automatización cubre lo repetitivo para que el tiempo humano vaya a explorar.' },
      { q: '¿Por qué Playwright espera solo y no usamos pausas de 3 segundos?', g: 'Las pausas fijas son lentas cuando la app es rápida y fallan cuando es lenta. Playwright espera a que el elemento esté listo (auto-wait) y las aserciones reintentan hasta el timeout.' },
      { q: 'Lean juntos un error de timeout: ¿qué información nos da para arreglarlo?', g: 'Dice qué localizador esperaba, cuánto esperó y en qué línea. Casi siempre el texto o el rol no coinciden con la pantalla, o falta una acción previa.' }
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
    preguntas: [
      { q: 'Si desarrollo cambia el color o la clase CSS de un botón, ¿qué tests deberían romperse?', g: 'Ninguno, si usamos getByRole o getByLabel. Los tests que dependen de clases CSS se rompen con cambios que el usuario ni nota.' },
      { q: '¿Por qué getByRole va primero en la lista de localizadores?', g: 'Porque busca como lo hace una persona (y un lector de pantalla): un botón que dice "Ingresar". Además, si falla, suele revelar un problema real de accesibilidad.' },
      { q: '¿Cuándo vale la pena pedirle a desarrollo un data-testid?', g: 'Cuando no hay texto ni rol estable: un total que cambia, un ícono sin texto, una tabla dinámica. Se acuerda con el equipo y no cambia con el diseño.' },
      { q: 'Playwright reclama "strict mode violation". ¿Es un problema del test o de la app?', g: 'Del test: el localizador encontró más de un elemento. Se arregla acotando (filter, un contenedor, exact), no con first(), que esconde el problema.' },
      { q: 'Abran el inventario con «Probar la app» y «Ver localizador»: ¿qué localizador elegirían para el botón de la Mochila urbana y por qué no sirve el de la Botella?', g: 'Todos los botones dicen "Agregar al carro", así que hay que partir de la tarjeta: getByRole("listitem").filter({ hasText: "Mochila urbana" }).getByRole("button").' }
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
    preguntas: [
      { q: '¿Qué diferencia hay entre toHaveText y toContainText? Den un ejemplo donde elegir mal oculte un bug.', g: 'toHaveText exige el texto completo. Si el total muestra "Total: $0" y verificamos con toContainText("Total"), el test pasa aunque el monto esté mal.' },
      { q: '¿Por qué olvidar un await es tan peligroso?', g: 'El test sigue sin esperar la acción y puede terminar en verde sin haber verificado nada. Es el error más común al empezar.' },
      { q: 'La app muestra un spinner de 2 segundos. ¿Necesitamos esperar algo a mano?', g: 'No: la aserción del resultado espera sola. Si se quiere ser explícito, se verifica que el spinner desaparece con toBeHidden.' },
      { q: 'En un caso manual, ¿cuántas verificaciones hacen al final? ¿Y en un test automatizado?', g: 'Las mismas que importan al negocio, ni más ni menos. Verificar todo vuelve frágil el test; verificar poco lo vuelve inútil.' },
      { q: '¿Qué acciones de su app serían difíciles de automatizar (archivos, correos, captchas)?', g: 'Algunas se resuelven con Playwright (setInputFiles), otras se dejan fuera del test o se simulan con datos preparados. Captchas y doble factor se desactivan en ambientes de prueba.' }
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
    preguntas: [
      { q: 'Si mañana cambia el texto del botón "Ingresar", ¿cuántos archivos tendríamos que tocar?', g: 'Con un Page Object, uno solo. Sin él, todos los tests que inician sesión.' },
      { q: '¿Qué debería ir en un beforeEach y qué no?', g: 'La preparación común (abrir la página, iniciar sesión). No las verificaciones propias de cada caso, que deben verse dentro del test.' },
      { q: '¿Por qué cada test debe poder correr solo y en cualquier orden?', g: 'Porque se ejecutan en paralelo y en otro orden. Si un test depende de lo que dejó otro, falla de forma intermitente y nadie confía en la suite.' },
      { q: '¿Un Page Object debería tener expect adentro?', g: 'En general no: el page sabe cómo hacer las cosas, el test decide qué verificar. Así el mismo page sirve para casos positivos y negativos.' },
      { q: '¿Cómo nombrarían los tests para que el reporte se entienda sin abrir el código?', g: 'Como un caso de prueba: qué se hace y qué se espera. "agregar producto actualiza el contador" dice más que "test 3".' }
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
    preguntas: [
      { q: '¿Qué datos de nuestro trabajo nunca deberíamos pegar en una IA externa?', g: 'Credenciales, datos de clientes, código o URLs internas que la política de la empresa no permita compartir. Ante la duda, anonimizar.' },
      { q: 'La IA generó un test que pasa en verde. ¿Qué revisan antes de aceptarlo?', g: 'Que verifique lo que pide el caso, que use localizadores estables, que no tenga pausas fijas ni first() de más, y que falle si la funcionalidad se rompe.' },
      { q: '¿Qué contexto mínimo le darían a la IA para que genere un buen test?', g: 'El caso de prueba con pasos y resultado esperado, la estructura del proyecto (Cucumber + World), un ejemplo de step existente y el HTML o los textos reales de la pantalla.' },
      { q: '¿En qué tareas de QA la IA ahorra más tiempo? ¿En cuáles puede hacer daño?', g: 'Ahorra en borradores, datos de prueba, explicar errores y refactorizar. Hace daño si se acepta código sin leerlo o si inventa funcionalidades que no existen.' },
      { q: 'Si el healer de IA "arregla" un test cambiando el texto esperado, ¿es un arreglo o un bug escondido?', g: 'Depende: si el cambio fue intencional del producto, es un arreglo; si no, la IA acaba de ocultar un bug. Siempre lo decide una persona.' }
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
    preguntas: [
      { q: '¿Quién debería poder leer un .feature y entenderlo sin saber programar?', g: 'Producto, negocio y QA manual. Si el feature habla de clics y selectores, perdió su valor: debe describir comportamiento.' },
      { q: '¿Qué diferencia hay entre un step reutilizable y uno que solo sirve una vez?', g: 'El reutilizable usa parámetros ({string}, {int}) y describe una intención ("agrego {string} al carro"), no un detalle de pantalla.' },
      { q: '¿Por qué el World crea un objeto nuevo por escenario?', g: 'Para que cada escenario parta limpio: su propio navegador, página y pages. Si compartieran estado, un escenario podría romper al siguiente.' },
      { q: 'Revisemos un feature del repositorio: ¿qué Background podríamos extraer?', g: 'Los Given que se repiten al inicio de todos los escenarios (por ejemplo, iniciar sesión). Si solo algunos lo usan, no va en Background.' },
      { q: '¿Cuándo conviene un Scenario Outline y cuándo escenarios separados?', g: 'Outline cuando el flujo es idéntico y solo cambian los datos (usuarios inválidos). Escenarios separados cuando los pasos o el resultado cambian.' }
    ],
    ejercicios: [
      { t: 'Escribir el feature en la pizarra', task: '<p>Escriban juntos el feature de <b>Finalizar compra</b> en la tienda: un Background con el login y dos escenarios (compra exitosa y carro vacío). Palabras clave en inglés, texto en español.</p>',
        sol: 'Feature: Finalizar compra\n\n  Background:\n    Given inicio sesión como "standard_user"\n\n  Scenario: Compra exitosa\n    Given agrego "Gorro de lana" al carro\n    When finalizo la compra\n    Then veo el mensaje "¡Gracias por tu compra!"\n\n  Scenario: Carro vacío\n    When abro el carro\n    Then veo el mensaje "Tu carro está vacío"' },
      { t: 'Del feature a los steps', task: '<p>Ahora escriban el step <code>agrego {string} al carro</code> usando el World y la page de inventario. ¿Qué pasa si usamos una función flecha?</p>',
        sol: "const { When } = require('@cucumber/cucumber');\n\nWhen('agrego {string} al carro', async function (producto) {\n  await this.inventario.agregar(producto);\n});\n\n// En pages/InventarioPage.js\nasync agregar(nombre) {\n  const tarjeta = this.page.getByRole('listitem').filter({ hasText: nombre });\n  await tarjeta.getByRole('button', { name: 'Agregar al carro' }).click();\n}\n\n// Con una función flecha, this no es el World: this.inventario sería undefined." }
    ]
  }
};
