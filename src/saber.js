/* ===== Complementos de cada lección =====
   plus: párrafo extra del texto principal (el porqué y un ejemplo cercano al trabajo real).
   err:  «Error común», siempre visible (una o dos líneas).
   more: «Saber más», plegado, para quien quiera profundizar.
   Se escriben en JavaScript; lang.js los muestra en TypeScript cuando corresponde.
   Se asocian por sección y título de la lección: no cambian preguntas ni el avance guardado. */
{
const SABER = {
  1: {
    'Lo que ya sabes sirve': {
      plus: `<p>¿Por qué automatizar si ya sabes probar a mano? Porque la regresión se repite en cada versión. Un test escrito una vez corre en minutos, de noche o con cada cambio, y te deja el tiempo para lo que una máquina no hace: explorar y pensar casos nuevos.</p>`,
      err: 'Querer automatizar todo de una vez. Empieza por los casos que repites en cada regresión: login, compra, búsqueda. Son los que más tiempo te devuelven.',
      more: `<p>Una regla práctica para elegir qué automatizar:</p>
<ul><li><b>Sí:</b> flujos críticos que se prueban en cada versión y tienen un resultado claro.</li>
<li><b>Después:</b> casos que cambian cada semana o dependen de datos difíciles de preparar.</li>
<li><b>No:</b> pruebas exploratorias o de aspecto visual subjetivo («se ve bien»). Ahí tu ojo sigue siendo mejor.</li></ul>`
    },
    'Instalar y ejecutar': {
      plus: `<div class="practica">
<h3>Hazlo en tu PC (opcional)</h3>
<p>Diez minutos para ver Playwright funcionando de verdad. Marca cada paso cuando lo termines.</p>
<ol class="pasos">
<li><label><input type="checkbox"> Instala Node.js desde <b>nodejs.org</b> (versión LTS). Abre una terminal nueva y escribe <code>node -v</code>: debe mostrar un número, como <code>v22.12.0</code>.</label></li>
<li><label><input type="checkbox"> Crea una carpeta vacía, ábrela en la terminal y ejecuta <code>npm init playwright@latest</code>. Acepta las opciones que propone (TypeScript, carpeta <code>tests</code>, instalar navegadores).</label></li>
<li><label><input type="checkbox"> Ejecuta <code>npx playwright test</code>. Corre el test de ejemplo <code>tests/example.spec.ts</code> y al final debe decir <b>passed</b>.</label></li>
<li><label><input type="checkbox"> Ejecuta <code>npx playwright show-report</code>. Se abre el reporte en el navegador: haz clic en un test para ver sus pasos.</label></li>
<li><label><input type="checkbox"> Abre <code>tests/example.spec.ts</code>, busca <code>toHaveTitle(/Playwright/)</code> y cambia <code>Playwright</code> por <code>Selenium</code>. Ejecuta otra vez: ahora el test <b>falla</b>. Abre el reporte y mira qué esperaba y qué encontró.</label></li>
<li><label><input type="checkbox"> Deja el texto como estaba y ejecuta de nuevo: vuelve a pasar.</label></li>
</ol>
<p>Acabas de hacer lo que harás todos los días: ejecutar, leer el resultado y entender por qué falló.</p>
<p class="small">Si en Windows aparece «npx no se reconoce como un comando», cierra y vuelve a abrir la terminal (o reinicia) después de instalar Node. Si PowerShell dice que la ejecución de scripts está deshabilitada, usa la terminal «Símbolo del sistema» (cmd). En un computador de la empresa, puede que necesites permiso para instalar Node.</p>
</div>`,
      err: 'Ejecutar <code>npx playwright test</code> fuera de la carpeta del proyecto. Sale «No tests found»: entra primero a la carpeta con <code>cd</code>.',
      more: `<p>Comandos que te ahorran tiempo:</p>
<table class="cmds">
<tr><td><code>npx playwright test -g "login"</code></td><td>Ejecuta solo los tests cuyo nombre contiene «login».</td></tr>
<tr><td><code>npx playwright test --project=chromium</code></td><td>Usa un solo navegador en vez de todos los de la configuración.</td></tr>
<tr><td><code>npx playwright install</code></td><td>Descarga los navegadores. Úsalo si aparece «Executable doesn't exist».</td></tr>
</table>
<p>Si usas VS Code, instala la extensión <b>Playwright Test for VSCode</b>: ejecutas cada test con un clic, ves el navegador y tiene «Pick locator» para obtener el localizador de un elemento.</p>`
    },
    'Anatomía de un test': {
      plus: `<p>Cuando un test falla, el reporte muestra la línea, lo que esperaba y lo que encontró. Por ejemplo:</p>
<pre class="tree">Expected pattern: /inventario/
Received string:  "https://tu-app.cl/login?error=1"</pre>
<p>Léelo como un caso fallido: esperabas llegar al inventario y te quedaste en el login con un error. Ese mensaje ya es el comienzo de tu reporte de bug.</p>`,
      err: 'Dos tests con el mismo nombre en un archivo. Playwright se detiene con «duplicate test title»: cada <code>test(\'…\')</code> necesita un nombre único.',
      more: `<p>Mientras escribes un test te sirven estas variantes:</p>
<pre><code>test.only('solo este', async ({ page }) => { /* … */ });   // ejecuta solo este test del archivo
test.skip('pendiente', async ({ page }) => { /* … */ });   // lo salta y lo marca como omitido</code></pre>
<p>No dejes un <code>test.only</code> al subir tu código: los demás tests del archivo dejarían de correr sin que nadie lo note.</p>
<p>Con <code>test.step</code> agrupas acciones con un nombre, y el reporte las muestra como los pasos de tu caso manual:</p>
<pre><code>await test.step('Iniciar sesión', async () => {
  await page.getByLabel('Usuario').fill('standard_user');
  await page.getByRole('button', { name: 'Ingresar' }).click();
});</code></pre>`
    },
    'async y await': {
      plus: `<p>Piensa en un caso manual: no escribes la contraseña antes de que cargue la página. Tú esperas sin pensarlo; el código no. <code>await</code> es esa pausa natural, escrita.</p>`,
      err: 'Poner <code>await</code> sin terminar la línea en una acción: <code>await page.getByRole(\'button\')</code> no hace nada. El <code>await</code> va en la línea que termina con <code>.click()</code>, <code>.fill()</code> o un <code>expect</code>.',
      more: `<p>Cómo reconocer que falta un <code>await</code>:</p>
<ul><li>El test termina «demasiado rápido» y pasa aunque la página esté rota.</li>
<li>Aparece un error como «Target page, context or browser has been closed».</li>
<li>El editor marca la línea con un aviso de promesa sin esperar (con la regla de ESLint <code>no-floating-promises</code>).</li></ul>`
    },
    'Codegen: grabar para aprender': {
      plus: `<p>Un ejemplo de lo que se corrige después de grabar:</p>
<pre><code>// Grabado por codegen
await page.locator('#btn-3').click();
// Corregido por ti
await page.getByRole('button', { name: 'Pagar' }).click();
await expect(page.getByText('Pago aprobado')).toBeVisible();</code></pre>
<p>Cambias el localizador frágil por uno que describe el botón y agregas el resultado esperado del caso.</p>`,
      err: 'Copiar el código grabado tal cual y darlo por terminado. Codegen no sabe qué resultado esperas: si no agregas aserciones, el test solo hace clics.',
      more: `<p>Opciones útiles de codegen:</p>
<table class="cmds">
<tr><td><code>npx playwright codegen --viewport-size=390,844 https://tu-app.cl</code></td><td>Graba con el tamaño de un celular.</td></tr>
<tr><td><code>npx playwright codegen --save-storage=sesion.json https://tu-app.cl</code></td><td>Guarda la sesión iniciada para usarla después.</td></tr>
</table>
<p>En la barra de codegen hay botones de aserción: haces clic en un elemento y genera un <code>expect</code> de visible, texto o valor.</p>`
    }
  },
  2: {
    'Describe el elemento como lo ve un usuario': {
      plus: `<p>Un beneficio extra: si no puedes encontrar un botón por su rol, muchas veces es porque no es accesible (por ejemplo, un <code>div</code> con un clic programado). Un lector de pantalla tampoco lo encontraría, y eso también es un hallazgo que vale la pena reportar.</p>`,
      err: 'Usar «Copy selector» de DevTools. Ese selector describe la estructura del HTML, justo lo que cambia en cada rediseño.',
      more: `<p>Los roles que más vas a usar y el HTML que suele haber detrás:</p>
<table class="cmds">
<tr><td><code>button</code></td><td><code>&lt;button&gt;</code>, <code>&lt;input type="submit"&gt;</code></td></tr>
<tr><td><code>link</code></td><td><code>&lt;a href="…"&gt;</code></td></tr>
<tr><td><code>textbox</code></td><td><code>&lt;input type="text"&gt;</code>, <code>&lt;textarea&gt;</code></td></tr>
<tr><td><code>checkbox</code> / <code>radio</code></td><td><code>&lt;input type="checkbox"&gt;</code> / <code>type="radio"</code></td></tr>
<tr><td><code>combobox</code></td><td><code>&lt;select&gt;</code> y buscadores con sugerencias</td></tr>
<tr><td><code>heading</code></td><td><code>&lt;h1&gt;</code> a <code>&lt;h6&gt;</code></td></tr>
<tr><td><code>row</code> / <code>cell</code></td><td><code>&lt;tr&gt;</code> / <code>&lt;td&gt;</code></td></tr>
<tr><td><code>dialog</code></td><td>Ventanas modales</td></tr>
</table>`
    },
    'El orden de preferencia': {
      plus: `<p>¿Por qué este orden? Los primeros dependen de lo que ve el usuario, que cambia poco. Los últimos dependen de cómo está construido el HTML, que cambia en cada rediseño. Mientras más arriba en la lista, menos mantenimiento tendrá tu suite.</p>`,
      err: 'Usar <code>getByText</code> para un botón. Funciona hasta que el mismo texto aparece en un título o un mensaje. Para algo clicable, <code>getByRole</code> primero.',
      more: `<p>Cómo pedir un <code>data-testid</code> sin generar fricción: di qué elemento, por qué no sirve el rol y qué nombre propones.</p>
<pre class="tree">El ícono del carro no tiene texto ni etiqueta accesible.
¿Podemos agregarle data-testid="cart-count"?
Así el test no depende de la clase CSS.</pre>
<p>¿Por qué XPath al final? Expresiones como <code>//div[3]/span[2]</code> dependen de la posición exacta en el HTML: cualquier <code>div</code> nuevo las rompe, y son difíciles de leer en una revisión.</p>`
    },
    'Modo estricto': {
      plus: `<p>Cuando veas este error, lee la lista de elementos que muestra el mensaje. Te dice qué tienen en común y qué los diferencia, y con eso eliges cómo hacer el localizador más específico (lo verás en la siguiente lección).</p>`,
      err: 'Resolverlo con <code>.first()</code> por costumbre. El error desaparece, pero si mañana cambia el orden, el test hace clic en otro elemento.',
      more: `<p>También puedes usar una expresión regular como <code>name</code> para controlar la coincidencia:</p>
<pre><code>// Solo "Guardar", sin importar mayúsculas
page.getByRole('button', { name: /^guardar$/i })</code></pre>
<p><code>exact: true</code> también funciona con <code>getByText</code>, <code>getByLabel</code> y <code>getByPlaceholder</code>.</p>`
    },
    'Filtrar y encadenar': {
      plus: `<p>Piénsalo como cuando le explicas a alguien dónde hacer clic: «en la tarjeta de la mochila, el botón Agregar». Primero el lugar, después el elemento. Así el localizador se entiende solo y sobrevive a cambios de orden.</p>`,
      err: 'Filtrar por un texto que se repite, como un precio («$19.990»). Si dos productos cuestan lo mismo, vuelves al error de modo estricto. Filtra por algo único, como el nombre.',
      more: `<p>Dos combinaciones menos conocidas:</p>
<pre><code>// and(): debe cumplir las dos condiciones
page.getByRole('button').and(page.getByTitle('Suscribirse'))
// or(): uno u otro, útil cuando a veces aparece un aviso antes
const nuevo = page.getByRole('button', { name: 'Nuevo' });
const aviso = page.getByText('Confirma tu correo');
await expect(nuevo.or(aviso).first()).toBeVisible();</code></pre>`
    },
    'Cómo descubrir el localizador': {
      plus: `<p>Prueba tu candidato antes de escribir el test: en el modo UI puedes escribir el localizador en la caja de «Pick locator» y ver qué elementos marca en la página. Si marca uno solo, y es el correcto, está listo.</p>`,
      err: 'Copiar el localizador de codegen sin mirarlo. Si el elemento no tiene buena accesibilidad, codegen elige un selector CSS: revísalo con el orden de preferencia.',
      more: `<p><code>await page.pause()</code> detiene el test en esa línea y abre el inspector. Desde ahí puedes probar localizadores sobre la página en el estado exacto en que quedó, con sesión iniciada y datos cargados.</p>`
    }
  },
  3: {
    'Las acciones que más vas a usar': {
      plus: `<p>Elige la acción como la haría un usuario. Si un usuario escribe en el buscador y presiona Enter, tu test hace <code>fill()</code> y <code>press('Enter')</code>, no un clic en un botón escondido. Así pruebas lo mismo que vive la persona.</p>`,
      err: 'Usar <code>fill()</code> en un buscador que sugiere mientras escribes. <code>fill()</code> pone todo el texto de golpe; si las sugerencias no aparecen, usa <code>pressSequentially(\'texto\')</code>, que escribe tecla por tecla.',
      more: `<p>Dos situaciones que aparecen tarde o temprano:</p>
<pre><code>// Un confirm() del navegador: decide antes del clic
page.once('dialog', dialogo => dialogo.accept());
await page.getByRole('button', { name: 'Eliminar' }).click();

// Una descarga: empieza a esperarla antes del clic
const descarga = page.waitForEvent('download');
await page.getByRole('button', { name: 'Exportar' }).click();
expect((await descarga).suggestedFilename()).toContain('.csv');</code></pre>`
    },
    'Playwright espera por ti': {
      plus: `<p>Esto cambia cómo piensas un test: no le dices «espera 3 segundos», le dices qué condición debe cumplirse. Es lo mismo que haces a mano: no cuentas segundos, esperas a ver el mensaje.</p>`,
      err: 'Subir el tiempo límite para «arreglar» un test. Si el elemento nunca aparece, solo tardas más en enterarte. Primero averigua por qué no aparece.',
      more: `<p>Cuando necesitas más tiempo en un solo lugar, dáselo solo a esa aserción:</p>
<pre><code>await expect(page.getByText('Reporte generado')).toBeVisible({ timeout: 15000 });</code></pre>
<p>Y si debes esperar una respuesta del servidor, espérala por su dirección:</p>
<pre><code>const respuesta = page.waitForResponse('**/api/pagos');
await page.getByRole('button', { name: 'Pagar' }).click();
expect((await respuesta).status()).toBe(200);</code></pre>`
    },
    'Aserciones web-first': {
      plus: `<p>Elige la aserción según qué revisarías a mano:</p>
<table class="cmds">
<tr><td>Que aparezca un mensaje</td><td><code>toBeVisible()</code> o <code>toHaveText()</code></td></tr>
<tr><td>Que llegue a otra página</td><td><code>expect(page).toHaveURL()</code></td></tr>
<tr><td>Cuántos resultados hay</td><td><code>toHaveCount()</code></td></tr>
<tr><td>Lo escrito en un campo</td><td><code>toHaveValue()</code></td></tr>
<tr><td>Que un botón se bloquee</td><td><code>toBeDisabled()</code></td></tr>
</table>`,
      err: 'Verificar solo la URL después de un login. La URL puede cambiar aunque la página muestre un error: agrega una aserción sobre algo que el usuario ve.',
      more: `<p>Otras aserciones útiles:</p>
<table class="cmds">
<tr><td><code>toHaveAttribute('href', '/ayuda')</code></td><td>Un atributo del elemento.</td></tr>
<tr><td><code>toHaveClass(/activo/)</code></td><td>Una clase CSS (por ejemplo, la pestaña seleccionada).</td></tr>
<tr><td><code>toHaveTitle('Mi cuenta')</code></td><td>El título de la pestaña, sobre <code>page</code>.</td></tr>
<tr><td><code>toHaveScreenshot()</code></td><td>Compara con una captura guardada: pruebas visuales.</td></tr>
</table>
<p>Para revisar varios datos de una pantalla sin que el primer error detenga todo, usa <code>expect.soft</code>. Y agrega un mensaje para que el reporte diga qué se estaba verificando:</p>
<pre><code>await expect.soft(page.getByTestId('nombre'), 'nombre del perfil').toHaveText('Tony Stark');
await expect.soft(page.getByTestId('pais'), 'país del perfil').toHaveText('EE.UU.');
await expect(page.getByRole('button', { name: 'Editar' })).toBeEnabled();</code></pre>
<p>Si una aserción soft falla, el test sigue hasta el final y queda marcado como fallido con todos los errores juntos.</p>`
    },
    'La trampa de isVisible()': {
      plus: `<p>Regla para recordarlo: si dentro del <code>expect( )</code> hay un <code>await</code>, probablemente estás en la trampa. La forma correcta lleva el <code>await</code> afuera: <code>await expect(localizador)…</code>.</p>`,
      err: 'Usar <code>if (await boton.isVisible())</code> para decidir qué hace el test. El resultado depende de cuánto tardó la página, y el test hace cosas distintas en cada ejecución.',
      more: `<p>Si lo que debes verificar no es un localizador (por ejemplo, un valor que calculas), <code>expect.poll</code> lo reintenta igual que una aserción web-first:</p>
<pre><code>await expect.poll(async () => {
  const filas = await page.getByRole('row').count();
  return filas - 1;   // sin el encabezado
}).toBe(3);</code></pre>`
    },
    'Tablas y listas': {
      plus: `<p>En tablas, evita contar columnas («la tercera celda»). Ubica la fila por un dato único, como el número de pedido, y verifica que esa fila contenga lo esperado. Si agregan una columna, tu test sigue funcionando.</p>
<pre><code>const pedido = page.getByRole('row').filter({ hasText: 'PED-1042' });
await expect(pedido).toContainText('Despachado');</code></pre>`,
      err: '<code>toHaveText([…])</code> con una lista exige el mismo orden y la misma cantidad. Si el orden no importa, verifica cada elemento por separado con <code>filter</code>.',
      more: `<p>Para verificar que una lista está ordenada, lee todos los textos y compáralos con la misma lista ordenada:</p>
<pre><code>const nombres = await page.getByRole('listitem').allTextContents();
expect(nombres).toEqual([...nombres].sort((a, b) => a.localeCompare(b)));</code></pre>
<p>Como <code>allTextContents()</code> lee una sola vez, haz antes una aserción web-first (por ejemplo, <code>toHaveCount</code>) para asegurarte de que la lista ya cargó.</p>`
    }
  },
  4: {
    'Agrupar con describe y hooks': {
      plus: `<p>¿Cuándo usar <code>beforeEach</code>? Cuando lo que preparas es precondición de todos los casos del grupo, igual que en tu plan de pruebas. Si solo dos tests la necesitan, déjala dentro de esos tests: un hook que hace de más vuelve lenta la suite y esconde lo que cada caso necesita.</p>`,
      err: 'Poner las verificaciones del caso dentro del <code>beforeEach</code>. Si falla, todos los tests del grupo salen rojos con el mismo error y no sabes cuál caso estaba roto.',
      more: `<p>Con etiquetas puedes armar suites como «smoke» o «regresión» sin mover archivos:</p>
<pre><code>test('pagar con tarjeta', { tag: '@smoke' }, async ({ page }) => {
  // …
});</code></pre>
<table class="cmds">
<tr><td><code>npx playwright test --grep @smoke</code></td><td>Solo los tests con esa etiqueta.</td></tr>
<tr><td><code>npx playwright test --grep-invert @lento</code></td><td>Todos menos esos.</td></tr>
</table>`
    },
    'Page Object Model': {
      plus: `<p>¿Cuándo crear un Page Object? Cuando la misma pantalla aparece en tres o más tests. Antes de eso, el código directo en el test se lee más fácil. Una buena señal: si para cambiar un botón tendrías que editar varios archivos, ya es hora.</p>`,
      err: 'Crear un método por cada clic (<code>clickIngresar</code>, <code>clickGuardar</code>). Agrupa en acciones con sentido de negocio, como <code>iniciarSesion</code> o <code>agregarAlCarro</code>.',
      more: `<p>Un método puede devolver la página a la que lleva. Así el test sigue el flujo sin crear cada objeto a mano:</p>
<pre><code>class LoginPage {
  constructor(page) {
    this.page = page;
  }
  async iniciarSesion(usuario, clave) {
    await this.page.getByLabel('Usuario').fill(usuario);
    await this.page.getByLabel('Contraseña').fill(clave);
    await this.page.getByRole('button', { name: 'Ingresar' }).click();
    return new InventarioPage(this.page);
  }
}</code></pre>
<p>En proyectos grandes también se usan <b>fixtures</b> propias, que entregan las pages ya creadas al test, igual que Playwright entrega <code>page</code>.</p>`
    },
    'playwright.config.ts': {
      plus: `<p>Un ejemplo de por qué importa: el mismo test corre hoy contra QA y mañana contra preproducción cambiando solo <code>baseURL</code>. Puedes leerla de una variable de entorno:</p>
<pre><code>baseURL: process.env.BASE_URL || 'https://qa.mi-app.cl',</code></pre>`,
      err: 'Escribir URLs completas en los tests aunque exista <code>baseURL</code>. Al cambiar de ambiente, esos tests siguen apuntando al anterior.',
      more: `<p>Otras opciones que aparecen seguido:</p>
<table class="cmds">
<tr><td><code>timeout: 60000</code></td><td>Tiempo máximo de cada test (por defecto 30 s).</td></tr>
<tr><td><code>expect: { timeout: 10000 }</code></td><td>Tiempo de las aserciones (por defecto 5 s).</td></tr>
<tr><td><code>workers: 2</code></td><td>Cuántos tests corren en paralelo.</td></tr>
<tr><td><code>video: 'retain-on-failure'</code></td><td>Guarda video solo de los tests que fallan (dentro de <code>use</code>).</td></tr>
</table>`
    },
    'Depurar un test que falla': {
      plus: `<p>Un orden que funciona casi siempre: primero lee el mensaje de error completo, luego abre la traza o el modo UI y mira la captura del paso que falló, y recién ahí cambia el código. Si cambias código antes de ver qué pasó, estás adivinando.</p>`,
      err: 'Agregar un <code>waitForTimeout</code> «para ver si así pasa». Si pasa, escondiste el problema; si no, perdiste tiempo. Busca la condición real que hay que esperar.',
      more: `<table class="cmds">
<tr><td><code>npx playwright test --last-failed</code></td><td>Vuelve a correr solo los que fallaron.</td></tr>
<tr><td><code>npx playwright test --repeat-each=10 -g "pago"</code></td><td>Repite un test 10 veces: así descubres si es inestable.</td></tr>
</table>
<p>En la extensión de VS Code puedes poner un punto de interrupción en una línea y depurar con el navegador abierto.</p>`
    },
    'Tests independientes y datos': {
      plus: `<p>Por qué importa: Playwright ejecuta los tests en paralelo y no garantiza el orden entre archivos. Si «editar cliente» depende de que «crear cliente» corrió antes, va a fallar al azar. Y cuando un test falla al azar, el equipo deja de creerle.</p>`,
      err: 'Usar el mismo usuario de prueba en tests que cambian su estado (carro, dirección). En paralelo se pisan entre sí: usa un usuario por test o datos que nadie más toque.',
      more: `<p>Así se guarda la sesión una sola vez con <code>storageState</code>. Un test de preparación inicia sesión y guarda las cookies:</p>
<pre><code>import { test as setup } from '@playwright/test';

setup('iniciar sesión', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Usuario').fill(process.env.QA_USER ?? '');
  await page.getByLabel('Contraseña').fill(process.env.QA_PASSWORD ?? '');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await page.context().storageState({ path: '.auth/qa.json' });
});</code></pre>
<p>Y en la configuración, los demás tests parten con esa sesión:</p>
<pre><code>projects: [
  { name: 'setup', testMatch: /.*\\.setup\\./ },
  { name: 'chromium', use: { storageState: '.auth/qa.json' }, dependencies: ['setup'] },
],</code></pre>
<p>Agrega la carpeta <code>.auth</code> al <code>.gitignore</code>: contiene una sesión válida.</p>`
    }
  },
  5: {
    'Dónde ayuda la IA y dónde no': {
      plus: `<p>Una forma simple de verlo: la IA es un practicante muy rápido que nunca ha visto tu sistema. Le puedes pedir borradores y explicaciones, pero tú revisas todo antes de que entre a la suite, igual que revisarías el trabajo de alguien nuevo.</p>`,
      err: 'Pegar logs, capturas o HTML con datos reales de clientes (RUT, correos, tarjetas). Reemplázalos por datos de prueba antes de pegarlos.',
      more: `<p>Pedidos cortos que dan buenos resultados:</p>
<ul><li>«Explícame este error de Playwright en palabras simples y dime qué revisar primero.» (y pegas el error)</li>
<li>«Propón 5 casos borde para este formulario de registro. Solo los casos, sin código.»</li>
<li>«Pasa estos tres tests a un Page Object LoginPage sin cambiar lo que verifican.»</li></ul>`
    },
    'Un buen prompt para generar tests': {
      plus: `<p>¿Por qué tantas reglas? Sin ellas, la IA escribe como el código promedio que vio en internet: selectores CSS, pausas fijas y pocas aserciones. Las reglas le dicen qué estándar sigue tu equipo. Guárdalas y reúsalas.</p>`,
      err: 'Pedir «hazme los tests de la página de pago» sin casos ni resultados esperados. La IA inventa qué probar, y lo inventado rara vez coincide con la regla de negocio.',
      more: `<p>Para no repetir las reglas en cada prompt, muchos asistentes leen un archivo de instrucciones del proyecto: <code>CLAUDE.md</code> en Claude Code, <code>.github/copilot-instructions.md</code> en Copilot, <code>AGENTS.md</code> en otros. Pon ahí tus reglas de localizadores, esperas y estructura.</p>
<p>Y después de generar, pide una segunda pasada: «Revisa este test con esta lista y dime qué no cumple», pegando la lista de la lección «Revisar código generado».</p>`
    },
    'Playwright MCP: la IA usa el navegador': {
      plus: `<p>La diferencia con pegarle HTML: con MCP la IA ve la página real, en su estado real (con sesión iniciada y datos cargados). Menos invención y más localizadores que sí existen.</p>`,
      err: 'Dejar que el asistente navegue con tu sesión de producción. Úsalo contra el ambiente de QA y con usuarios de prueba.',
      more: `<p><b>Playwright CLI para agentes</b> es la alternativa más nueva a MCP. En vez de cargar todas las herramientas de MCP, el asistente usa comandos cortos en la terminal, lo que gasta menos contexto. Se instala con:</p>
<pre class="tree">npm install -g @playwright/cli@latest
playwright-cli install --skills</pre>
<p>El segundo comando instala las «skills»: instrucciones para que el asistente (Claude Code, Copilot y otros) sepa usarlo. Después el asistente trabaja con comandos como estos:</p>
<pre class="tree">playwright-cli open https://qa.mi-app.cl/login
playwright-cli snapshot
playwright-cli click e15</pre>
<p><code>snapshot</code> devuelve los elementos con una referencia (<code>e15</code>) que luego usa para actuar. La documentación recomienda la CLI para asistentes de código y MCP para exploraciones largas, donde la IA necesita razonar sobre la página por mucho rato.</p>`
    },
    'Agentes de prueba de Playwright': {
      plus: `<p>Los agentes no reemplazan tu criterio: lo cambian de lugar. En vez de escribir cada línea, revisas un plan y revisas código. Si el plan omite un caso importante, el generator tampoco lo va a probar.</p>`,
      err: 'Aceptar el arreglo del healer sin mirarlo. Puede «arreglar» un test cambiando la espera o el localizador cuando lo que estaba roto era la app, o marcarlo como omitido.',
      more: `<p>Detalles que conviene saber:</p>
<ul><li>Al planner le puedes dar, además del pedido y el test semilla, un documento de requisitos (PRD) para que el plan siga las reglas de negocio.</li>
<li>El test semilla es un test normal que deja la app lista (por ejemplo, con sesión iniciada). El planner lo ejecuta antes de explorar y el generator lo usa como ejemplo de estilo.</li>
<li>Las definiciones de los agentes son instrucciones más herramientas de MCP. Vuelve a ejecutar <code>npx playwright init-agents</code> cada vez que actualices Playwright, para que tengan las herramientas nuevas.</li></ul>
<pre><code>import { test } from '@playwright/test';

test('semilla', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Usuario').fill('standard_user');
  await page.getByLabel('Contraseña').fill('secret123');
  await page.getByRole('button', { name: 'Ingresar' }).click();
});</code></pre>`
    },
    'Revisar código generado': {
      plus: `<p>Cómo comprobar el último punto en dos minutos: cambia el resultado esperado por uno falso (por ejemplo, otro texto en <code>toHaveText</code>) y ejecútalo. Si sigue en verde, la aserción no está mirando lo que crees.</p>`,
      err: 'Revisar solo que el test pase. Pasar es lo mínimo: lo importante es que falle cuando la funcionalidad se rompe.',
      more: `<p>Señales de alerta que la IA agrega para «hacer pasar» un test:</p>
<ul><li><code>{ force: true }</code> en un clic: se salta las verificaciones de que el elemento está listo.</li>
<li><code>{ timeout: 60000 }</code> en todas partes, en vez de entender por qué tarda.</li>
<li>Un <code>try { … } catch {}</code> alrededor de un <code>expect</code>: el fallo desaparece del reporte.</li>
<li>Un <code>test.skip</code> o <code>test.fixme</code> nuevo que nadie pidió.</li></ul>`
    }
  },
  6: {
    'BDD y Gherkin: el caso de prueba en palabras': {
      plus: `<p>El valor del feature es que lo puede leer alguien que no programa: un analista, el product owner o un QA nuevo. Si al leerlo no entienden qué se prueba y qué se espera, el escenario está mal escrito, aunque el código funcione.</p>`,
      err: 'Escribir un <code>Then</code> que no se puede ver («Then el sistema procesa el pago»). Cada <code>Then</code> debe decir qué ve el usuario: un mensaje, un total, una pantalla.',
      more: `<p>Tres herramientas de Gherkin que evitan repetir:</p>
<pre><code class="gherkin">@compra
Feature: Carro de compras

  Background:
    Given que inicié sesión como "standard_user"

  @smoke
  Scenario Outline: Agregar un producto
    When agrego "&lt;producto&gt;" al carro
    Then el total es "&lt;total&gt;"

    Examples:
      | producto       | total   |
      | Mochila urbana | $29.990 |
      | Polera básica  | $9.990  |</code></pre>
<ul><li><b>Background</b> se ejecuta antes de cada escenario del archivo.</li>
<li><b>Scenario Outline</b> con <b>Examples</b> repite el escenario una vez por fila.</li>
<li>Los <b>tags</b> (<code>@smoke</code>) sirven para elegir qué escenarios correr.</li></ul>`
    },
    'Cómo se organiza nuestro proyecto': {
      plus: `<p>Por qué separarlo así: cuando algo falla, sabes dónde mirar. Si el texto del escenario está mal, es el feature; si el paso no hace lo correcto, es el step; si no encuentra un botón, es la page. Cada problema tiene un solo lugar.</p>`,
      err: 'Poner los steps de todos los features en un solo archivo enorme. Divídelos por funcionalidad (login, compra, pago): Cucumber los carga todos igual.',
      more: `<table class="cmds">
<tr><td><code>npx cucumber-js --tags "@smoke"</code></td><td>Solo los escenarios con esa etiqueta.</td></tr>
<tr><td><code>npx cucumber-js --tags "not @wip"</code></td><td>Todos menos los que están en construcción.</td></tr>
<tr><td><code>npx cucumber-js --dry-run</code></td><td>Revisa que cada línea tenga su step, sin abrir el navegador.</td></tr>
</table>`
    },
    'World y hooks: dónde vive el navegador': {
      plus: `<p>Por qué un World nuevo por escenario: si un escenario deja el carro con productos o la sesión iniciada, el siguiente partiría «sucio» y podría fallar por algo que no tiene que ver con él. Empezar siempre desde cero hace que los resultados sean confiables.</p>`,
      err: 'Cerrar el navegador al final del último step en vez de en el <code>After</code>. Si el escenario falla antes, el navegador queda abierto y la máquina de CI se llena de procesos.',
      more: `<p>En el <code>After</code> puedes adjuntar una captura cuando el escenario falla. Aparece dentro del reporte HTML de Cucumber:</p>
<pre><code>const { After, Status } = require('@cucumber/cucumber');

After(async function ({ result }) {
  if (result?.status === Status.FAILED) {
    const captura = await this.page.screenshot();
    this.attach(captura, 'image/png');
  }
  await this.browser.close();
});</code></pre>`
    },
    'Step definitions: conectar el texto con el código': {
      plus: `<p>Escribe los steps para que se reutilicen. «When agrego {string} al carro» sirve para cualquier producto; «When agrego la mochila al carro» sirve para un solo escenario. Mientras más steps reutilizables tengas, más rápido escribes features nuevos sin tocar código.</p>`,
      err: 'Escribir en el feature una frase casi igual a la del step (un espacio, una tilde, «carro» y «carrito»). Cucumber no la encuentra y la marca como undefined.',
      more: `<p>Cuando un paso necesita varios datos, usa una tabla:</p>
<pre><code class="gherkin">When completo el registro con:
  | nombre | Tony Stark |
  | país   | EE.UU.     |</code></pre>
<pre><code>const { When } = require('@cucumber/cucumber');

When('completo el registro con:', async function (tabla) {
  const datos = tabla.rowsHash();   // { nombre: 'Tony Stark', 'país': 'EE.UU.' }
  await this.registro.completar(datos.nombre, datos['país']);
});</code></pre>`
    },
    'Pages dentro de Cucumber': {
      plus: `<p>Una prueba rápida para saber si un step está bien escrito: léelo sin mirar la page. Si se entiende qué hace para el negocio, va bien. Si ves selectores, posiciones o URLs, eso pertenece a la page.</p>`,
      err: 'Crear las pages con <code>new</code> dentro de cada step. Créalas una vez en el <code>Before</code> y guárdalas en <code>this</code>.',
      more: `<p>Haz que la page exponga localizadores, no textos ya leídos. Así el <code>Then</code> usa una aserción que espera:</p>
<pre><code>// Mejor: espera hasta que el total sea el correcto
await expect(this.carro.total).toHaveText('$39.980');
// Peor: lee el texto una vez y compara (la trampa de isVisible)
expect(await this.carro.total.textContent()).toBe('$39.980');</code></pre>`
    },
    'Otras formas de organizarlo': {
      plus: `<p>¿Cuál conviene en un proyecto nuevo? Si el negocio lee o escribe los escenarios, BDD con features aporta. Si solo los lee el equipo técnico, Playwright Test con Page Objects es más simple. playwright-bdd es un punto medio: features, pero con el ejecutor y el reporte de Playwright.</p>`,
      err: 'Mezclar estructuras en un mismo proyecto (algunos casos en features y otros en specs) sin una regla clara. El equipo no sabe dónde buscar ni qué comando ejecutar.',
      more: `<p>Si algún día el equipo pasa a playwright-bdd, los features quedan iguales. Cambian los steps, que reciben fixtures en vez de <code>this</code>, y el World desaparece porque Playwright abre y cierra el navegador.</p>`
    }
  }
};
for (const s of SECTIONS) {
  const m = SABER[s.id]; if (!m) continue;
  for (const l of s.lessons) { const x = m[l.t]; if (x) Object.assign(l, x); else console.warn('saber.js: sin complemento para', s.id, l.t); }
}
}
