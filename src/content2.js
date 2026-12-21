/* ------------------------------------------------------------------ */
{
  id: 2,
  title: 'Encontrar elementos',
  blurb: 'Localizadores que un usuario entendería y que no se rompen.',
  lessons: [
    {
      t: 'Describe el elemento como lo ve un usuario',
      body: `
<p class="lead">Cuando reportas un bug no escribes «el div con clase btn-x7f2». Escribes «el botón Ingresar». Playwright quiere que localices igual.</p>
<pre><code>// Frágil: depende de cómo está construido el HTML
page.locator('#root > div:nth-child(2) > button.btn-x7f2')

// Robusto: depende de lo que ve el usuario
page.getByRole('button', { name: 'Ingresar' })</code></pre>
<p>Un <b>rol</b> es el tipo de elemento según la accesibilidad: <code>button</code>, <code>link</code>, <code>textbox</code>, <code>checkbox</code>, <code>heading</code>, <code>combobox</code> (lista desplegable), <code>row</code>, <code>listitem</code>… El <b>name</b> es el texto con el que se anuncia: el texto del botón o la etiqueta del campo.</p>
<p class="tip">Si el diseñador cambia colores o clases, el botón sigue siendo un botón que dice «Ingresar». Tu test sigue funcionando.</p>`
    },
    {
      t: 'El orden de preferencia',
      body: `
<p class="lead">Playwright recomienda este orden. Usa el primero que funcione.</p>
<ol class="rank">
<li><code>getByRole('button', { name: 'Guardar' })</code><span>Botones, enlaces, títulos, filas, checkboxes. Tu primera opción.</span></li>
<li><code>getByLabel('Correo electrónico')</code><span>Campos de formulario con etiqueta.</span></li>
<li><code>getByPlaceholder('Buscar por nombre')</code><span>Campos sin etiqueta pero con texto de ejemplo.</span></li>
<li><code>getByText('Pago aprobado')</code><span>Textos que no son interactivos: mensajes, párrafos.</span></li>
<li><code>getByTestId('cart-count')</code><span>Cuando nada de lo anterior sirve. Busca el atributo <code>data-testid</code>.</span></li>
<li><code>locator('css o xpath')</code><span>Último recurso.</span></li>
</ol>
<p class="tip">Un <code>data-testid</code> lo agregan los desarrolladores pensando en el test. Si tu equipo lo usa, es estable; pídelo cuando un elemento no tenga rol ni texto claro.</p>`
    },
    {
      t: 'Modo estricto',
      body: `
<p class="lead">Si un localizador encuentra más de un elemento y quieres hacer clic, Playwright no adivina: falla.</p>
<pre><code>// En el inventario hay 4 botones "Agregar al carro"
await page.getByRole('button', { name: 'Agregar al carro' }).click();
// Error: strict mode violation: ... encontró 4 elementos</code></pre>
<p>Esto te protege de hacer clic en el elemento equivocado sin darte cuenta. Cuidado con el <b>name</b>: por defecto busca <b>contenido parcial y sin distinguir mayúsculas</b>.</p>
<pre><code>// Encuentra "Guardar" y también "Guardar borrador"
page.getByRole('button', { name: 'Guardar' })

// Solo el texto exacto (distingue mayúsculas)
page.getByRole('button', { name: 'Guardar', exact: true })</code></pre>
<p class="tip">Lo mismo pasa con <code>getByLabel</code>: «Correo electrónico» también coincide con «Confirmar correo electrónico».</p>`
    },
    {
      t: 'Filtrar y encadenar',
      body: `
<p class="lead">Cuando hay elementos repetidos (filas, tarjetas de productos), primero ubica el contenedor correcto y luego busca dentro.</p>
<pre><code>// La tarjeta que contiene el texto "Mochila urbana"…
const mochila = page.getByRole('listitem').filter({ hasText: 'Mochila urbana' });

// …y dentro de ella, su botón
await mochila.getByRole('button', { name: 'Agregar al carro' }).click();</code></pre>
<p>Opciones de <code>filter()</code>:</p>
<ul class="dl">
<li><code>hasText: 'texto'</code> conserva los elementos que contienen ese texto.</li>
<li><code>hasNotText: 'texto'</code> descarta los que lo contienen.</li>
<li><code>has: page.getByRole('heading', { name: 'X' })</code> conserva los que contienen ese otro elemento.</li>
</ul>
<p>También existen <code>first()</code>, <code>last()</code> y <code>nth(2)</code>, pero dependen del orden en pantalla. Si mañana el orden cambia, tu test hace clic en otro producto y nadie se entera.</p>`
    },
    {
      t: 'Cómo descubrir el localizador',
      body: `
<p class="lead">No tienes que adivinar. Tienes tres herramientas:</p>
<ul class="dl">
<li><b>Modo UI</b> (<code>--ui</code>): botón «Pick locator». Pasas el mouse sobre un elemento y te muestra el localizador recomendado.</li>
<li><b>Codegen</b>: graba y te escribe <code>getByRole</code> cuando puede.</li>
<li><b>DevTools del navegador</b>, pestaña Accesibilidad: muestra el rol y el nombre de cada elemento.</li>
</ul>
<p>Y una prueba rápida: si un localizador no te convence, pregúntate «¿esto lo entendería alguien que solo ve la pantalla?». Si la respuesta es no, busca otro.</p>
<p class="tip">Los campos de contraseña (<code>type="password"</code>) no tienen rol <code>textbox</code>. Para ellos usa <code>getByLabel</code>.</p>`
    }
  ],
  quiz: [
    {
      type: 'mc',
      q: 'Tienes este HTML. ¿Cuál es el localizador más robusto para el botón?',
      code: `<div class="footer-actions">
  <button class="btn-x9f3 primary" id="ctl00_btn4">Guardar cambios</button>
</div>`,
      opts: [
        "page.getByRole('button', { name: 'Guardar cambios' })",
        "page.locator('#ctl00_btn4')",
        "page.locator('.footer-actions > .btn-x9f3')",
        "page.locator('button').nth(0)"
      ],
      a: 0,
      why: 'Los ids tipo <code>ctl00_btn4</code> y clases como <code>btn-x9f3</code> suelen ser generados y cambian entre versiones. El rol y el texto visible son lo que el usuario ve.'
    },
    {
      type: 'mc',
      q: 'La página tiene dos botones: «Guardar» y «Guardar borrador». ¿Qué pasa con esta línea?',
      code: `await page.getByRole('button', { name: 'guardar' }).click();`,
      opts: [
        'Falla por modo estricto: el nombre coincide parcialmente y sin distinguir mayúsculas con los dos botones.',
        'Hace clic en «Guardar», porque es la coincidencia más corta.',
        'No encuentra nada, porque «guardar» está en minúscula.',
        'Hace clic en el primero que aparece en la página.'
      ],
      a: 0,
      why: 'Sin <code>exact: true</code>, <code>name</code> busca contenido parcial e ignora mayúsculas. Ambos botones coinciden y Playwright se niega a adivinar.'
    },
    {
      type: 'blanks',
      q: 'Completa para hacer clic en «Agregar al carro» solo en la tarjeta de «Mochila urbana».',
      code: `await page
  .getByRole('[[listitem]]')
  .[[filter]]({ [[hasText]]: 'Mochila urbana' })
  .getByRole('[[button]]', { name: 'Agregar al carro' })
  .click();`,
      why: 'Primero se ubican las tarjetas (<code>listitem</code>), se filtra la que contiene el texto y dentro de ella se busca el botón.'
    },
    {
      type: 'multi',
      q: 'Marca los localizadores que probablemente se rompan cuando el equipo de desarrollo cambie el diseño, aunque la funcionalidad siga igual.',
      opts: [
        "page.locator('div.css-1q2w3e > span:nth-child(3)')",
        "page.locator('//html/body/div[2]/form/button[1]')",
        "page.getByRole('button', { name: 'Ingresar' })",
        "page.getByRole('row').nth(3)",
        "page.getByLabel('Correo electrónico', { exact: true })",
        "page.getByTestId('cart-count')"
      ],
      a: [0, 1, 3],
      why: 'Clases generadas, XPath absolutos y posiciones (<code>nth</code>) dependen de la estructura y el orden. El rol, la etiqueta y el test id dependen de lo que el usuario ve o de un contrato explícito con desarrollo.'
    },
    {
      type: 'mc',
      q: 'Un campo de contraseña tiene <code>&lt;label for="p"&gt;Contraseña&lt;/label&gt;&lt;input id="p" type="password"&gt;</code>. ¿Qué localizador lo encuentra?',
      opts: [
        "page.getByLabel('Contraseña')",
        "page.getByRole('textbox', { name: 'Contraseña' })",
        "page.getByText('Contraseña')",
        "page.getByRole('password')"
      ],
      a: 0,
      why: 'Los campos <code>type="password"</code> no tienen rol <code>textbox</code> (por seguridad). <code>getByText</code> encontraría la etiqueta, no el campo, y fill() fallaría.'
    },
    {
      type: 'code',
      q: 'Agrega un producto específico al carro.',
      task: `<p>Ya estás en <code>/inventario</code>. Escribe un test que:</p>
<ol><li>Agregue <b>Chaqueta polar</b> al carro</li><li>Verifique que el contador del carro muestra <b>1</b></li><li>Verifique que el botón de esa tarjeta ahora dice <b>Quitar</b></li></ol>
<p class="small">Regla: sin <code>nth()</code>, <code>first()</code> ni <code>last()</code>. El orden de los productos puede cambiar mañana.</p>`,
      app: 'tienda',
      start: `import { test, expect } from '@playwright/test';

test('agregar chaqueta polar al carro', async ({ page }) => {
  await page.goto('/inventario');

});`,
      reqs: [
        { t: 'Hace clic en «Agregar al carro» de la Chaqueta polar (y solo de ese producto)', f: r => r.tests.some(t => t.state.cart?.length === 1 && t.state.cart[0] === 'chaqueta') },
        { t: 'Verifica que el contador muestra 1', f: (r, H) => H.assert(r, ['toHaveText', 'toContainText'], e => e.el?.dataset?.testid === 'cart-count' && String(e.expected) === '1') },
        { t: 'Verifica que el botón de la chaqueta dice «Quitar»', f: (r, H) => H.assert(r, ['toHaveText', 'toBeVisible', 'toContainText'], e => e.el?.tagName === 'BUTTON' && e.el.dataset.id === 'chaqueta' && /Quitar/.test(e.el.textContent)) },
        { t: 'No usa nth(), first() ni last()', f: (r, H) => !H.usedAny(r, ['nth', 'first', 'last']) && !H.code(r, /\.(nth|first|last)\(/) }
      ],
      hint: 'Guarda la tarjeta en una constante: <code>const chaqueta = page.getByRole(\'listitem\').filter({ hasText: \'Chaqueta polar\' });</code> Después busca los botones dentro de <code>chaqueta</code>. El contador tiene <code>data-testid="cart-count"</code>.',
      sol: `import { test, expect } from '@playwright/test';

test('agregar chaqueta polar al carro', async ({ page }) => {
  await page.goto('/inventario');
  const chaqueta = page.getByRole('listitem').filter({ hasText: 'Chaqueta polar' });
  await chaqueta.getByRole('button', { name: 'Agregar al carro' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('1');
  await expect(chaqueta.getByRole('button')).toHaveText('Quitar');
});`
    },
    {
      type: 'code',
      q: 'Completa un formulario de registro sin selectores CSS.',
      task: `<p>En <code>/registro</code>, crea la cuenta con estos datos:</p>
<ul><li>Nombre completo: <b>Tony Stark</b></li><li>Correo y confirmación: <b>tony.stark@starkindustries.com</b></li><li>País: <b>Estados Unidos</b></li><li>Acepta los términos</li></ul>
<p>Luego verifica que aparece el mensaje <b>Cuenta creada para Tony Stark</b>.</p>
<p class="small">Regla: solo localizadores getBy… (nada de <code>locator()</code>, CSS ni XPath). Ojo con los dos campos de correo.</p>`,
      app: 'registro',
      start: `import { test, expect } from '@playwright/test';

test('registro exitoso', async ({ page }) => {
  await page.goto('/registro');

});`,
      reqs: [
        { t: 'Completa nombre, correo y confirmación', f: (r, H) => H.act(r, 'fill', el.id('nombre'), 'Tony Stark') && H.act(r, 'fill', el.id('correo'), 'tony.stark@starkindustries.com') && H.act(r, 'fill', el.id('correo2'), 'tony.stark@starkindustries.com') },
        { t: 'Selecciona Estados Unidos en la lista de países', f: (r, H) => H.act(r, 'selectOption', e => e.id === 'pais' && e.value === 'us') },
        { t: 'Marca la casilla de términos con check()', f: (r, H) => H.act(r, 'check', el.id('tyc')) },
        { t: 'Verifica el mensaje «Cuenta creada para Tony Stark»', f: (r, H) => H.assert(r, ['toHaveText', 'toContainText', 'toBeVisible'], e => e.el?.getAttribute('role') === 'status' && /Cuenta creada para Tony Stark/.test(e.el.textContent)) },
        { t: 'No usa locator(), CSS ni XPath', f: (r, H) => H.noCss(r) }
      ],
      hint: '<code>getByLabel(\'Correo electrónico\')</code> coincide con dos campos. Prueba <code>{ exact: true }</code>. Para la lista usa <code>selectOption(\'Chile\')</code> y para la casilla <code>check()</code>. El mensaje final tiene <code>role="status"</code>.',
      sol: `import { test, expect } from '@playwright/test';

test('registro exitoso', async ({ page }) => {
  await page.goto('/registro');
  await page.getByLabel('Nombre completo').fill('Tony Stark');
  await page.getByLabel('Correo electrónico', { exact: true }).fill('tony.stark@starkindustries.com');
  await page.getByLabel('Confirmar correo electrónico').fill('tony.stark@starkindustries.com');
  await page.getByLabel('País').selectOption('Estados Unidos');
  await page.getByLabel('Acepto los términos y condiciones').check();
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByRole('status')).toHaveText('Cuenta creada para Tony Stark');
});`
    }
  ]
},
