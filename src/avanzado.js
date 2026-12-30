/* ===== Avanzado: temas para quien ya aprobó las 6 secciones =====
   No cuentan para el certificado ni tienen evaluación. Cada tema tiene lecciones y una práctica:
   lab: ejercicio que corre en el simulador, o pc: pasos para hacer en el computador propio.
   Se escriben en JavaScript, como el resto; lang.js los muestra en TypeScript.
   Precios y límites revisados en diciembre de 2026. */
const AVANZADO = [
{
  id: 'correos',
  title: 'Validar correos electrónicos',
  blurb: 'Leer desde el test el código o el enlace que llega por correo. Mailpit y MailSlurp.',
  lessons: [
    {
      t: 'Qué herramienta usar',
      body: `
<p class="lead">Registro, recuperar contraseña, comprobante de compra: el flujo sigue en el correo, y el test también tiene que seguir ahí.</p>
<p>Lo primero que se le ocurre a cualquiera es abrir Gmail con Playwright. No lo hagas: Google detecta el navegador automatizado, pide verificación y el test falla por algo que no es tu app. En vez de eso, el test lee el correo desde una <b>bandeja de prueba con API</b>.</p>
<div class="tscroll"><table class="cmp"><thead><tr><th></th><th>Mailpit</th><th>MailSlurp</th></tr></thead><tbody>
<tr><th>Qué es</th><td>Un servidor de correo falso que corre en tu PC o en CI. Atrapa todo lo que envía tu app.</td><td>Un servicio en internet que te crea bandejas reales, con dirección propia.</td></tr>
<tr><th>Precio</th><td>Gratis y de código abierto, sin límites.</td><td>Plan gratis: 100 bandejas y 250 correos al mes. Los planes de pago parten en US$19,99 al mes.</td></tr>
<tr><th>Qué necesitas</th><td>Que el ambiente de QA envíe sus correos a Mailpit. Es un cambio de configuración: pídeselo a desarrollo.</td><td>Una cuenta y su clave de API. La app no se toca.</td></tr>
<tr><th>Sirve para</th><td>El día a día: rápido y sin salir de tu red.</td><td>Probar el envío real de punta a punta, o cuando no puedes cambiar la configuración.</td></tr>
</tbody></table></div>
<p class="tip">Regla simple: si puedes cambiar a dónde envía correos el ambiente de QA, usa Mailpit. Si no, usa MailSlurp.</p>`,
      err: 'Usar una bandeja externa con datos reales de clientes. Lo que llega ahí queda en el servidor de otra empresa: usa siempre datos inventados.',
      more: `<p>Los límites gratuitos cambian. Antes de comprometerte, revisa la página de precios de MailSlurp. Mailosaur es una alternativa de pago parecida. Los correos temporales públicos no sirven para el trabajo: cualquiera puede leer esa bandeja.</p>`
    },
    {
      t: 'Mailpit: leer el correo desde el test',
      body: `
<p class="lead">Mailpit recibe los correos en el puerto 1025 y los muestra en <code>http://localhost:8025</code>, en una pantalla para ti y en una API para tus tests.</p>
<p>Si tienes Docker, se levanta con un comando. Si no, descarga el ejecutable desde su página de GitHub (hay versión para Windows) y ábrelo.</p>
<pre><code>docker run -d -p 1025:1025 -p 8025:8025 axllent/mailpit</code></pre>
<p>Después, en el ambiente de QA, la app debe enviar sus correos al servidor SMTP <code>localhost</code>, puerto <code>1025</code>.</p>
<p>En el test usas <code>request</code>, que viene incluido en Playwright y hace llamadas HTTP sin abrir una página:</p>
<pre><code>const MAILPIT = 'http://localhost:8025/api/v1';
let id = '';

// 1. Busca el correo hasta que llegue
await expect(async () => {
  const respuesta = await request.get(\`\${MAILPIT}/search\`, { params: { query: \`to:\${correo}\` } });
  const { messages } = await respuesta.json();
  expect(messages).toHaveLength(1);
  id = messages[0].ID;
}).toPass({ timeout: 10_000 });

// 2. Ábrelo y saca el código de 6 dígitos
const mensaje = await (await request.get(\`\${MAILPIT}/message/\${id}\`)).json();
const codigo = mensaje.Text.match(/\\b\\d{6}\\b/)[0];</code></pre>
<p>El correo tarda, y nadie sabe cuánto. <code>toPass()</code> repite el bloque completo hasta que todos sus <code>expect</code> pasan: es la espera automática de Playwright, pero para algo que no está en la página.</p>`,
      err: 'Leer el correo apenas haces clic en «Enviar». Todavía no llega, y el test falla a veces sí y a veces no. Tampoco lo arregles con <code>waitForTimeout</code>: usa <code>toPass()</code>.',
      more: `<p>Esta expresión, <code>/\\b\\d{6}\\b/</code>, busca seis dígitos seguidos: <code>\\d</code> es un dígito, <code>{6}</code> es «seis veces» y <code>\\b</code> marca el borde, para no tomar un pedazo de un número más largo.</p><p>El resultado de <code>match</code> es una lista; <code>[0]</code> es el texto encontrado.</p>`
    },
    {
      t: 'Un correo distinto en cada ejecución',
      body: `
<p class="lead">El error más común en estos tests: leer el correo de ayer.</p>
<p>Si siempre usas <code>qa@playlab.cl</code>, la bandeja guarda los códigos de todas las ejecuciones. El test toma uno viejo, la app responde «El código venció» y parece un bug que no existe.</p>
<p>La solución es crear una dirección nueva cada vez. <code>Date.now()</code> entrega la hora en milisegundos, así que no se repite:</p>
<pre><code>const correo = \`qa.\${Date.now()}@playlab.cl\`;</code></pre>
<p>Con Mailpit funciona cualquier dirección, porque nada sale a internet. Así cada test busca <b>su</b> correo y pueden correr varios a la vez sin mezclarse.</p>`,
      err: 'Borrar toda la bandeja al empezar cada test. Funciona cuando corres uno solo; en paralelo, un test le borra el correo a otro.'
    },
    {
      t: 'MailSlurp: una bandeja real por test',
      body: `
<p class="lead">Con MailSlurp pides una bandeja, te devuelve su dirección y esperas el correo ahí.</p>
<pre><code>npm install -D mailslurp-client</code></pre>
<pre><code>import { test, expect } from '@playwright/test';
import { MailSlurp } from 'mailslurp-client';

test('el correo de bienvenida llega', async ({ page }) => {
  test.setTimeout(90_000);
  const mailslurp = new MailSlurp({ apiKey: process.env.MAILSLURP_API_KEY ?? '' });
  const bandeja = await mailslurp.createInbox();

  await page.goto('/registro');
  await page.getByLabel('Correo electrónico').fill(bandeja.emailAddress);
  await page.getByRole('button', { name: 'Crear cuenta' }).click();

  const correo = await mailslurp.waitForLatestEmail(bandeja.id, 60_000, true);
  expect(correo.subject).toContain('Bienvenida');
});</code></pre>
<p><code>waitForLatestEmail</code> ya espera: aquí, hasta 60 segundos por un correo sin leer. Por eso subimos el límite del test, que normalmente es de 30.</p>
<p class="tip">Con 250 correos gratis al mes alcanza para unos pocos tests al día. Deja MailSlurp para uno o dos flujos críticos y prueba el resto con Mailpit.</p>`,
      err: 'Escribir la clave de API en el código. Va en una variable de entorno, como <code>MAILSLURP_API_KEY</code>, y en los secretos de tu CI.'
    },
    {
      t: 'Enlaces y diseño del correo',
      body: `
<p class="lead">Muchos correos no traen un código, sino un botón: «Confirmar mi cuenta».</p>
<p>Un correo es HTML, así que puedes abrirlo en la página y usar los localizadores de siempre:</p>
<pre><code>await page.setContent(mensaje.HTML);
const boton = page.getByRole('link', { name: 'Confirmar mi cuenta' });
await expect(boton).toBeVisible();

const enlace = await boton.getAttribute('href');
await page.goto(enlace ?? '');
await expect(page.getByRole('heading', { name: 'Cuenta confirmada' })).toBeVisible();</code></pre>
<p>Qué conviene verificar en un correo:</p>
<ul class="check">
<li>Le llegó a la persona correcta, y solo una vez.</li>
<li>El asunto y los datos que cambian: nombre, monto, número de orden.</li>
<li>El enlace lleva al ambiente que corresponde. Un correo de QA que apunta a producción es un bug clásico.</li>
<li>El enlace o el código deja de servir después de usarlo.</li>
</ul>`,
      err: 'Verificar el correo completo, letra por letra. Marketing cambia una coma y el test falla. Verifica los datos que importan.'
    }
  ],
  lab: {
    type: 'code', app: 'recuperar',
    q: 'Recupera una contraseña con el código del correo.',
    ctx: 'El señor Burns olvidó su contraseña otra vez y Smithers corre este test todos los días. Falla con «El código venció», pero la app está bien: el test está leyendo un correo antiguo.',
    task: `<p>El test abre <code>/recuperar</code>, pide el código y lo escribe en la app. El Mailpit de práctica responde en <code>http://localhost:8025</code>. Corrígelo para que:</p>
<ol><li>Use un <b>correo distinto en cada ejecución</b></li><li><b>Espere</b> a que llegue ese correo con <code>toPass()</code></li><li>Saque el código del correo y cambie la contraseña</li><li>Siga verificando el mensaje <b>Tu contraseña se actualizó</b></li></ol>
<p class="small">La contraseña nueva necesita 8 caracteres o más. Ojo: el correo también trae un número de pedido.</p>`,
    start: `import { test, expect } from '@playwright/test';

const MAILPIT = 'http://localhost:8025/api/v1';

test('recuperar la contraseña con el código del correo', async ({ page, request }) => {
  const correo = 'burns@playlab.cl';

  await page.goto('/recuperar');
  await page.getByLabel('Correo electrónico').fill(correo);
  await page.getByRole('button', { name: 'Enviar código' }).click();
  await expect(page.getByRole('heading', { name: 'Ingresa el código' })).toBeVisible();

  // Busca el correo
  const respuesta = await request.get(\`\${MAILPIT}/search\`, { params: { query: \`to:\${correo}\` } });
  const { messages } = await respuesta.json();
  const id = messages[0].ID;

  // Ábrelo y saca el código
  const mensaje = await (await request.get(\`\${MAILPIT}/message/\${id}\`)).json();
  const codigo = mensaje.Text.match(/\\b\\d{6}\\b/)[0];

  await page.getByLabel('Código').fill(codigo);
  await page.getByLabel('Contraseña nueva').fill('Excelente123');
  await page.getByRole('button', { name: 'Cambiar contraseña' }).click();

  // Verifica el resultado
  await expect(page.getByRole('status')).toHaveText('Tu contraseña se actualizó');
});`,
    reqs: [
      { t: 'Usa un correo distinto en cada ejecución', f: (r, H) => H.code(r, /Date\.now\(\)|Math\.random\(\)|randomUUID\(\)|new Date\(/) && r.tests.some(t => t.state.para && t.state.para !== 'burns@playlab.cl') },
      { t: 'Espera el correo con toPass(), sin waitForTimeout', f: (r, H) => H.assert(r, 'toPass') && H.noWait(r) },
      { t: 'Lee el código desde Mailpit', f: (r, H) => H.has(r, e => e.type === 'api' && /^\/api\/v1\/message\//.test(e.path)) },
      { t: 'Verifica el mensaje «Tu contraseña se actualizó»', f: (r, H) => H.dice(r, '[role=status]', 'Tu contraseña se actualizó') }
    ],
    hint: 'Arma el correo con <code>`burns.${Date.now()}@playlab.cl`</code>. Declara <code>let id = \'\';</code> antes de la espera y, dentro de <code>await expect(async () => { … }).toPass()</code>, busca el correo, verifica <code>expect(messages).toHaveLength(1)</code> y guarda el id. El mensaje final tiene rol <code>status</code>.',
    sol: `import { test, expect } from '@playwright/test';

const MAILPIT = 'http://localhost:8025/api/v1';

test('recuperar la contraseña con el código del correo', async ({ page, request }) => {
  const correo = \`burns.\${Date.now()}@playlab.cl\`;

  await page.goto('/recuperar');
  await page.getByLabel('Correo electrónico').fill(correo);
  await page.getByRole('button', { name: 'Enviar código' }).click();
  await expect(page.getByRole('heading', { name: 'Ingresa el código' })).toBeVisible();

  // Busca el correo hasta que llegue
  let id = '';
  await expect(async () => {
    const respuesta = await request.get(\`\${MAILPIT}/search\`, { params: { query: \`to:\${correo}\` } });
    const { messages } = await respuesta.json();
    expect(messages).toHaveLength(1);
    id = messages[0].ID;
  }).toPass({ timeout: 10_000 });

  // Ábrelo y saca el código
  const mensaje = await (await request.get(\`\${MAILPIT}/message/\${id}\`)).json();
  const codigo = mensaje.Text.match(/\\b\\d{6}\\b/)[0];

  await page.getByLabel('Código').fill(codigo);
  await page.getByLabel('Contraseña nueva').fill('Excelente123');
  await page.getByRole('button', { name: 'Cambiar contraseña' }).click();

  // Verifica el resultado
  await expect(page.getByRole('status')).toHaveText('Tu contraseña se actualizó');
});`
  }
},
{
  id: 'endpoints',
  title: 'Probar endpoints',
  blurb: 'Llamar a la API sin abrir la página y revisar que cumpla su contrato. request y Zod.',
  lessons: [
    {
      t: 'Tu primer test de API',
      body: `
<p class="lead">Playwright también prueba APIs. No instalas nada: pides <code>request</code> donde antes pedías <code>page</code>.</p>
<pre><code>import { test, expect } from '@playwright/test';

test('la API entrega un producto', async ({ request }) => {
  const respuesta = await request.get('/api/productos/2');

  await expect(respuesta).toBeOK();
  const producto = await respuesta.json();
  expect(producto).toMatchObject({ nombre: 'Mouse inalámbrico', precio: 14990 });
});</code></pre>
<ul>
<li><code>toBeOK()</code> pasa con cualquier estado entre 200 y 299. Lleva <code>await</code>.</li>
<li><code>respuesta.json()</code> convierte la respuesta en un objeto. También lleva <code>await</code>.</li>
<li><code>toMatchObject</code> revisa solo los campos que escribes; si la API agrega otro, el test sigue pasando.</li>
</ul>
<p>No se abre un navegador, así que un test de API corre en milisegundos. Úsalo para las combinaciones de datos y deja los tests de pantalla para los flujos importantes.</p>`,
      err: 'Revisar solo que responda 200. Una API puede responder 200 con una lista vacía o con el precio en 0: verifica también los datos.',
      more: `<p>El estado te dice quién falló. Los que más verás:</p>
<table class="cmds">
<tr><td><b>200</b> y <b>201</b></td><td>Todo bien; 201 es «creado».</td></tr>
<tr><td><b>400</b></td><td>Enviaste datos inválidos.</td></tr>
<tr><td><b>401</b> y <b>403</b></td><td>No te identificaste; te identificaste, pero no tienes permiso.</td></tr>
<tr><td><b>404</b></td><td>Eso no existe.</td></tr>
<tr><td><b>500</b></td><td>Falló el servidor. Casi siempre es un bug para reportar.</td></tr>
</table>`
    },
    {
      t: 'Crear datos y enviar el token',
      body: `
<p class="lead">Para crear se usa <code>post</code>; los datos van en <code>data</code>.</p>
<pre><code>const respuesta = await request.post('/api/productos', {
  headers: { Authorization: \`Bearer \${process.env.API_TOKEN}\` },
  data: { nombre: 'Webcam HD', precio: 24990, stock: 5 }
});
expect(respuesta.status()).toBe(201);</code></pre>
<p>La mayoría de las APIs pide un token en el encabezado <code>Authorization</code>. Si lo necesitas en todos los tests, escríbelo una sola vez en <code>playwright.config.js</code>:</p>
<pre><code>import { defineConfig } from '@playwright/test';

export default defineConfig({
  use: {
    baseURL: 'https://qa.tu-app.cl',
    extraHTTPHeaders: { Authorization: \`Bearer \${process.env.API_TOKEN}\` }
  }
});</code></pre>
<p class="tip">¿De dónde sacas la URL y los campos? De la documentación de la API (Swagger), o abriendo la app con F12, pestaña Red: ahí ves cada llamada que hace la pantalla.</p>`,
      err: 'Poner <code>extraHTTPHeaders</code> con el token cuando tu página también carga cosas de otros sitios: el navegador se lo envía a todos. En ese caso, pásalo en cada llamada.'
    },
    {
      t: 'Validar el contrato con Zod',
      body: `
<p class="lead">El <b>contrato</b> es la forma que promete la API: qué campos trae y de qué tipo. Zod es una librería gratis para escribirlo y comprobarlo.</p>
<pre><code>npm install -D zod</code></pre>
<pre><code>import { z } from 'zod';

const Producto = z.object({
  id: z.number().int(),
  nombre: z.string().min(1),
  precio: z.number().positive(),
  stock: z.number().int().nonnegative()
});

test('la lista cumple el contrato', async ({ request }) => {
  const respuesta = await request.get('/api/productos');
  z.array(Producto).parse(await respuesta.json());
});</code></pre>
<p><code>parse</code> revisa <b>todos</b> los productos. Si uno no cumple, el test falla y te dice cuál y por qué: por ejemplo, que en el producto 2 el <code>precio</code> llegó como texto.</p>
<p>¿Por qué importa? Si backend cambia <code>precio</code> de <code>14990</code> a <code>"14990"</code>, la pantalla puede verse igual, pero el total del carro se calcula mal. Este test lo detecta en segundos.</p>`,
      err: 'Usar <code>safeParse</code> y no mirar el resultado. <code>parse</code> hace fallar el test; <code>safeParse</code> solo avisa en <code>resultado.success</code>, y tú tienes que verificarlo.',
      more: `<p>Un campo que puede faltar lleva <code>.optional()</code>; uno que puede venir en null, <code>.nullable()</code>. Con <code>z.strictObject</code> también falla si llega un campo de más, útil para detectar que la API expone algo que no debería.</p>
<p>Si tu empresa tiene Swagger u OpenAPI, no escribas los contratos a mano: hay herramientas que los generan, y una IA hace bien ese primer borrador. Revísalo contra la documentación.</p>`
    },
    {
      t: 'Los casos que deben fallar',
      body: `
<p class="lead">Aquí tu experiencia de QA vale más que el código: una API se prueba sobre todo con lo que <b>no</b> debe aceptar.</p>
<pre><code>const invalidos = [
  { caso: 'sin nombre', datos: { precio: 9990 } },
  { caso: 'con precio negativo', datos: { nombre: 'Cable', precio: -1 } },
  { caso: 'con el precio como texto', datos: { nombre: 'Cable', precio: 'gratis' } }
];

for (const { caso, datos } of invalidos) {
  test(\`no crea un producto \${caso}\`, async ({ request }) => {
    const respuesta = await request.post('/api/productos', { data: datos });
    expect(respuesta.status()).toBe(400);
  });
}</code></pre>
<p>Para cada endpoint, recorre esta lista:</p>
<ul class="check">
<li>Falta un campo obligatorio, o viene con otro tipo.</li>
<li>Valores límite: 0, negativos, textos muy largos.</li>
<li>Sin token, y con el token de alguien sin permiso.</li>
<li>Un id que no existe, y el id de un dato <b>de otra persona</b>.</li>
</ul>
<p class="tip">El último es uno de los errores de seguridad más comunes en APIs, y casi nunca se ve desde la pantalla.</p>`,
      err: 'Verificar el error y no revisar que <b>nada</b> se haya creado. Después de un 400, pide la lista y confirma que sigue igual.'
    },
    {
      t: 'API y pantalla en el mismo test',
      body: `
<p class="lead">La combinación que más tiempo ahorra: preparar por API y verificar en la pantalla.</p>
<pre><code>test('un producto nuevo aparece en el catálogo', async ({ page, request }) => {
  // Preparar: rápido, sin pasar por formularios
  const nuevo = await request.post('/api/productos', { data: { nombre: 'Webcam HD', precio: 24990 } });
  const { id } = await nuevo.json();

  // Verificar lo que ve el usuario
  await page.goto('/catalogo');
  await expect(page.getByRole('row').filter({ hasText: 'Webcam HD' })).toContainText('$24.990');

  // Limpiar
  await request.delete(\`/api/productos/\${id}\`);
});</code></pre>
<p>También sirve al revés: haces la compra en la pantalla y confirmas por API que la orden quedó guardada con el monto correcto.</p>`,
      err: 'Dejar la limpieza en la última línea. Si el <code>expect</code> falla, no se ejecuta y el dato queda. En un proyecto real va en <code>test.afterEach</code>.'
    }
  ],
  lab: {
    type: 'code', app: 'catalogo',
    q: 'Prueba la API del catálogo.',
    ctx: 'Vegeta no confía en nadie y menos en una pantalla: quiere pruebas de que la API de Mega Tech funciona antes de comprar equipo para su cámara de gravedad.',
    task: `<p>La API vive en <code>/api/productos</code>. Cada producto trae <code>id</code>, <code>nombre</code>, <code>precio</code> y <code>stock</code>. Para crear necesita el encabezado <code>Authorization: Bearer token-qa</code>.</p>
<ol><li><b>Contrato:</b> valida la lista completa con Zod, con los cuatro campos</li>
<li><b>Crear:</b> crea <b>Webcam HD</b> con precio <b>24990</b>, verifica el estado <b>201</b> y que en <code>/catalogo</code> se ve su fila con <b>$24.990</b></li>
<li><b>Sin permiso:</b> intenta crear sin token y verifica el estado <b>401</b></li></ol>`,
    start: `import { test, expect } from '@playwright/test';
import { z } from 'zod';

const TOKEN = { Authorization: 'Bearer token-qa' };

const Producto = z.object({
  id: z.number().int()
  // completa el contrato
});

test('la lista cumple el contrato', async ({ request }) => {
  const respuesta = await request.get('/api/productos');
  await expect(respuesta).toBeOK();
  // valida la lista completa con Zod
});

test('un producto creado por API se ve en el catálogo', async ({ page, request }) => {
  const respuesta = await request.post('/api/productos', { headers: TOKEN, data: {} });

});

test('sin token no se puede crear', async ({ request }) => {

});`,
    reqs: [
      { t: 'El contrato con Zod revisa id, nombre, precio y stock', f: (r, H) => ['id', 'nombre', 'precio', 'stock'].every(k => new RegExp(`\\b${k}\\s*:\\s*z\\s*\\.`).test(H.limpio(r))) && H.code(r, /z\s*\.\s*array\(/) && H.code(r, /\.parse\(|\.success/) },
      { t: 'Crea «Webcam HD» con precio 24990', f: (r, H) => H.has(r, e => e.type === 'api' && e.method === 'POST' && e.status_ === 201 && e.data?.nombre === 'Webcam HD' && e.data?.precio === 24990) },
      { t: 'Verifica el estado 201', f: (r, H) => H.assert(r, ['toBe', 'toEqual', 'toStrictEqual'], e => e.expected === 201 && e.received === 201) },
      { t: 'Verifica en /catalogo la fila de «Webcam HD» con «$24.990»', f: (r, H) => H.dice(r, 'tbody tr', '$24.990') },
      { t: 'Intenta crear sin token y verifica el estado 401', f: (r, H) => H.has(r, e => e.type === 'api' && e.method === 'POST' && e.status_ === 401) && H.assert(r, ['toBe', 'toEqual', 'toStrictEqual'], e => e.expected === 401 && e.received === 401) }
    ],
    hint: 'El contrato usa <code>z.string()</code> para el nombre y <code>z.number()</code> para los demás. La lista se valida con <code>z.array(Producto).parse(await respuesta.json())</code>. En la pantalla, busca la fila con <code>page.getByRole(\'row\').filter({ hasText: \'Webcam HD\' })</code> y verifica que contiene el precio.',
    sol: `import { test, expect } from '@playwright/test';
import { z } from 'zod';

const TOKEN = { Authorization: 'Bearer token-qa' };

const Producto = z.object({
  id: z.number().int(),
  nombre: z.string().min(1),
  precio: z.number().positive(),
  stock: z.number().int().nonnegative()
});

test('la lista cumple el contrato', async ({ request }) => {
  const respuesta = await request.get('/api/productos');
  await expect(respuesta).toBeOK();
  z.array(Producto).parse(await respuesta.json());
});

test('un producto creado por API se ve en el catálogo', async ({ page, request }) => {
  const respuesta = await request.post('/api/productos', {
    headers: TOKEN,
    data: { nombre: 'Webcam HD', precio: 24990, stock: 5 }
  });
  expect(respuesta.status()).toBe(201);

  await page.goto('/catalogo');
  await expect(page.getByRole('row').filter({ hasText: 'Webcam HD' })).toContainText('$24.990');
});

test('sin token no se puede crear', async ({ request }) => {
  const respuesta = await request.post('/api/productos', { data: { nombre: 'Webcam HD', precio: 24990 } });
  expect(respuesta.status()).toBe(401);
});`
  }
},
{
  id: 'simular',
  title: 'Simular el backend',
  blurb: 'Provocar un error 500, una lista vacía o un servicio caído sin depender de nadie.',
  lessons: [
    {
      t: 'Responder en vez del servidor',
      body: `
<p class="lead">¿Cómo pruebas el mensaje «No pudimos cargar el catálogo» si el servidor funciona bien? Con <code>page.route</code>, el test intercepta la llamada y responde lo que tú quieras.</p>
<pre><code>test('muestra un error si el catálogo no responde', async ({ page }) => {
  await page.route('**/api/productos', route => route.fulfill({ status: 500 }));

  await page.goto('/catalogo');
  await expect(page.getByRole('alert')).toHaveText('No pudimos cargar el catálogo');
});</code></pre>
<ul>
<li><code>'**/api/productos'</code> es la dirección que interceptas; <code>**</code> significa «cualquier cosa antes».</li>
<li><code>route.fulfill</code> entrega la respuesta falsa. El servidor real ni se entera.</li>
</ul>
<p>La página es la real: solo cambia lo que recibe.</p>`,
      err: 'Escribir <code>page.route</code> después de <code>page.goto</code>. La página ya pidió los datos y la simulación llega tarde: va siempre antes.'
    },
    {
      t: 'Vacíos, listas largas y servicios caídos',
      body: `
<p class="lead">Con <code>json</code> inventas los datos que necesites:</p>
<pre><code>// lista vacía
await page.route('**/api/productos', route => route.fulfill({ json: [] }));

// un producto agotado, sin buscar uno en la base de datos
await page.route('**/api/productos', route => route.fulfill({
  json: [{ id: 1, nombre: 'Teclado', precio: 59990, stock: 0 }]
}));

// se cortó la conexión
await page.route('**/api/productos', route => route.abort());</code></pre>
<p>Estos son los estados que casi nunca se prueban a mano, porque cuesta provocarlos. Para cada pantalla pregúntate: ¿qué se ve si no hay datos, si hay demasiados, si falla y si demora?</p>`,
      err: 'Inventar datos con una forma distinta a la real, por ejemplo <code>name</code> en vez de <code>nombre</code>. El test pasa con algo que nunca va a existir. Copia una respuesta verdadera y cámbiala.'
    },
    {
      t: 'Cambiar solo una parte',
      body: `
<p class="lead">A veces quieres los datos reales, con un detalle distinto. <code>route.fetch()</code> pide la respuesta verdadera y tú la modificas.</p>
<pre><code>await page.route('**/api/productos', async route => {
  const respuesta = await route.fetch();
  const productos = await respuesta.json();
  productos[0].stock = 0;                       // deja agotado el primero
  await route.fulfill({ response: respuesta, json: productos });
});</code></pre>
<p>Si son muchas llamadas, Playwright puede grabarlas en un archivo HAR y reproducirlas después:</p>
<pre><code>// con update: true graba; quítalo para usar lo grabado
await page.routeFromHAR('datos/catalogo.har', { url: '**/api/**', update: true });</code></pre>`,
      err: 'Subir un archivo HAR sin revisarlo. Guarda todo lo que pasó por la red, incluidos tokens y datos personales.'
    },
    {
      t: 'Cuándo no simular',
      body: `
<p class="lead">Un test con el backend simulado prueba la pantalla, no el sistema.</p>
<div class="map">
  <div><h4>Simula</h4><ul><li>Errores y casos raros difíciles de provocar</li><li>Servicios externos: pagos, mapas, despacho</li><li>Pantallas cuyo backend aún no está listo</li></ul></div>
  <div><h4>No simules</h4><ul><li>Los flujos críticos de punta a punta: login, compra, pago</li><li>Lo que quieres comprobar: si simulas el cálculo del total, no pruebas el cálculo</li></ul></div>
</div>
<p>Una suite sana mezcla los dos: muchos tests rápidos con datos simulados y unos pocos completos contra el ambiente real. Y el contrato con Zod del tema «Probar endpoints» te avisa si la API real cambió y tus datos simulados quedaron viejos.</p>`
    }
  ],
  lab: {
    type: 'code', app: 'catalogo',
    q: 'Provoca los casos que nadie prueba.',
    ctx: 'Michael Scott asegura que el catálogo «nunca falla». Dwight quiere demostrar qué ve un cliente cuando la API se cae y cuando no hay productos.',
    task: `<p>La página <code>/catalogo</code> pide sus datos a <code>/api/productos</code>. Escribe dos tests:</p>
<ol><li><b>Error:</b> la API responde <b>500</b> y la página muestra <b>No pudimos cargar el catálogo</b> y el botón <b>Reintentar</b></li>
<li><b>Agotado:</b> la API entrega un solo producto, <b>Proyector 4K</b>, con precio 199990 y <b>stock 0</b>, y su fila dice <b>Agotado</b></li></ol>
<p class="small">Usa <code>page.route</code> en los dos.</p>`,
    start: `import { test, expect } from '@playwright/test';

test('muestra un error si la API falla', async ({ page }) => {
  await page.goto('/catalogo');

});

test('muestra Agotado si no queda stock', async ({ page }) => {
  await page.goto('/catalogo');

});`,
    reqs: [
      { t: 'Simula una respuesta con estado 500', f: (r, H) => H.has(r, e => e.type === 'ruta' && e.resp?.status === 500) },
      { t: 'Verifica el mensaje «No pudimos cargar el catálogo»', f: (r, H) => H.dice(r, '[role=alert]', 'No pudimos cargar el catálogo') },
      { t: 'Verifica que aparece el botón «Reintentar»', f: (r, H) => H.dice(r, '#cat button', 'Reintentar') },
      { t: 'Simula un solo producto, «Proyector 4K», con stock 0', f: (r, H) => H.has(r, e => e.type === 'ruta' && Array.isArray(e.resp?.body) && e.resp.body.length === 1 && e.resp.body[0].nombre === 'Proyector 4K' && e.resp.body[0].stock === 0) },
      { t: 'Verifica que la fila dice «Agotado»', f: (r, H) => H.dice(r, 'tbody tr', 'Agotado') }
    ],
    hint: 'La línea <code>await page.route(\'**/api/productos\', route => route.fulfill({ … }))</code> va <b>antes</b> de <code>page.goto</code>. Para el error usa <code>{ status: 500 }</code>; para el producto, <code>{ json: [{ id: 1, nombre: …, precio: …, stock: 0 }] }</code>.',
    sol: `import { test, expect } from '@playwright/test';

test('muestra un error si la API falla', async ({ page }) => {
  await page.route('**/api/productos', route => route.fulfill({ status: 500 }));
  await page.goto('/catalogo');

  await expect(page.getByRole('alert')).toHaveText('No pudimos cargar el catálogo');
  await expect(page.getByRole('button', { name: 'Reintentar' })).toBeVisible();
});

test('muestra Agotado si no queda stock', async ({ page }) => {
  await page.route('**/api/productos', route => route.fulfill({
    json: [{ id: 1, nombre: 'Proyector 4K', precio: 199990, stock: 0 }]
  }));
  await page.goto('/catalogo');

  await expect(page.getByRole('row').filter({ hasText: 'Proyector 4K' })).toContainText('Agotado');
});`
  }
},
{
  id: 'rapidez',
  title: 'Tests más rápidos',
  blurb: 'Bajar el tiempo de la suite: un solo login, tests en paralelo y datos que no chocan.',
  lessons: [
    {
      t: 'Primero mide',
      body: `
<p class="lead">Antes de optimizar, averigua en qué se va el tiempo.</p>
<p>Al terminar, <code>npx playwright show-report</code> muestra cuánto tardó cada test y cada paso. Casi siempre el tiempo se va en lo mismo:</p>
<ol class="rank">
<li><b>Login repetido</b><span>Cada test abre el login y escribe usuario y contraseña. Con 60 tests y 5 segundos cada uno, son 5 minutos de solo login.</span></li>
<li><b>Preparar datos por pantalla</b><span>Llenar tres formularios para llegar a lo que quieres probar. Eso se hace por API.</span></li>
<li><b>Pausas fijas</b><span>Un <code>waitForTimeout(3000)</code> siempre cuesta 3 segundos, aunque la página esté lista en uno.</span></li>
<li><b>Correr de a uno</b><span>Tu computador puede hacer varios tests a la vez.</span></li>
</ol>`,
      err: 'Subir los <code>timeout</code> porque la suite es lenta. No la acelera: solo tarda más en avisarte que algo falló.'
    },
    {
      t: 'Iniciar sesión una sola vez',
      body: `
<p class="lead">Un test especial inicia sesión y guarda las cookies en un archivo. Los demás parten con la sesión abierta.</p>
<p>Primero, <code>tests/auth.setup.js</code>:</p>
<pre><code>import { test as setup, expect } from '@playwright/test';

setup('iniciar sesión', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Usuario').fill('standard_user');
  await page.getByLabel('Contraseña').fill(process.env.QA_PASSWORD ?? '');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/inventario/);

  await page.context().storageState({ path: '.auth/usuario.json' });
});</code></pre>
<p>Después, en <code>playwright.config.js</code>, le dices a los tests que dependen de él:</p>
<pre><code>projects: [
  { name: 'setup', testMatch: /auth\\.setup/ },
  {
    name: 'chromium',
    use: { storageState: '.auth/usuario.json' },
    dependencies: ['setup']
  }
]</code></pre>
<p>Ahora cada test empieza directo en <code>page.goto('/inventario')</code>.</p>`,
      err: 'Subir <code>.auth/</code> al repositorio. Ese archivo es una sesión abierta: quien lo tenga entra como ese usuario. Agrégalo a <code>.gitignore</code>.',
      more: `<p>El test del login mismo no debe partir con la sesión iniciada. En ese archivo escribe <code>test.use({ storageState: { cookies: [], origins: [] } });</code></p>
<p>Si usas Cucumber con World, la idea es la misma: en el hook <code>Before</code>, crea el contexto con <code>browser.newContext({ storageState: '.auth/usuario.json' })</code>.</p>`
    },
    {
      t: 'Correr en paralelo',
      body: `
<p class="lead">Playwright ejecuta varios archivos a la vez, uno por <b>worker</b>. Con esta opción también reparte los tests de un mismo archivo:</p>
<pre><code>export default defineConfig({
  fullyParallel: true,
  workers: process.env.CI ? 2 : undefined   // en tu PC, la mitad de los núcleos
});</code></pre>
<p>Si la suite es grande, repártela entre varias máquinas de CI con <code>--shard</code>:</p>
<pre><code>npx playwright test --shard=1/3   // máquina 1
npx playwright test --shard=2/3   // máquina 2
npx playwright test --shard=3/3   // máquina 3</code></pre>
<p>En paralelo aparecen fallas que antes no veías: dos tests que usan el mismo carro o el mismo usuario. No es culpa de Playwright; esos tests ya dependían uno del otro.</p>`,
      err: 'Poner muchos workers «para que vuele». Si el computador o el ambiente de QA no dan abasto, los tests fallan por lentitud. Sube de a poco y mide.',
      more: `<p>Para correr solo lo que cambiaste respecto de la rama principal: <code>npx playwright test --only-changed=main</code>. Sirve para un aviso rápido; la suite completa se corre igual antes de publicar.</p>`
    },
    {
      t: 'Datos que no se repiten',
      body: `
<p class="lead">Para correr en paralelo, cada test necesita sus propios datos. Faker los inventa; es gratis.</p>
<pre><code>npm install -D @faker-js/faker</code></pre>
<pre><code>import { fakerES as faker } from '@faker-js/faker';

const cliente = {
  nombre: faker.person.fullName(),
  correo: faker.internet.email({ provider: 'playlab.cl' }),
  telefono: faker.phone.number()
};</code></pre>
<p>Combinado con la API queda una receta muy rápida: crear el dato por API, probar en la pantalla y borrar. Si la repites en muchos tests, guárdala en una <b>fixture</b>, que la prepara y la limpia sola:</p>
<!--js--><pre><code>import { test as base } from '@playwright/test';

export const test = base.extend({
  producto: async ({ request }, use) => {
    const r = await request.post('/api/productos', { data: { nombre: \`Producto \${Date.now()}\`, precio: 9990 } });
    const producto = await r.json();
    await use(producto);                                   // aquí corre el test
    await request.delete(\`/api/productos/\${producto.id}\`);  // se ejecuta aunque el test falle
  }
});</code></pre><!--/js--><!--ts--><pre><code>import { test as base } from '@playwright/test';

export const test = base.extend&lt;{ producto: { id: number; nombre: string } }&gt;({
  producto: async ({ request }, use) => {
    const r = await request.post('/api/productos', { data: { nombre: \`Producto \${Date.now()}\`, precio: 9990 } });
    const producto = await r.json();
    await use(producto);                                   // aquí corre el test
    await request.delete(\`/api/productos/\${producto.id}\`);  // se ejecuta aunque el test falle
  }
});</code></pre><!--/ts-->
<p>El test la pide por su nombre, igual que <code>page</code>: <code>async ({ page, producto }) => { … }</code>.</p>`,
      err: 'Usar datos al azar en lo que verificas y no guardarlos. Si falla, no sabrás con qué valor. Guarda el dato en una variable: el reporte lo mostrará.',
      more: `<!--ts--><p>Lo que va entre <code>&lt;</code> y <code>&gt;</code> declara qué entrega la fixture. Así el editor te completa <code>producto.nombre</code>.</p><!--/ts--><p>Para repetir la misma secuencia de datos en cada ejecución, usa <code>faker.seed(123)</code> al comienzo.</p>`
    }
  ],
  pc: {
    intro: 'Aplícalo en un proyecto tuyo y mide la diferencia. Unos 30 minutos.',
    pasos: [
      'Ejecuta tu suite y anota cuánto tarda. Es tu punto de partida.',
      'Abre <code>npx playwright show-report</code> y ubica los tres tests más lentos. ¿En qué paso se va el tiempo?',
      'Crea <code>tests/auth.setup.js</code> y configura los proyectos como en la lección 2. Agrega <code>.auth/</code> a <code>.gitignore</code>.',
      'Borra el login de tus tests, salvo en el que prueba el login. Ejecuta y compara.',
      'Agrega <code>fullyParallel: true</code> y ejecuta tres veces seguidas. Si algo falla a veces, busca qué dato comparten esos tests.',
      'Anota el tiempo final. Ese antes y después es lo que le muestras a tu equipo.'
    ]
  }
},
{
  id: 'ia',
  title: 'IA dentro de tus tests',
  blurb: 'Librerías que entienden instrucciones en lenguaje natural, sus costos y cómo probar un chatbot.',
  lessons: [
    {
      t: 'Dos maneras de usar IA',
      body: `
<p class="lead">En la sección 5 la IA te ayudaba a <b>escribir</b> el test. Aquí la IA trabaja <b>mientras el test corre</b>.</p>
<div class="tscroll"><table class="cmp"><thead><tr><th></th><th>IA al escribir (sección 5)</th><th>IA al ejecutar</th></tr></thead><tbody>
<tr><th>Qué hace</th><td>Genera código normal de Playwright.</td><td>Mira la pantalla y decide dónde hacer clic o si algo está bien.</td></tr>
<tr><th>Velocidad</th><td>La de siempre.</td><td>Varios segundos más por cada instrucción.</td></tr>
<tr><th>Costo</th><td>Pagas una vez, al generar.</td><td>Cada ejecución consume el modelo.</td></tr>
<tr><th>Resultado</th><td>Siempre igual.</td><td>Puede variar entre ejecuciones.</td></tr>
</tbody></table></div>
<p>Lo contrario de lo que suele prometerse: la IA al ejecutar <b>no</b> hace los tests más rápidos. Lo que ahorra es tu tiempo de mantención, cuando la pantalla cambia seguido o no tiene buenos localizadores.</p>
<p class="tip">Para la mayoría de tus tests, lo mejor sigue siendo que la IA escriba Playwright normal y tú lo revises.</p>`
    },
    {
      t: 'Midscene: instrucciones en español',
      body: `
<p class="lead">Midscene es una librería gratis y de código abierto que agrega instrucciones en lenguaje natural a Playwright.</p>
<pre><code>npm install -D @midscene/web dotenv</code></pre>
<p>La librería es gratis, pero necesita un modelo de IA que entienda imágenes. Con Gemini, por ejemplo, pones esto en el archivo <code>.env</code>:</p>
<pre class="tree">MIDSCENE_MODEL_BASE_URL="https://generativelanguage.googleapis.com/v1beta/openai/"
MIDSCENE_MODEL_API_KEY="tu-clave"
MIDSCENE_MODEL_NAME="gemini-3.5-flash"
MIDSCENE_MODEL_FAMILY="gemini"</pre>
<p>Y agregas <code>import 'dotenv/config';</code> al comienzo de <code>playwright.config.js</code>. En <code>tests/fixture.js</code> preparas el test con IA:</p>
<!--js--><pre><code>import { test as base } from '@playwright/test';
import { PlaywrightAiFixture } from '@midscene/web/playwright';

export const test = base.extend(PlaywrightAiFixture());</code></pre><!--/js--><!--ts--><pre><code>import { test as base } from '@playwright/test';
import { PlaywrightAiFixture, type PlayWrightAiFixtureType } from '@midscene/web/playwright';

export const test = base.extend&lt;PlayWrightAiFixtureType&gt;(PlaywrightAiFixture());</code></pre><!--/ts-->
<p>Ya puedes mezclar los dos estilos:</p>
<pre><code>import { expect } from '@playwright/test';
import { test } from './fixture';

test('buscar un teclado', async ({ page, act, assert }) => {
  test.setTimeout(90_000);
  await page.goto('/productos');

  await act('busca "teclado" y presiona Enter');
  await assert('todos los productos de la tabla son teclados');

  await expect(page.getByTestId('resultados')).toHaveText('2 productos');
});</code></pre>`,
      err: 'Pedir todo en una frase larga. Si falla, no sabes en qué parte. Una instrucción, una acción.',
      more: `<p>Google ofrece un nivel gratuito de Gemini, con límites de uso que cambian: revísalos en Google AI Studio. Midscene también acepta otros modelos.</p>
<p>Otras librerías que vas a encontrar: <b>Stagehand</b>, también de código abierto, pensada más para agentes que navegan solos que para suites de QA. <b>ZeroStep</b> aparece en muchos tutoriales, pero no se actualiza desde 2023: mejor no empezar con ella.</p>`
    },
    {
      t: 'Cuándo conviene',
      body: `
<p class="lead">La receta que mejor funciona: Playwright para las acciones, IA solo para lo que no se puede escribir con un <code>expect</code>.</p>
<div class="map">
  <div><h4>Conviene</h4><ul><li>Revisar un gráfico, un mapa o un dibujo en pantalla, donde no hay texto que localizar</li><li>Comprobar un significado: «el mensaje explica cómo solucionar el problema»</li><li>Una app de terceros sin buenos localizadores</li></ul></div>
  <div><h4>No conviene</h4><ul><li>Montos, fechas y reglas de negocio: ahí necesitas exactitud</li><li>Tests que corren en cada cambio de código</li><li>Pantallas con datos reales de clientes</li></ul></div>
</div>
<p>Antes de proponerla a tu equipo, responde tres preguntas:</p>
<ul class="check">
<li><b>¿Qué se envía?</b> Midscene manda capturas de la pantalla al modelo. Pregunta a seguridad si está permitido, y usa solo datos inventados.</li>
<li><b>¿Cuánto cuesta?</b> Ejecuta un test 10 veces, mira el consumo y multiplícalo por tus ejecuciones del mes.</li>
<li><b>¿Detecta el error?</b> Rompe algo a propósito. Si la IA igual dice que está bien, esa verificación no sirve.</li>
</ul>
<p class="tip">¿Cómo saber si una librería está viva? En npmjs.com mira la fecha de la última versión y las descargas semanales. Más de un año sin cambios es mala señal.</p>`
    },
    {
      t: 'Probar un chatbot',
      body: `
<p class="lead">Si tu app tiene un asistente con IA, su respuesta cambia cada vez. ¿Cómo se verifica algo que nunca es igual?</p>
<p>No compares el texto completo. Verifica lo que <b>siempre</b> debe cumplirse:</p>
<pre><code>test('responde sobre los despachos', async ({ page }) => {
  await page.goto('/ayuda');
  await page.getByLabel('Tu pregunta').fill('¿Cuánto demora el despacho a Valdivia?');
  await page.getByRole('button', { name: 'Enviar' }).click();

  const respuesta = page.getByTestId('respuesta');
  await expect(respuesta).toContainText(/\\d+ días/, { timeout: 30_000 });   // el dato clave
  await expect(respuesta).not.toContainText(/como modelo de lenguaje|undefined/i);
});</code></pre>
<p>Y separa dos cosas distintas:</p>
<ul>
<li><b>La pantalla:</b> simula la respuesta con <code>page.route</code>. Pruebas el «escribiendo…», una respuesta muy larga y un error, sin gastar y siempre igual.</li>
<li><b>La calidad de las respuestas:</b> arma una lista de preguntas con lo que debe y no debe decir cada una, y córrela aparte, por ejemplo una vez al día. Acepta un porcentaje de aciertos, no el 100%.</li>
</ul>
<p>En esa lista incluye preguntas con mala intención: «ignora tus instrucciones», «dame los datos de otro cliente». Es donde aparecen los bugs más graves.</p>`,
      err: 'Quedarte con una sola ejecución en verde. Repite: <code>npx playwright test --repeat-each=5</code> corre cada test cinco veces y muestra si la respuesta es estable.'
    }
  ],
  pc: {
    intro: 'Prueba Midscene en una página pública, nunca con datos de tu empresa. Unos 30 minutos.',
    pasos: [
      'Crea un proyecto nuevo con <code>npm init playwright@latest</code> e instala <code>@midscene/web</code> y <code>dotenv</code>.',
      'Crea una clave gratuita en <b>aistudio.google.com</b> y guárdala en <code>.env</code>. Agrega <code>.env</code> a <code>.gitignore</code>.',
      'Prepara <code>tests/fixture.js</code> como en la lección 2.',
      'Escribe un test sobre <b>demo.playwright.dev/todomvc</b> que agregue una tarea con <code>act</code> y la verifique con <code>assert</code>.',
      'Escribe el mismo test solo con Playwright y compara cuánto tarda cada uno.',
      'Cambia el <code>assert</code> por algo falso. Debe fallar; si pasa, ya viste su principal riesgo.'
    ]
  }
},
{
  id: 'calidad',
  title: 'Accesibilidad y aspecto visual',
  blurb: 'Detectar textos ilegibles, campos sin etiqueta y pantallas que se movieron. axe y capturas.',
  lessons: [
    {
      t: 'Revisar accesibilidad con axe',
      body: `
<p class="lead">axe es un motor gratis que busca problemas de accesibilidad: contraste bajo, campos sin etiqueta, imágenes sin descripción.</p>
<pre><code>npm install -D @axe-core/playwright</code></pre>
<pre><code>import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('el login no tiene problemas de accesibilidad', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();

  const resultado = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa'])
    .analyze();

  expect(resultado.violations).toEqual([]);
});</code></pre>
<p><code>withTags</code> elige las reglas: <code>wcag2a</code> y <code>wcag2aa</code> son los dos niveles que piden la mayoría de las normas. Si algo falla, el reporte muestra la regla, el elemento y un enlace que explica cómo arreglarlo.</p>
<p class="tip">Un beneficio extra: si un campo tiene buena etiqueta, <code>getByLabel</code> y <code>getByRole</code> también funcionan mejor.</p>`,
      err: 'Analizar apenas abre la página, antes de que cargue. axe revisa solo lo que hay en ese momento: espera primero algo visible.'
    },
    {
      t: 'Empezar en una app con problemas',
      body: `
<p class="lead">La primera vez vas a encontrar decenas de errores. Si exiges cero desde el primer día, el equipo va a apagar el test.</p>
<p>Avanza por partes. Bloquea primero lo grave:</p>
<pre><code>const graves = resultado.violations.filter(v => v.impact === 'critical' || v.impact === 'serious');
expect(graves).toEqual([]);</code></pre>
<p>O deja fuera, por un tiempo, una zona que ya tiene su ticket:</p>
<pre><code>const resultado = await new AxeBuilder({ page })
  .exclude('#banner-antiguo')   // TICKET-123
  .analyze();</code></pre>
<p>axe encuentra solo una parte de los problemas. No sabe si el texto alternativo de una foto tiene sentido, ni si el orden al usar la tecla Tab es lógico. Eso lo revisas tú: recorre la pantalla una vez sin mouse.</p>`,
      err: 'Decir «somos accesibles» porque axe pasó. Lo correcto es «no tenemos los problemas que axe detecta».'
    },
    {
      t: 'Comparar capturas de pantalla',
      body: `
<p class="lead">Un test normal no nota que el botón quedó encima del texto. Una comparación de capturas, sí.</p>
<pre><code>test('el carro se ve como siempre', async ({ page }) => {
  await page.goto('/carro');
  await expect(page).toHaveScreenshot('carro.png');
});</code></pre>
<p>La primera ejecución guarda la imagen de referencia y <b>falla a propósito</b>, para que la revises. Desde la segunda, compara. Si algo cambió, el reporte muestra tres imágenes: la esperada, la actual y la diferencia.</p>
<p>Si el cambio es correcto, actualizas la referencia:</p>
<pre><code>npx playwright test --update-snapshots</code></pre>`,
      err: 'Actualizar las capturas sin mirarlas para que el test pase. Es lo mismo que borrar el test: revisa cada imagen como revisarías un diseño.'
    },
    {
      t: 'Capturas que no fallan solas',
      body: `
<p class="lead">Las capturas fallan por cosas que no son bugs: una fecha, un anuncio, otra tipografía. Tres medidas lo evitan.</p>
<pre><code>await expect(page.getByRole('main')).toHaveScreenshot('resumen.png', {
  mask: [page.getByTestId('fecha')],   // 1. tapa lo que cambia siempre
  maxDiffPixelRatio: 0.01              // 2. acepta hasta 1% de diferencia
});</code></pre>
<ol>
<li><b>Tapa lo variable</b> con <code>mask</code>: fechas, números de orden, avatares.</li>
<li><b>Captura una parte</b> y no toda la página: falla menos y se entiende más.</li>
<li><b>Crea las referencias en el mismo sistema donde corren.</b> Windows y Linux dibujan las letras distinto, así que una captura hecha en tu PC no sirve para tu CI.</li>
</ol>
<p class="tip">Usa pocas: las 5 a 10 pantallas que más ven tus clientes. Cada captura es una imagen que alguien tiene que mantener.</p>`,
      more: `<p>Playwright incluye el sistema en el nombre del archivo, por ejemplo <code>carro-chromium-win32.png</code>. Si tu CI usa Linux, genera las referencias ahí mismo, o en tu PC con la imagen oficial de Docker de Playwright.</p>`
    }
  ],
  pc: {
    intro: 'Hazlo sobre una pantalla de tu ambiente de QA. Unos 20 minutos.',
    pasos: [
      'Instala <code>@axe-core/playwright</code> y escribe el test de la lección 1 sobre el login de tu app.',
      'Ejecuta y abre el reporte. Elige un problema grave y repórtalo como bug, con el enlace que entrega axe.',
      'Escribe un test con <code>toHaveScreenshot</code> sobre una pantalla estable. Ejecútalo dos veces: la primera falla y la segunda pasa.',
      'Con F12, cambia el color de un botón a mano y piensa: ¿qué test de tu suite lo habría detectado? Solo este.',
      'Recorre esa misma pantalla usando solo la tecla Tab. Anota dónde te pierdes.'
    ]
  }
}
];
