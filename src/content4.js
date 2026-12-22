/* ------------------------------------------------------------------ */
{
  id: 4,
  title: 'Organizar una suite',
  blurb: 'Hooks, Page Objects y configuración para tests que se mantienen.',
  lessons: [
    {
      t: 'Agrupar con describe y hooks',
      body: `
<p class="lead">Cuando varios tests comparten la preparación (por ejemplo, iniciar sesión), la escribes una vez.</p>
<pre><code>test.describe('Carro de compras', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    // ...iniciar sesión
  });

  test('agregar un producto', async ({ page }) => { /* ... */ });
  test('quitar un producto', async ({ page }) => { /* ... */ });
});</code></pre>
<ul class="dl">
<li><code>test.describe</code> agrupa tests relacionados (como una suite en tu gestor de casos).</li>
<li><code>test.beforeEach</code> corre antes de <b>cada</b> test del grupo. Es la precondición.</li>
<li><code>test.afterEach</code> corre después de cada uno. Útil para limpiar datos.</li>
</ul>
<p class="tip">Aunque compartan el beforeEach, cada test recibe su propia página. El login se ejecuta otra vez para cada test.</p>`
    },
    {
      t: 'Page Object Model',
      body: `
<p class="lead">Un Page Object es una clase que representa una pantalla: guarda sus localizadores y las acciones que se pueden hacer en ella.</p>
<pre><code>class LoginPage {
  constructor(page) {
    this.page = page;
    this.usuario = page.getByLabel('Usuario');
    this.clave = page.getByLabel('Contraseña');
    this.ingresar = page.getByRole('button', { name: 'Ingresar' });
  }

  async abrir() {
    await this.page.goto('/login');
  }

  async iniciarSesion(usuario, clave) {
    await this.usuario.fill(usuario);
    await this.clave.fill(clave);
    await this.ingresar.click();
  }
}</code></pre>
<!--ts--><div class="tsnote"><p><b>Qué son los tipos.</b> Lo que va después de los dos puntos dice qué clase de dato es: <code>usuario: string</code> es un texto y <code>page: Page</code>, una página de Playwright. <code>readonly</code> marca un campo que no cambia.</p><p>No cambian lo que hace el test: sirven para que el editor te sugiera y te avise si te equivocas.</p></div><!--/ts-->
<p>Y el test se lee como un caso de prueba:</p>
<pre><code>const login = new LoginPage(page);
await login.abrir();
await login.iniciarSesion('standard_user', 'secret123');</code></pre>
<p class="tip">Si el botón cambia de nombre, lo corriges en un solo lugar y no en 40 tests. Deja las aserciones en el test, no dentro del Page Object.</p>`
    },
    {
      t: 'playwright.config.ts',
      body: `
<p class="lead">La configuración evita repetir cosas en cada test.</p>
<pre><code>export default defineConfig({
  testDir: './tests',
  retries: process.env.CI ? 2 : 0,
  reporter: 'html',
  use: {
    baseURL: 'https://qa.mi-app.cl',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
  ],
});</code></pre>
<ul class="dl">
<li><code>baseURL</code>: con esto escribes <code>page.goto('/login')</code> en vez de la URL completa. Cambias de ambiente en un solo lugar.</li>
<li><code>retries</code>: reintenta un test fallido. En CI ayuda con fallas de red, pero no esconde tests inestables: el reporte los marca como «flaky».</li>
<li><code>trace: 'on-first-retry'</code>: graba una traza completa cuando un test se reintenta.</li>
<li><code>projects</code>: ejecuta la misma suite en varios navegadores o dispositivos.</li>
</ul>`
    },
    {
      t: 'Depurar un test que falla',
      body: `
<p class="lead">Cuando un test falla no adivines. Mira lo que pasó.</p>
<table class="cmds">
<tr><td><code>npx playwright test --ui</code></td><td>Recorre el test paso a paso, con el DOM de cada momento.</td></tr>
<tr><td><code>npx playwright test --debug</code></td><td>Abre el inspector y pausa en cada acción.</td></tr>
<tr><td><code>await page.pause()</code></td><td>Pausa en esa línea para explorar a mano.</td></tr>
<tr><td><code>npx playwright show-trace trace.zip</code></td><td>Abre el Trace Viewer: línea de tiempo, capturas, red y consola.</td></tr>
</table>
<p>El <b>Trace Viewer</b> es tu mejor amigo con fallas que solo ocurren en CI: descargas la traza y ves exactamente qué vio el navegador en cada paso.</p>
<p class="tip">Lee el mensaje de error completo. Playwright dice qué localizador esperaba, cuánto esperó y qué encontró. «strict mode violation» y «Timeout» casi siempre son problemas de localizador.</p>`
    },
    {
      t: 'Tests independientes y datos',
      body: `
<p class="lead">Una suite sana se puede ejecutar en cualquier orden, en paralelo, cuantas veces quieras.</p>
<ul class="dl">
<li>Cada test crea los datos que necesita, o usa datos que nadie más modifica.</li>
<li>No uses el resultado de un test como precondición de otro.</li>
<li>Usa nombres únicos cuando creas registros: <code>\`Cliente \${Date.now()}\`</code>.</li>
<li>Las credenciales van en variables de entorno (<code>process.env.QA_PASSWORD</code>), no en el código.</li>
</ul>
<p class="tip">Para no iniciar sesión en cada test, Playwright puede guardar la sesión una vez (<code>storageState</code>) y reutilizarla. Es el siguiente paso cuando tu suite crezca.</p>`
    }
  ],
  quiz: [
    {
      type: 'mc',
      q: 'La configuración tiene <code>baseURL: \'https://qa.tienda.cl/app\'</code> (sin barra final). ¿A qué URL va <code>page.goto(\'/carro\')</code>?',
      opts: ['https://qa.tienda.cl/carro', 'https://qa.tienda.cl/app/carro', 'https://qa.tienda.cl/app//carro', 'Da error: con baseURL no se pueden usar rutas que empiezan con /'],
      a: 0,
      why: 'Playwright combina las URLs como lo hace el navegador: una ruta que empieza con <code>/</code> reemplaza todo el path. Para quedarte dentro de <code>/app</code>, usa baseURL con barra final (<code>.../app/</code>) y rutas sin barra inicial (<code>\'carro\'</code>).'
    },
    {
      type: 'blanks',
      q: 'Completa el Page Object y su uso.',
      code: `class InventarioPage {
  [[constructor]](page) {
    this.page = page;
    this.contador = page.[[getByTestId]]('cart-count');
  }

  async agregar(nombre) {
    await this.page
      .getByRole('listitem')
      .filter({ hasText: [[nombre]] })
      .getByRole('button', { name: 'Agregar al carro' })
      .click();
  }
}

test('agregar mochila', async ({ page }) => {
  const inventario = [[new]] InventarioPage(page);
  await page.goto('/inventario');
  [[await]] inventario.agregar('Mochila urbana');
  await expect(inventario.contador).toHaveText('1');
});`,
      why: 'El constructor recibe <code>page</code> y guarda localizadores. El método usa el parámetro <code>nombre</code> para filtrar, la clase se instancia con <code>new</code> y, como el método es <code>async</code>, su llamada lleva <code>await</code>.'
    },
    {
      type: 'mc',
      q: 'Con <code>retries: 2</code> en CI, un test falla en el primer intento y pasa en el segundo. ¿Qué muestra el reporte?',
      opts: ['Lo marca como «flaky»: pasó, pero no de forma consistente.', 'Lo marca como aprobado, sin diferencia con los demás.', 'Lo marca como fallido, porque falló una vez.', 'Lo marca como omitido.'],
      a: 0,
      why: 'Los reintentos no esconden el problema: Playwright reporta el test como flaky para que lo investigues. Con <code>trace: \'on-first-retry\'</code> tendrás la traza del intento.'
    },
    {
      type: 'multi',
      q: 'Marca las prácticas que hacen que los tests sean independientes entre sí.',
      opts: [
        'Que cada test inicie sesión en un beforeEach o use una sesión guardada.',
        'Que el test «editar cliente» use el cliente creado por el test anterior.',
        'Generar nombres únicos para los datos que el test crea.',
        'Forzar que los tests corran siempre en el mismo orden con workers: 1 para que no se pisen.',
        'Limpiar en afterEach los datos que el test creó.'
      ],
      a: [0, 2, 4],
      why: 'Depender del test anterior o forzar un orden fijo oculta dependencias: el día que un test falle o corra solo, el resto cae en cadena.'
    },
    {
      type: 'order',
      q: 'Ordena el archivo para que cada test del grupo parta con la sesión iniciada.',
      items: [
        "test.describe('Inventario', () => {",
        "  test.beforeEach(async ({ page }) => {",
        "    const login = new LoginPage(page);",
        "    await login.abrir();",
        "    await login.iniciarSesion('standard_user', 'secret123');",
        "  });",
        "  test('muestra el título', async ({ page }) => {",
        "    await expect(page.getByRole('heading', { name: 'Inventario' })).toBeVisible();",
        "  });",
        "});"
      ],
      fixed: [0, 9],
      same: [[5, 8]],
      why: 'El beforeEach va dentro del describe y antes de los tests. Dentro de él, primero se crea el Page Object, luego se abre la página y luego se inicia sesión.'
    },
    {
      type: 'mc',
      q: 'Un test pasa en tu computador pero falla en CI con «Timeout 5000ms exceeded». ¿Cuál es el mejor primer paso?',
      opts: ['Abrir la traza del intento fallido en el Trace Viewer para ver qué mostraba la página en ese paso.', 'Subir el timeout global a 60 segundos.', 'Agregar waitForTimeout(3000) antes del paso que falla.', 'Marcarlo con test.skip hasta que se arregle solo.'],
      a: 0,
      why: 'La traza muestra capturas, DOM, red y consola de ese momento exacto. Subir tiempos o agregar pausas tapa el síntoma sin saber la causa.'
    },
    {
      type: 'code',
      q: 'Construye un Page Object y úsalo en un beforeEach.',
      task: `<p>Escribe:</p>
<ol><li>Una clase <code>LoginPage</code> con un método que inicie sesión (usuario <b>standard_user</b>, clave <b>secret123</b>)</li>
<li>Un <code>test.describe</code> con un <code>beforeEach</code> que use tu clase para abrir <code>/login</code> e iniciar sesión</li>
<li>Test 1: verifica que el título <b>Inventario</b> es visible</li>
<li>Test 2: agrega <b>Mochila urbana</b> y verifica que el contador del carro muestra <b>1</b></li></ol>`,
      app: 'tienda',
      start: `import { test, expect } from '@playwright/test';

class LoginPage {
  constructor(page) {
    this.page = page;
  }
}

test.describe('Tienda con sesión iniciada', () => {

});`,
      reqs: [
        { t: 'Define la clase LoginPage con un método async', f: (r, H) => H.code(r, /class\s+LoginPage[\s\S]*(async\s+\w+\s*\(|=\s*async\b)/) },
        { t: 'Usa new LoginPage(page) dentro de test.beforeEach para iniciar sesión', f: (r, H) => H.code(r, /beforeEach\s*\([\s\S]*new\s+LoginPage\s*\(/) && r.tests.every(t => t.entries.some(e => e.fase === 'before' && e.el?.id === 'p' && e.status === 'ok')) },
        { t: 'Ejecuta al menos 2 tests y en cada uno se inicia sesión', f: r => r.tests.length >= 2 && r.tests.every(t => t.entries.some(e => e.type === 'action' && e.name === 'fill' && e.el?.id === 'p' && e.status === 'ok')) },
        { t: 'Un test verifica que el título «Inventario» es visible', f: (r, H) => H.dice(r, 'h1', 'Inventario') },
        { t: 'Un test agrega «Mochila urbana» y verifica el contador en 1', f: (r, H) => r.tests.some(t => t.state.cart?.join() === 'mochila' && H.dice(t, '[data-testid=cart-count]', '1')) }
      ],
      hint: 'En el beforeEach: <code>const login = new LoginPage(page); await login.abrir(); await login.iniciarSesion(\'standard_user\', \'secret123\');</code>. Como después del login la app cambia de página, puedes esperar la URL con <code>await expect(page).toHaveURL(/inventario/)</code> al final del beforeEach.',
      sol: `import { test, expect } from '@playwright/test';

class LoginPage {
  constructor(page) {
    this.page = page;
    this.usuario = page.getByLabel('Usuario');
    this.clave = page.getByLabel('Contraseña');
    this.ingresar = page.getByRole('button', { name: 'Ingresar' });
  }
  async abrir() {
    await this.page.goto('/login');
  }
  async iniciarSesion(usuario, clave) {
    await this.usuario.fill(usuario);
    await this.clave.fill(clave);
    await this.ingresar.click();
  }
}

test.describe('Tienda con sesión iniciada', () => {
  test.beforeEach(async ({ page }) => {
    const login = new LoginPage(page);
    await login.abrir();
    await login.iniciarSesion('standard_user', 'secret123');
    await expect(page).toHaveURL(/inventario/);
  });

  test('muestra el inventario', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Inventario' })).toBeVisible();
  });

  test('agrega la mochila al carro', async ({ page }) => {
    await page.getByRole('listitem').filter({ hasText: 'Mochila urbana' })
      .getByRole('button', { name: 'Agregar al carro' }).click();
    await expect(page.getByTestId('cart-count')).toHaveText('1');
  });
});`
    }
  ]
},
