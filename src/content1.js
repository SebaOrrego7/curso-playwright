/* ===== Contenido del curso ===== */
const URLX = Engine.BASE;
const el = {
  h1: (e, t) => e.tagName === 'H1' && Engine.norm(e.textContent) === t,
  id: id => e => e.id === id,
  tid: id => e => e.dataset?.testid === id
};

const SECTIONS = [
/* ------------------------------------------------------------------ */
{
  id: 1,
  title: 'Tu primer test',
  blurb: 'De caso de prueba manual a un test que se ejecuta solo.',
  lessons: [
    {
      t: 'Lo que ya sabes sirve',
      body: `
<p class="lead">Un caso de prueba manual tiene pasos y un resultado esperado. Un test de Playwright tiene exactamente lo mismo, escrito para que lo ejecute el navegador.</p>
<div class="map">
  <div><h4>Caso manual</h4><ol><li>Abrir la página de login</li><li>Escribir usuario y contraseña</li><li>Presionar «Ingresar»</li></ol><p class="exp">Resultado esperado: se muestra el inventario</p></div>
  <div><h4>Test de Playwright</h4><ol><li><code>page.goto()</code></li><li><code>fill()</code> en cada campo</li><li><code>click()</code> en el botón</li></ol><p class="exp"><code>expect(page).toHaveURL(...)</code></p></div>
</div>
<p>Los pasos son <b>acciones</b>. El resultado esperado es una <b>aserción</b>. Si la aserción no se cumple, el test falla, igual que cuando marcas un caso como fallido.</p>
<p class="tip">Tu ventaja como QA funcional: ya sabes <i>qué</i> probar. Este curso te enseña a decirle al navegador <i>cómo</i>.</p>`
    },
    {
      t: 'Instalar y ejecutar',
      body: `
<p class="lead">Necesitas Node.js instalado. Luego, en una carpeta vacía:</p>
<pre><code>npm init playwright@latest</code></pre>
<p>El asistente te pregunta el lenguaje (elige TypeScript o JavaScript), la carpeta de tests y si quieres instalar los navegadores. Te deja esto:</p>
<pre><code>tests/              ← aquí van tus archivos *.spec.ts
playwright.config.ts ← configuración (navegadores, URL base, reintentos)
package.json</code></pre>
<p>Los comandos que usarás todos los días:</p>
<table class="cmds">
<tr><td><code>npx playwright test</code></td><td>Ejecuta todos los tests, sin ventana (headless) y en paralelo.</td></tr>
<tr><td><code>npx playwright test --ui</code></td><td>Abre el modo UI: ves cada paso, el DOM y puedes re-ejecutar.</td></tr>
<tr><td><code>npx playwright test --headed</code></td><td>Muestra el navegador mientras corre.</td></tr>
<tr><td><code>npx playwright test login.spec.ts</code></td><td>Ejecuta solo un archivo.</td></tr>
<tr><td><code>npx playwright show-report</code></td><td>Abre el reporte HTML de la última ejecución.</td></tr>
</table>`
    },
    {
      t: 'Anatomía de un test',
      body: `
<p class="lead">Lee este test línea por línea. Todo lo que viene después en el curso se construye sobre esta forma.</p>
<pre><code>import { test, expect } from '@playwright/test';

test('login con usuario válido', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Usuario').fill('standard_user');
  await page.getByLabel('Contraseña').fill('secret123');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/inventario/);
});</code></pre>
<ul class="dl">
<li><code>import { test, expect }</code> trae las dos herramientas principales.</li>
<li><code>test('nombre', ...)</code> define un caso. El nombre aparece en el reporte: escríbelo como un caso de prueba.</li>
<li><code>async ({ page }) =&gt;</code> recibe <code>page</code>, una pestaña nueva y limpia para este test.</li>
<li><code>page.getByLabel(...)</code> encuentra un elemento. <code>.fill()</code> actúa sobre él.</li>
<li><code>expect(...)</code> verifica el resultado esperado.</li>
</ul>
<p class="tip">Cada test recibe su propio navegador aislado (cookies y sesión nuevas). Un test nunca debe depender de que otro se haya ejecutado antes.</p>`
    },
    {
      t: 'async y await',
      body: `
<p class="lead">El navegador tarda en responder. <code>await</code> le dice al test: «espera a que esto termine antes de seguir».</p>
<pre><code>// ✗ Sin await: el test sigue de largo y termina antes que el clic
page.getByRole('button', { name: 'Ingresar' }).click();

// ✓ Con await: espera a que el clic ocurra
await page.getByRole('button', { name: 'Ingresar' }).click();</code></pre>
<p>Regla práctica: <b>toda línea que empieza con <code>page.</code> o con <code>expect(</code> sobre la página lleva <code>await</code></b>. Y para poder usar <code>await</code>, la función del test debe ser <code>async</code>.</p>
<p>Olvidar un <code>await</code> es el error número uno al empezar. A veces el test pasa igual por casualidad y falla al día siguiente: eso se llama un test <b>inestable</b> (flaky).</p>
<p class="tip">En el laboratorio de este curso, si olvidas un <code>await</code> el test falla y te dice en qué línea.</p>`
    },
    {
      t: 'Codegen: grabar para aprender',
      body: `
<p class="lead">Playwright puede grabar lo que haces en el navegador y escribir el código por ti.</p>
<pre><code>npx playwright codegen https://tu-app.cl</code></pre>
<p>Se abren dos ventanas: el navegador y el inspector con el código que se va generando. También puedes grabar desde la extensión de VS Code con «Record new».</p>
<p>Úsalo para descubrir localizadores y aprender la sintaxis, no para entregar tests sin revisar. Codegen:</p>
<ul class="dl">
<li>Graba acciones, pero agrega pocas aserciones: el resultado esperado lo decides tú.</li>
<li>No sabe qué datos son de prueba y cuáles son fijos.</li>
<li>No organiza el código en pasos reutilizables.</li>
</ul>
<p class="tip">Flujo recomendado: graba, copia el código, agrega las aserciones de tu caso de prueba y ejecútalo con <code>--ui</code> para revisarlo.</p>`
    }
  ],
  quiz: [
    {
      type: 'mc',
      q: 'Ejecutas <code>npx playwright test</code> y no ves ninguna ventana del navegador. ¿Por qué?',
      opts: [
        'Por defecto los tests corren en modo headless (sin ventana visible).',
        'Falta instalar los navegadores con npm install.',
        'El test falló antes de abrir el navegador.',
        'Solo se abre la ventana si el test usa page.goto() con una URL completa.'
      ],
      a: 0,
      why: 'Playwright corre headless por defecto porque es más rápido y es como corre en CI. Para ver el navegador usa <code>--headed</code> o, mejor para aprender, <code>--ui</code>.'
    },
    {
      type: 'blanks',
      q: 'Completa la estructura del test para que sea válida.',
      code: `import { [[test]], [[expect]] } from '@playwright/test';

test('ver inventario', [[async]] ({ [[page]] }) => {
  [[await]] page.goto('/inventario');
  await [[expect]](page.getByRole('heading', { name: 'Inventario' })).toBeVisible();
});`,
      why: 'Se importan <code>test</code> y <code>expect</code>; la función es <code>async</code> y recibe <code>{ page }</code>; cada interacción con la página lleva <code>await</code>.'
    },
    {
      type: 'bug',
      q: 'Este test a veces pasa y a veces falla. Marca la línea que lo hace inestable.',
      lines: [
        "test('agregar al carro', async ({ page }) => {",
        "  await page.goto('/inventario');",
        "  page.getByRole('button', { name: 'Agregar al carro' }).first().click();",
        "  await expect(page.getByTestId('cart-count')).toHaveText('1');",
        "});"
      ],
      a: [2],
      why: 'Al clic le falta <code>await</code>. La acción se lanza pero el test no espera a que termine; según la velocidad de la máquina, la aserción corre antes o después del clic.'
    },
    {
      type: 'order',
      q: 'Ordena las líneas para que el test reproduzca este caso: «Ingresar con usuario válido y ver el inventario».',
      items: [
        "test('login válido', async ({ page }) => {",
        "  await page.goto('/login');",
        "  await page.getByLabel('Usuario').fill('standard_user');",
        "  await page.getByLabel('Contraseña').fill('secret123');",
        "  await page.getByRole('button', { name: 'Ingresar' }).click();",
        "  await expect(page).toHaveURL(/inventario/);",
        "});"
      ],
      fixed: [0, 6],
      same: [[2, 3]],
      why: 'Primero se navega, luego se completan los campos (usuario y contraseña pueden ir en cualquier orden), luego el clic y al final la aserción, igual que en tu caso manual.'
    },
    {
      type: 'multi',
      q: 'Marca todas las afirmaciones correctas sobre cómo corre Playwright Test.',
      opts: [
        'Cada test recibe un contexto de navegador nuevo: no comparte cookies ni sesión con otros tests.',
        'Por defecto, los archivos de test se ejecutan en paralelo usando varios workers.',
        'Si un test inicia sesión, el siguiente test del archivo ya parte con la sesión iniciada.',
        'El reporte HTML se puede abrir con npx playwright show-report.',
        'El nombre del test es solo para el programador; no aparece en ningún reporte.'
      ],
      a: [0, 1, 3],
      why: 'El aislamiento es la base: cada test parte limpio, por eso no deben depender entre sí. El nombre del test sí aparece en el reporte, así que escríbelo como un caso de prueba.'
    },
    {
      type: 'mc',
      q: 'Grabaste un flujo con codegen y el código no tiene ningún <code>expect</code>. ¿Qué pasa si lo ejecutas tal cual?',
      opts: [
        'Pasa mientras las acciones se puedan hacer, aunque la app muestre un error: no verifica ningún resultado.',
        'Falla, porque todo test necesita al menos un expect.',
        'Playwright agrega aserciones automáticas por cada clic.',
        'No se ejecuta: codegen genera código que solo funciona dentro del inspector.'
      ],
      a: 0,
      why: 'Sin aserciones el test solo comprueba que pudo hacer clic y escribir. Es como ejecutar un caso manual sin mirar el resultado esperado.'
    },
    {
      type: 'code',
      q: 'Automatiza tu primer caso de prueba.',
      task: `<p>En la app de la derecha, escribe un test que:</p>
<ol><li>Abra <code>/login</code></li><li>Ingrese con el usuario <b>standard_user</b> y la contraseña <b>secret123</b></li><li>Verifique que la URL termina en <code>/inventario</code></li></ol>
<p class="small">Pista de lectura: los campos tienen etiqueta (label) visible y el botón dice «Ingresar».</p>`,
      app: 'tienda',
      start: `import { test, expect } from '@playwright/test';

test('login con usuario válido', async ({ page }) => {
  // Escribe aquí los pasos

});`,
      reqs: [
        { t: 'Abre la página /login', f: (r, H) => H.has(r, e => e.type === 'goto' && /\/login$/.test(e.url)) },
        { t: 'Escribe standard_user en el campo Usuario', f: (r, H) => H.act(r, 'fill', el.id('u'), 'standard_user') },
        { t: 'Escribe secret123 en el campo Contraseña', f: (r, H) => H.act(r, 'fill', el.id('p'), 'secret123') },
        { t: 'Hace clic en «Ingresar»', f: (r, H) => H.act(r, 'click', e => /Ingresar/.test(e.textContent)) },
        { t: 'Verifica la URL con expect(page).toHaveURL()', f: (r, H) => H.assert(r, 'toHaveURL') }
      ],
      hint: 'Para la URL puedes usar una expresión regular: <code>await expect(page).toHaveURL(/inventario/)</code>. Recuerda: después del clic la app tarda un poco en cambiar de página, y toHaveURL espera sola.',
      sol: `import { test, expect } from '@playwright/test';

test('login con usuario válido', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Usuario').fill('standard_user');
  await page.getByLabel('Contraseña').fill('secret123');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/inventario/);
});`
    },
    {
      type: 'code',
      q: 'Automatiza el caso negativo.',
      task: `<p>Caso: «Login con contraseña incorrecta muestra un mensaje de error».</p>
<ol><li>Abre <code>/login</code></li><li>Usa <b>standard_user</b> con la contraseña <b>clave_mala</b></li><li>Verifica que aparece el mensaje <b>Usuario o contraseña incorrectos</b></li><li>Verifica que sigues en <code>/login</code></li></ol>`,
      app: 'tienda',
      start: `import { test, expect } from '@playwright/test';

test('login con contraseña incorrecta', async ({ page }) => {

});`,
      reqs: [
        { t: 'Ingresa standard_user y clave_mala', f: (r, H) => H.act(r, 'fill', el.id('u'), 'standard_user') && H.act(r, 'fill', el.id('p'), 'clave_mala') },
        { t: 'Hace clic en «Ingresar»', f: (r, H) => H.act(r, 'click', e => /Ingresar/.test(e.textContent)) },
        { t: 'Verifica el texto exacto del mensaje de error', f: (r, H) => H.assert(r, ['toHaveText', 'toContainText'], e => e.el && e.el.getAttribute('role') === 'alert' && Engine.norm(e.el.textContent) === 'Usuario o contraseña incorrectos') },
        { t: 'Verifica que la URL sigue siendo /login', f: (r, H) => H.assert(r, 'toHaveURL', e => /login/.test(String(e.expected))) }
      ],
      hint: 'El mensaje tiene <code>role="alert"</code>, así que puedes encontrarlo con <code>page.getByRole(\'alert\')</code> y verificarlo con <code>toHaveText()</code>.',
      sol: `import { test, expect } from '@playwright/test';

test('login con contraseña incorrecta', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Usuario').fill('standard_user');
  await page.getByLabel('Contraseña').fill('clave_mala');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page.getByRole('alert')).toHaveText('Usuario o contraseña incorrectos');
  await expect(page).toHaveURL(/login/);
});`
    }
  ]
},
