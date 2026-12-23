/* ===== Sección 6: Proyecto final con Cucumber.js + Playwright (estructura del equipo) ===== */
{
const F = (r, name) => Engine.H.limpio(r, name);
const total = (r, H, n) => H.dice(r, '[data-testid=total]', n);
const sameFile = (r, q, name) => Engine.norm(r.files?.[name]) === Engine.norm(q.files.find(f => f.name === name).start);

/* ---------- archivos compartidos ---------- */
const LOGIN_PAGE = `const BASE = 'https://demo.qa-lab.cl';

class LoginPage {
  constructor(page) {
    this.page = page;
    this.usuario = page.getByLabel('Usuario');
    this.clave = page.getByLabel('Contraseña');
    this.boton = page.getByRole('button', { name: 'Ingresar' });
    this.error = page.getByRole('alert');
  }

  async abrir() {
    await this.page.goto(BASE + '/login');
  }

  async ingresar(usuario, clave) {
    await this.usuario.fill(usuario);
    await this.clave.fill(clave);
    await this.boton.click();
  }
}

module.exports = { LoginPage };`;

const INV_PAGE = `class InventarioPage {
  constructor(page) {
    this.page = page;
    this.titulo = page.getByRole('heading', { name: 'Inventario' });
    this.contador = page.getByTestId('cart-count');
  }

  async agregar(nombre) {
    await this.page.getByRole('listitem').filter({ hasText: nombre })
      .getByRole('button', { name: 'Agregar al carro' }).click();
  }

  async irAlCarro() {
    await this.page.getByRole('link', { name: 'Carro' }).click();
  }
}

module.exports = { InventarioPage };`;

const CARRO_PAGE = `class CarroPage {
  constructor(page) {
    this.page = page;
    this.productos = page.getByRole('listitem');
    this.total = page.getByTestId('total');
    this.mensaje = page.getByRole('status');
  }

  async eliminar(nombre) {
    await this.productos.filter({ hasText: nombre })
      .getByRole('button', { name: 'Eliminar' }).click();
  }

  async finalizar() {
    await this.page.getByRole('button', { name: 'Finalizar compra' }).click();
  }
}

module.exports = { CarroPage };`;

const WORLD_HEAD = `const { setWorldConstructor, World, Before, After } = require('@cucumber/cucumber');
const { chromium } = require('playwright');
const { LoginPage } = require('../../pages/LoginPage');
const { InventarioPage } = require('../../pages/InventarioPage');
const { CarroPage } = require('../../pages/CarroPage');

class CustomWorld extends World {
  constructor(options) {
    super(options);
  }
}

setWorldConstructor(CustomWorld);
`;
const WORLD_FULL = WORLD_HEAD + `
// Antes de cada escenario: navegador nuevo, página nueva y las pages listas
Before(async function () {
  this.browser = await chromium.launch();
  this.page = await this.browser.newPage();
  this.login = new LoginPage(this.page);
  this.inventario = new InventarioPage(this.page);
  this.carro = new CarroPage(this.page);
});

// Después de cada escenario: se cierra todo
After(async function () {
  await this.browser.close();
});`;

const WORLD_LOGIN = `const { setWorldConstructor, World, Before, After } = require('@cucumber/cucumber');
const { chromium } = require('playwright');
const { LoginPage } = require('../../pages/LoginPage');

class CustomWorld extends World {
  constructor(options) {
    super(options);
  }
}

setWorldConstructor(CustomWorld);

Before(async function () {
  this.browser = await chromium.launch();
  this.page = await this.browser.newPage();
  this.login = new LoginPage(this.page);
});

After(async function () {
  await this.browser.close();
});`;

const STEPS_HEAD = `const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
`;

SECTIONS.push({
  id: 6,
  title: 'Proyecto final: BDD con Cucumber',
  blurb: 'Feature, steps, pages y World: la estructura que usa nuestro equipo con Cucumber.js y Playwright.',
  draw: 6,
  lessons: [
    {
      t: 'BDD y Gherkin: el caso de prueba en palabras',
      body: `
<p class="lead">En BDD el caso de prueba se escribe en lenguaje natural, en un archivo <code>.feature</code>. Cucumber lo lee y ejecuta el código que corresponde a cada línea.</p>
<pre><code class="gherkin">Feature: Inicio de sesión

  Scenario: Login con contraseña incorrecta
    Given que estoy en la página de login
    When ingreso el usuario "standard_user" y la clave "mala123"
    Then veo el mensaje de error "Usuario o contraseña incorrectos"</code></pre>
<div class="map">
  <div><h4>Las palabras clave</h4><ul><li><b>Given</b>: la precondición</li><li><b>When</b>: la acción del usuario</li><li><b>Then</b>: el resultado esperado</li><li><b>And</b> / <b>But</b>: continúan el paso anterior</li></ul></div>
  <div><h4>Inglés y español</h4><p>En el equipo usamos las palabras clave en inglés y el texto de cada paso en español. Cucumber también acepta palabras clave en español (<code>Dado</code>, <code>Cuando</code>, <code>Entonces</code>) si la primera línea del archivo es <code># language: es</code>, pero sin mezclar los dos idiomas.</p></div>
</div>
<p class="tip">Escribe el comportamiento, no los clics. «When agrego "Mochila urbana" al carro» se entiende sin conocer la pantalla. «When hago clic en el tercer botón azul» se rompe con el primer rediseño.</p>`
    },
    {
      t: 'Cómo se organiza nuestro proyecto',
      body: `
<p class="lead">En nuestro equipo usamos <b>Cucumber.js + Playwright con World</b>. Cada archivo tiene una sola responsabilidad:</p>
<pre class="tree">proyecto/
├── cucumber.js                 configuración: dónde están features y steps
├── features/
│   ├── compra.feature          QUÉ se prueba, en Gherkin
│   ├── step_definitions/
│   │   └── compra.steps.js     CÓMO se ejecuta cada línea del feature
│   └── support/
│       └── world.js            World y hooks: abre y cierra el navegador
└── pages/
    ├── LoginPage.js            localizadores y acciones de cada pantalla
    ├── InventarioPage.js
    └── CarroPage.js</pre>
<pre><code>// cucumber.js
module.exports = {
  default: {
    paths: ['features/**/*.feature'],
    require: ['features/step_definitions/**/*.js', 'features/support/**/*.js'],
    format: ['progress', 'html:reports/cucumber.html']
  }
};</code></pre>
<!--ts--><p>En un proyecto nuevo, instala lo necesario con <code>npm i -D @cucumber/cucumber @playwright/test playwright tsx</code> y el navegador con <code>npx playwright install chromium</code>. Cucumber no lee TypeScript por sí solo: <code>tsx</code>, que se carga en <code>requireModule</code>, lo hace posible.</p><!--/ts-->
<!--js--><p>En un proyecto nuevo, instala lo necesario con <code>npm i -D @cucumber/cucumber @playwright/test playwright</code> y el navegador con <code>npx playwright install chromium</code>.</p><!--/js-->
<p>Se ejecuta con <code>npx cucumber-js</code>. Para correr solo algunos escenarios, filtra por nombre: <code>npx cucumber-js --name "Compra"</code>. Pasar la ruta de un archivo no sirve aquí: se suma a los <code>paths</code> de la configuración y corren todos los features.</p>
<p class="tip">Ojo: aquí no se usa <code>npx playwright test</code>. Quien ejecuta es Cucumber; Playwright solo maneja el navegador.</p>`
    },
    {
      t: 'World y hooks: dónde vive el navegador',
      body: `
<p class="lead">El <b>World</b> es un objeto nuevo para cada escenario. Dentro de los hooks y de los steps se llega a él con <code>this</code>.</p>
<pre><code>// features/support/world.js
const { setWorldConstructor, World, Before, After } = require('@cucumber/cucumber');
const { chromium } = require('playwright');

class CustomWorld extends World {
  constructor(options) {
    super(options);
  }
}
setWorldConstructor(CustomWorld);

Before(async function () {
  this.browser = await chromium.launch();
  this.page = await this.browser.newPage();
  this.login = new LoginPage(this.page);
});

After(async function () {
  await this.browser.close();
});</code></pre>
<!--ts--><div class="tsnote"><p><b>Los tipos en el World.</b> <code>login!: LoginPage;</code> declara el campo; el <code>!</code> avisa que su valor llega después, en el <code>Before</code>.</p><p><code>this: CustomWorld</code> le dice al editor qué hay en <code>this</code>. No es un parámetro que tengas que pasar. <code>IWorldOptions</code> viene de Cucumber: se copia tal cual.</p></div><!--/ts-->
<div class="map">
  <div><h4>Before</h4><p>Corre antes de cada escenario. Crea el navegador, la página y las pages, y los guarda en <code>this</code>.</p></div>
  <div><h4>After</h4><p>Corre después de cada escenario, aunque haya fallado. Cierra el navegador para que el siguiente parta limpio.</p></div>
</div>
<p class="tip">En proyectos grandes el navegador se abre una sola vez en <code>BeforeAll</code> y en cada <code>Before</code> se crea un contexto nuevo con <code>browser.newContext()</code>. La idea es la misma: cada escenario empieza sin sesión ni carro.</p>`
    },
    {
      t: 'Step definitions: conectar el texto con el código',
      body: `
<p class="lead">Cada línea del feature busca un step definition cuyo texto coincida. Los valores entre comillas se capturan con <code>{string}</code>.</p>
<pre><code>// features/step_definitions/compra.steps.js
const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');

When('agrego {string} al carro', async function (producto) {
  await this.inventario.agregar(producto);
});

Then('el total es {string}', async function (texto) {
  await expect(this.carro.total).toHaveText(texto);
});</code></pre>
<div class="map">
  <div><h4>Reglas que no se negocian</h4><ul><li>Usa <code>async function</code>, nunca <code>=&gt;</code>. Una función flecha no recibe el World y <code>this</code> queda vacío.</li><li>Cada acción lleva <code>await</code>.</li><li>Un mismo step sirve para <code>Given</code>, <code>When</code> o <code>And</code>: Cucumber compara solo el texto.</li></ul></div>
  <div><h4>Parámetros</h4><ul><li><code>{string}</code>: texto entre comillas</li><li><code>{int}</code>: número entero</li><li><code>{float}</code>: número con decimales</li><li><code>{word}</code>: una palabra sin espacios</li></ul></div>
</div>
<p>Si una línea no coincide con ningún step, Cucumber la marca como <b>undefined</b> y te sugiere el código para crearlo. Si coincide con dos, la marca como <b>ambigua</b>.</p>`
    },
    {
      t: 'Pages dentro de Cucumber',
      body: `
<p class="lead">Las pages son las mismas clases de la sección 4. Lo que cambia es quién las usa: ahora las llama el step, no el test.</p>
<div class="map">
  <div><h4>El step</h4><p>Traduce la frase del negocio a llamadas de pages y hace la verificación en los <b>Then</b>. No conoce localizadores.</p></div>
  <div><h4>La page</h4><p>Sabe cómo encontrar cada elemento y cómo hacer cada acción. No tiene <code>expect</code>: solo actúa y expone localizadores.</p></div>
</div>
<pre><code>// Mal: el step sabe demasiado de la pantalla
When('agrego {string} al carro', async function (producto) {
  await this.page.locator('.a-grid li:nth-child(1) button').click();
});

// Bien: el step habla el idioma del negocio
When('agrego {string} al carro', async function (producto) {
  await this.inventario.agregar(producto);
});</code></pre>
<p class="tip">Si mañana cambia el botón «Agregar al carro», se corrige en <code>InventarioPage</code> y todos los escenarios vuelven a funcionar sin tocar un solo feature.</p>`
    },
    {
      t: 'Otras formas de organizarlo',
      body: `
<p class="lead">Nuestro equipo trabaja con Cucumber.js + World. Vas a encontrar otras dos estructuras en otros proyectos y conviene reconocerlas.</p>
<table class="cmp">
  <thead><tr><th></th><th>Cucumber.js + World <span class="pill">nuestro equipo</span></th><th>Playwright Test + Page Objects</th><th>playwright-bdd</th></tr></thead>
  <tbody>
    <tr><th>Casos escritos en</th><td>Archivos <code>.feature</code></td><td>Código <code>.spec.ts</code></td><td>Archivos <code>.feature</code></td></tr>
    <tr><th>Quién ejecuta</th><td><code>npx cucumber-js</code></td><td><code>npx playwright test</code></td><td><code>npx bddgen</code> y luego <code>npx playwright test</code></td></tr>
    <tr><th>Cómo llega la página</th><td><code>this.page</code> desde el World</td><td>Fixture <code>{ page }</code></td><td>Fixture <code>{ page }</code> en cada step</td></tr>
    <tr><th>Abrir y cerrar navegador</th><td>Tú, en <code>Before</code> y <code>After</code></td><td>Playwright, automático</td><td>Playwright, automático</td></tr>
  </tbody>
</table>
<p>El mismo paso, escrito de las tres formas:</p>
<pre><code>// Cucumber.js + World (lo que usamos)
When('agrego {string} al carro', async function (producto) {
  await this.inventario.agregar(producto);
});

// Playwright Test + Page Objects (sección 4): no hay feature
test('agregar al carro', async ({ page }) => {
  await new InventarioPage(page).agregar('Mochila urbana');
});

// playwright-bdd: mismo feature, pero el step recibe fixtures
const { Given, When, Then } = createBdd();
When('agrego {string} al carro', async ({ page }, producto) => {
  await new InventarioPage(page).agregar(producto);
});</code></pre>
<p class="tip">Lo que aprendiste de localizadores, auto-wait y aserciones sirve igual en las tres. Solo cambia dónde se escribe el caso y cómo llega la página al código.</p>`
    }
  ],
  quiz: [
    {
      type: 'mc',
      q: 'En nuestro proyecto los steps se escriben con <code>async function () { … }</code> y no con <code>async () =&gt; { … }</code>. ¿Por qué?',
      opts: [
        'Porque con una función flecha <code>this</code> no apunta al World, así que <code>this.page</code> no existe.',
        'Porque las funciones flecha no pueden usar <code>await</code>.',
        'Porque Cucumber solo acepta funciones con nombre.',
        'Es solo una convención de estilo; las dos funcionan igual.'
      ],
      a: 0,
      why: 'Cucumber llama a cada step con el World como <code>this</code>. Una función flecha ignora ese <code>this</code>, y el primer <code>this.page</code> o <code>this.login</code> falla con «Cannot read properties of undefined».'
    },
    {
      type: 'mc',
      q: 'Ejecutas <code>npx cucumber-js</code> y un paso aparece como <b>undefined</b>, con un bloque de código sugerido. ¿Qué significa?',
      opts: [
        'Ningún step definition coincide con el texto de esa línea del feature.',
        'El elemento que busca el paso no existe en la página.',
        'Al World le falta la propiedad <code>page</code>.',
        'La aserción del paso devolvió <code>undefined</code>.'
      ],
      a: 0,
      why: 'Undefined es un problema de texto, no de la página: la frase del feature no coincide con ninguna expresión registrada. Basta una palabra distinta, como «carrito» en vez de «carro», o quitar las comillas a un <code>{string}</code>.'
    },
    {
      type: 'blanks',
      lang: 'gherkin',
      q: 'Completa las palabras clave de este feature, como las escribimos en el equipo.',
      code: `[[Feature]]: Carro de compras

  [[Background]]:
    Given que inicié sesión como "standard_user" con la clave "secret123"

  [[Scenario|Example]]: Eliminar un producto
    [[Given]] que tengo "Gorro de lana" en el carro
    [[When]] elimino "Gorro de lana"
    [[Then]] veo el mensaje "Tu carro está vacío"`,
      why: '<b>Feature</b> abre el archivo y <b>Background</b> se repite antes de cada escenario. En el escenario, <b>Given</b> es la precondición, <b>When</b> la acción y <b>Then</b> el resultado.'
    },
    {
      type: 'order',
      lang: 'gherkin',
      q: 'Ordena el escenario para que sea un caso de prueba claro.',
      items: [
        'Scenario: Compra de un producto',
        '  Given que inicié sesión como "standard_user" con la clave "secret123"',
        '  When agrego "Botella térmica" al carro',
        '  And abro el carro',
        '  And finalizo la compra',
        '  Then veo el mensaje "¡Gracias por tu compra!"'
      ],
      fixed: [0],
      why: 'Primero la precondición (Given), luego las acciones en el orden en que las haría una persona (When y sus And) y al final el resultado esperado (Then).'
    },
    {
      type: 'multi',
      q: 'El step es <code>When(\'agrego {string} al carro\', …)</code>. Marca las líneas del feature que lo ejecutan.',
      opts: [
        '<code>When agrego "Mochila urbana" al carro</code>',
        '<code>And agrego "Gorro de lana" al carro</code>',
        '<code>When agrego Mochila urbana al carro</code>',
        '<code>When agrego "Mochila urbana" al carrito</code>',
        '<code>Given agrego "Botella térmica" al carro</code>'
      ],
      a: [0, 1, 4],
      why: 'La palabra clave (Given, When, And) no importa para la coincidencia: solo el texto. <code>{string}</code> exige comillas, y «carrito» no es «carro».'
    },
    {
      type: 'bug',
      q: 'Este archivo de steps falla. Marca las dos líneas con problemas.',
      multi: true,
      lines: [
        "const { When, Then } = require('@cucumber/cucumber');",
        "const { expect } = require('@playwright/test');",
        "",
        "When('agrego {string} al carro', async (producto) => {",
        "  await this.inventario.agregar(producto);",
        "});",
        "",
        "Then('el total es {string}', async function (texto) {",
        "  expect(this.carro.total).toHaveText(texto);",
        "});"
      ],
      a: [3, 8],
      why: 'La línea 4 usa una función flecha, así que <code>this</code> no es el World. La línea 9 no tiene <code>await</code>: el step termina antes de que la aserción se cumpla y el error aparece en otro lado o nunca.'
    },
    {
      type: 'multi',
      q: 'Marca lo que está bien ubicado en nuestra estructura.',
      opts: [
        'El texto «Then el total es "Total: $74.980"» va en el <code>.feature</code>.',
        '<code>await expect(this.carro.total).toHaveText(texto)</code> va en el step del Then.',
        '<code>page.getByRole(\'button\', { name: \'Eliminar\' })</code> va en <code>CarroPage</code>.',
        '<code>chromium.launch()</code> va dentro de cada step que necesita el navegador.',
        '<code>expect(this.total).toHaveText(\'Total: $74.980\')</code> va dentro de <code>CarroPage</code>.'
      ],
      a: [0, 1, 2],
      why: 'El feature describe, el step ejecuta y verifica, la page sabe localizar y actuar. El navegador se abre una vez por escenario en el hook <code>Before</code>, y las pages no tienen <code>expect</code>.'
    },
    {
      type: 'mc',
      q: '¿Cuál es la diferencia entre <b>Background</b> en el feature y un hook <code>Before</code> en <code>world.js</code>?',
      opts: [
        'Background son pasos del negocio visibles en el feature; Before es preparación técnica que el lector del feature no ve.',
        'Son lo mismo: Cucumber convierte Background en un Before.',
        'Background corre una vez por archivo; Before una vez por escenario.',
        'Before solo corre si el escenario tiene la etiqueta @before.'
      ],
      a: 0,
      why: 'Los dos corren antes de cada escenario. La diferencia es para quién: «Given que inicié sesión…» le importa a quien lee el caso; abrir Chromium y crear la página no.'
    },
    {
      type: 'mc',
      q: 'Un escenario falla en el primer paso con «El World no tiene this.page». ¿Dónde está el problema?',
      opts: [
        'En el hook Before, que no crea la página o no la guarda en <code>this.page</code>.',
        'En el feature, que no tiene la palabra <code>Feature:</code>.',
        'En la page, que no recibe <code>page</code> en el constructor.',
        'En <code>cucumber.js</code>, que no apunta a la carpeta pages.'
      ],
      a: 0,
      why: 'La página se crea en <code>Before</code> con <code>this.page = await this.browser.newPage()</code>. Si falta esa línea, o se guarda en una variable local, ningún step tiene página.'
    },
    {
      type: 'mc',
      q: 'En otro proyecto ves <code>When(\'agrego {string} al carro\', async ({ page }, producto) =&gt; { … })</code> y se ejecuta con <code>npx playwright test</code>. ¿Qué estructura es?',
      opts: [
        'playwright-bdd: feature de Gherkin, pero el runner es Playwright Test y la página llega como fixture.',
        'Cucumber.js con World, igual que la nuestra.',
        'Playwright Test con Page Objects, sin features.',
        'Un error: los steps nunca pueden recibir <code>{ page }</code>.'
      ],
      a: 0,
      why: 'En playwright-bdd los steps reciben fixtures como <code>{ page }</code>, por eso ahí sí sirven las funciones flecha. En nuestra estructura la página llega por <code>this</code> desde el World.'
    },
    {
      type: 'mc',
      q: '¿Cuál de estos escenarios está mejor escrito?',
      opts: [
        '«When agrego "Chaqueta polar" al carro / Then el contador del carro muestra "1"»',
        '«When hago clic en el botón de la segunda tarjeta / Then el span con data-testid cart-count dice 1»',
        '«When ejecuto page.getByRole(\'button\').nth(1).click() / Then el test pasa»',
        '«When pruebo el carro / Then funciona»'
      ],
      a: 0,
      why: 'Un buen escenario describe la regla de negocio con datos concretos y un resultado verificable, sin detalles de la pantalla ni del código. El último es tan vago que no se puede verificar.'
    },

    /* ---------------- tests de código ---------------- */
    {
      type: 'code',
      q: 'Escribe el feature del login',
      task: `<p>Los steps, la page y el World ya existen. Escribe <code>login.feature</code> usando <b>exactamente</b> las frases de <code>login.steps.js</code>:</p>
<ol><li>Un <b>Scenario</b> de login exitoso con <b>standard_user</b> / <b>secret123</b> que termine viendo el inventario.</li>
<li>Un <b>Scenario Outline</b> con <b>Examples</b> que cubra los tres errores: usuario vacío, clave vacía y clave incorrecta.</li></ol>
<p class="small">No modifiques los archivos .js. Recorre las pestañas para leerlos.</p>`,
      app: 'tienda',
      files: [
        { name: 'login.feature', dir: 'features', start: `# Escribe aquí el Feature y sus escenarios\n` },
        { name: 'login.steps.js', dir: 'features/step_definitions', start: STEPS_HEAD + `
Given('que estoy en la página de login', async function () {
  await this.login.abrir();
});

When('ingreso el usuario {string} y la clave {string}', async function (usuario, clave) {
  await this.login.ingresar(usuario, clave);
});

Then('veo el inventario', async function () {
  await expect(this.page).toHaveURL(/inventario/);
});

Then('veo el mensaje de error {string}', async function (mensaje) {
  await expect(this.login.error).toHaveText(mensaje);
});` },
        { name: 'LoginPage.js', dir: 'pages', start: LOGIN_PAGE },
        { name: 'world.js', dir: 'features/support', start: WORLD_LOGIN }
      ],
      reqs: [
        { t: 'El archivo empieza con <code>Feature:</code> (o Característica con <code># language: es</code>)', f: r => /^\s*(Feature|Caracter[ií]stica)\s*:/m.test(r.files['login.feature']) },
        { t: 'Un escenario de login exitoso que llega al inventario', f: r => r.tests.some(t => !/\(ejemplo/.test(t.title) && /\/inventario$/.test(t.url)) },
        { t: 'Usa Scenario Outline con al menos 3 filas en Examples', f: r => r.feature.runs.filter(x => x.outline).length >= 3 },
        { t: 'Verifica los tres mensajes de error completos', f: (r, H) => ['El usuario es obligatorio', 'La contraseña es obligatoria', 'Usuario o contraseña incorrectos'].every(m => H.dice(r, '[role=alert]', m)) },
        { t: 'No modificaste los archivos .js', f: (r, H, q) => ['login.steps.js', 'LoginPage.js', 'world.js'].every(n => sameFile(r, q, n)) }
      ],
      hint: 'En el esquema, los valores cambiantes van entre ángulos dentro de las comillas: <code>When ingreso el usuario "&lt;usuario&gt;" y la clave "&lt;clave&gt;"</code>. La tabla de <b>Examples</b> lleva una fila de encabezados con esos nombres. Una celda vacía se escribe <code>|  |</code>.',
      sol: `Feature: Inicio de sesión

  Scenario: Login exitoso
    Given que estoy en la página de login
    When ingreso el usuario "standard_user" y la clave "secret123"
    Then veo el inventario

  Scenario Outline: Login con datos inválidos
    Given que estoy en la página de login
    When ingreso el usuario "<usuario>" y la clave "<clave>"
    Then veo el mensaje de error "<mensaje>"

    Examples:
      | usuario       | clave     | mensaje                          |
      |               | secret123 | El usuario es obligatorio        |
      | standard_user |           | La contraseña es obligatoria     |
      | standard_user | mala123   | Usuario o contraseña incorrectos |`
    },
    {
      type: 'code',
      q: 'Escribe los step definitions del carro',
      task: `<p>El feature, las pages y el World ya están listos. Escribe <code>carro.steps.js</code> para que los dos escenarios pasen.</p>
<ul><li>Usa <code>{string}</code> para los textos entre comillas: un solo step para «agrego … al carro».</li>
<li>Los steps no llevan localizadores: usan <code>this.login</code>, <code>this.inventario</code> y <code>this.carro</code>.</li>
<li>Las verificaciones van en los steps del <b>Then</b>.</li></ul>`,
      app: 'tienda',
      files: [
        { name: 'carro.steps.js', dir: 'features/step_definitions', start: STEPS_HEAD + `\n// Escribe aquí un step por cada frase de carro.feature\n` },
        { name: 'carro.feature', dir: 'features', start: `Feature: Carro de compras

  Background:
    Given que inicié sesión como "standard_user" con la clave "secret123"

  Scenario: El total suma los productos
    When agrego "Mochila urbana" al carro
    And agrego "Botella térmica" al carro
    And abro el carro
    Then el total es "Total: $42.980"

  Scenario: El contador muestra los productos agregados
    When agrego "Gorro de lana" al carro
    Then el contador del carro muestra "1"` },
        { name: 'LoginPage.js', dir: 'pages', start: LOGIN_PAGE },
        { name: 'InventarioPage.js', dir: 'pages', start: INV_PAGE },
        { name: 'CarroPage.js', dir: 'pages', start: CARRO_PAGE },
        { name: 'world.js', dir: 'features/support', start: WORLD_FULL }
      ],
      reqs: [
        { t: 'Los dos escenarios pasan', f: r => r.tests.length >= 2 },
        { t: 'Un solo step con <code>{string}</code> para «agrego … al carro»', f: r => /['"`]agrego \{string\} al carro['"`]/.test(F(r, 'carro.steps.js')) && (F(r, 'carro.steps.js').match(/agrego/g) || []).length === 1 },
        { t: 'Los steps usan <code>async function</code>, sin funciones flecha', f: r => !/=>/.test(F(r, 'carro.steps.js')) },
        { t: 'Sin localizadores en los steps: todo pasa por las pages', f: r => !/getBy\w+\(|locator\(|\$\(/.test(F(r, 'carro.steps.js')) },
        { t: 'Verifica el total $42.980 y el contador en 1', f: (r, H) => total(r, H, '42.980') && H.dice(r, '[data-testid=cart-count]', '1') },
        { t: 'No modificaste el feature ni las pages', f: (r, H, q) => ['carro.feature', 'LoginPage.js', 'InventarioPage.js', 'CarroPage.js'].every(n => sameFile(r, q, n)) }
      ],
      hint: 'El login: <code>Given(\'que inicié sesión como {string} con la clave {string}\', async function (usuario, clave) { … })</code> llama a <code>this.login.abrir()</code> y a <code>this.login.ingresar(usuario, clave)</code>. Para verificar el contador usa <code>this.inventario.contador</code>.',
      sol: STEPS_HEAD + `
Given('que inicié sesión como {string} con la clave {string}', async function (usuario, clave) {
  await this.login.abrir();
  await this.login.ingresar(usuario, clave);
});

When('agrego {string} al carro', async function (producto) {
  await this.inventario.agregar(producto);
});

When('abro el carro', async function () {
  await this.inventario.irAlCarro();
});

Then('el total es {string}', async function (texto) {
  await expect(this.carro.total).toHaveText(texto);
});

Then('el contador del carro muestra {string}', async function (cantidad) {
  await expect(this.inventario.contador).toHaveText(cantidad);
});`
    },
    {
      type: 'code',
      final: true,
      q: 'Automatiza la compra completa: feature, steps, pages y World',
      task: `<p>Esta vez partes de cero, con la estructura de nuestro equipo. Completa los seis archivos para automatizar:</p>
<ol><li><b>Background</b>: iniciar sesión con <b>standard_user</b> / <b>secret123</b>.</li>
<li><b>Scenario 1</b>: agregar <b>Mochila urbana</b> y <b>Chaqueta polar</b>, abrir el carro, verificar <b>Total: $74.980</b>, finalizar la compra y verificar <b>¡Gracias por tu compra!</b></li>
<li><b>Scenario 2</b>: agregar <b>Botella térmica</b> y <b>Gorro de lana</b>, abrir el carro, eliminar el gorro y verificar que queda <b>1 producto</b> y <b>Total: $12.990</b>.</li></ol>
<p class="small">world.js ya abre y cierra el navegador: te falta crear ahí las tres pages en <code>this</code> para que los steps las usen. Las pages no llevan expect. Los steps no llevan localizadores.</p>`,
      app: 'tienda',
      files: [
        { name: 'compra.feature', dir: 'features', start: `# Escribe aquí el Feature: Background, y los dos Scenario\n` },
        { name: 'compra.steps.js', dir: 'features/step_definitions', start: STEPS_HEAD },
        { name: 'LoginPage.js', dir: 'pages', start: `class LoginPage {\n  constructor(page) {\n    this.page = page;\n  }\n}\n\nmodule.exports = { LoginPage };` },
        { name: 'InventarioPage.js', dir: 'pages', start: `class InventarioPage {\n  constructor(page) {\n    this.page = page;\n  }\n}\n\nmodule.exports = { InventarioPage };` },
        { name: 'CarroPage.js', dir: 'pages', start: `class CarroPage {\n  constructor(page) {\n    this.page = page;\n  }\n}\n\nmodule.exports = { CarroPage };` },
        { name: 'world.js', dir: 'features/support', start: WORLD_HEAD + `
Before(async function () {
  this.browser = await chromium.launch();
  this.page = await this.browser.newPage();
  // Crea aquí las pages: this.login, this.inventario y this.carro
});

After(async function () {
  await this.browser.close();
});` }
      ],
      reqs: [
        { t: 'El feature usa Background y tiene al menos 2 escenarios', f: r => r.feature.background.length > 0 && r.feature.runs.length >= 2 },
        { t: 'El Before del World crea las tres pages en <code>this</code> y el After cierra el navegador', f: r => r.tests.every(t => ['LoginPage', 'InventarioPage', 'CarroPage'].every(c => t.pages?.includes(c))) && /After\s*\([\s\S]*close\s*\(/.test(F(r, 'world.js')) },
        { t: 'Scenario 1: verifica el total $74.980, finaliza la compra y verifica «¡Gracias por tu compra!»', f: (r, H) => r.tests.some(t => t.state.thanks && total(t, H, '74.980') && H.dice(t, '.a-ok', 'Gracias por tu compra')) },
        { t: 'Scenario 2: elimina el gorro, verifica que queda 1 producto en total y $12.990', f: (r, H) => r.tests.some(t => t.state.cart.join() === 'botella' && t.entries.some(e => e.name === 'click' && e.el?.dataset.act === 'del' && e.el.dataset.id === 'gorro') && H.cuenta(t, '.a-cartlist', 'li', 1) && total(t, H, '12.990')) },
        { t: 'Steps con <code>{string}</code> y sin localizadores', f: r => /\{string\}/.test(F(r, 'compra.steps.js')) && !/getBy\w+\(|locator\(/.test(F(r, 'compra.steps.js')) },
        { t: 'Las pages no contienen expect()', f: r => ['LoginPage.js', 'InventarioPage.js', 'CarroPage.js'].every(n => !/expect\s*\(/.test(F(r, n))) }
      ],
      hint: 'Reutiliza lo que ya escribiste: las tres pages de la sección 4 y los steps del ejercicio anterior. En world.js, dentro del Before, crea una instancia de cada page. Para «queda 1 producto», guarda en CarroPage <code>this.productos = page.getByRole(\'listitem\')</code> y en el step usa <code>toHaveCount(1)</code>.',
      sol: `Feature: Compras en Tienda Andes

  Background:
    Given que inicié sesión como "standard_user" con la clave "secret123"

  Scenario: Compra de dos productos
    When agrego "Mochila urbana" al carro
    And agrego "Chaqueta polar" al carro
    And abro el carro
    Then el total es "Total: $74.980"
    When finalizo la compra
    Then veo el mensaje "¡Gracias por tu compra!"

  Scenario: Eliminar un producto del carro
    When agrego "Botella térmica" al carro
    And agrego "Gorro de lana" al carro
    And abro el carro
    And elimino "Gorro de lana" del carro
    Then el carro tiene 1 producto
    And el total es "Total: $12.990"`,
      solFiles: {
        'compra.steps.js': STEPS_HEAD + `
Given('que inicié sesión como {string} con la clave {string}', async function (usuario, clave) {
  await this.login.abrir();
  await this.login.ingresar(usuario, clave);
});

When('agrego {string} al carro', async function (producto) {
  await this.inventario.agregar(producto);
});

When('abro el carro', async function () {
  await this.inventario.irAlCarro();
});

When('elimino {string} del carro', async function (producto) {
  await this.carro.eliminar(producto);
});

When('finalizo la compra', async function () {
  await this.carro.finalizar();
});

Then('el total es {string}', async function (texto) {
  await expect(this.carro.total).toHaveText(texto);
});

Then('el carro tiene {int} producto(s)', async function (cantidad) {
  await expect(this.carro.productos).toHaveCount(cantidad);
});

Then('veo el mensaje {string}', async function (mensaje) {
  await expect(this.carro.mensaje).toHaveText(mensaje);
});`,
        'LoginPage.js': LOGIN_PAGE,
        'InventarioPage.js': INV_PAGE,
        'CarroPage.js': CARRO_PAGE,
        'world.js': WORLD_FULL
      }
    }
  ]
});

/* sol por archivo: el archivo que el alumno escribe recibe q.sol; el resto queda igual o toma solFiles */
for (const q of SECTIONS.find(s => s.id === 6).quiz) {
  if (!q.files) continue;
  q.files.forEach((f, i) => { f.sol = q.solFiles?.[f.name] ?? (i === 0 ? q.sol : f.start); });
}
// la clase en vivo (clase.js) reutiliza los archivos del proyecto
globalThis.S6_BASE = { STEPS_HEAD, LOGIN_PAGE, WORLD_LOGIN };
}
