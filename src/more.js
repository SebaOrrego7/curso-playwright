/* ===== Ejercicios de código adicionales y desafíos finales ===== */
{
const push = (id, ...qs) => SECTIONS.find(s => s.id === id).quiz.push(...qs);
const N = Engine.norm;
const login = (r, H) => H.act(r, 'fill', e => e.id === 'u', 'standard_user') && H.act(r, 'fill', e => e.id === 'p', 'secret123');
const loginEach = r => r.tests.every(t => t.entries.some(e => e.name === 'fill' && e.el?.id === 'p' && e.status === 'ok'));
const txtAssert = (r, H, re, pred = () => true) => H.assert(r, ['toHaveText', 'toContainText', 'toBeVisible'], e => e.el && re.test(N(e.el.textContent)) && pred(e.el));
const hiddenAssert = (r, re) => r.tests.some(t => t.entries.some(e => e.type === 'assert' && e.status === 'ok' && ((e.matcher === 'toBeHidden' && !e.neg) || (e.matcher === 'toBeVisible' && e.neg) || (e.matcher === 'toHaveCount' && e.expected === 0)) && re.test(e.loc?.desc || '')));
const noVis = (r, H) => !H.code(r, /isVisible\s*\(/);
const START = `import { test, expect } from '@playwright/test';\n\n`;

/* ---------------- Sección 1 ---------------- */
push(1,
  {
    type: 'code',
    q: 'Valida un campo obligatorio.',
    task: `<p>Caso: «Login sin usuario muestra un error».</p>
<ol><li>Abre <code>/login</code></li><li>Deja el usuario vacío y escribe <b>secret123</b> en la contraseña</li><li>Presiona Ingresar</li><li>Verifica el mensaje <b>El usuario es obligatorio</b></li><li>Verifica que sigues en <code>/login</code></li></ol>`,
    app: 'tienda',
    start: START + `test('login sin usuario', async ({ page }) => {\n\n});`,
    reqs: [
      { t: 'Escribe solo la contraseña (el usuario queda vacío)', f: (r, H) => H.act(r, 'fill', e => e.id === 'p', 'secret123') && !H.act(r, 'fill', e => e.id === 'u', /./) },
      { t: 'Hace clic en «Ingresar»', f: (r, H) => H.act(r, 'click', e => /Ingresar/.test(e.textContent)) },
      { t: 'Verifica el texto exacto del error', f: (r, H) => H.assert(r, ['toHaveText', 'toContainText'], e => e.el?.getAttribute('role') === 'alert' && N(e.el.textContent) === 'El usuario es obligatorio') },
      { t: 'Verifica que la URL sigue en /login', f: (r, H) => H.assert(r, 'toHaveURL', e => /login/.test(String(e.expected))) }
    ],
    hint: 'Es casi igual al caso de contraseña incorrecta: simplemente no llenes el campo Usuario.',
    sol: START + `test('login sin usuario', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Contraseña').fill('secret123');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page.getByRole('alert')).toHaveText('El usuario es obligatorio');
  await expect(page).toHaveURL(/login/);
});`
  },
  {
    type: 'code',
    q: 'Navega con un enlace y verifica la página de destino.',
    task: `<p>Caso: «Desde el inventario se puede ir al carro vacío».</p>
<ol><li>Inicia sesión con <b>standard_user</b> / <b>secret123</b></li><li>Haz clic en el enlace <b>Carro</b> de la barra superior</li><li>Verifica que la URL termina en <code>/carro</code></li><li>Verifica que el título <b>Tu carro</b> es visible</li><li>Verifica que se muestra <b>Tu carro está vacío</b></li></ol>`,
    app: 'tienda',
    start: START + `test('ir al carro vacío', async ({ page }) => {\n\n});`,
    reqs: [
      { t: 'Inicia sesión', f: login },
      { t: 'Hace clic en el enlace «Carro»', f: (r, H) => H.act(r, 'click', e => !!e.closest('a[href="/carro"]')) },
      { t: 'Verifica la URL /carro', f: (r, H) => H.assert(r, 'toHaveURL', e => /carro/.test(String(e.expected))) },
      { t: 'Verifica el título «Tu carro»', f: (r, H) => txtAssert(r, H, /^Tu carro$/, el => el.tagName === 'H1') },
      { t: 'Verifica el mensaje de carro vacío', f: (r, H) => txtAssert(r, H, /^Tu carro está vacío$/) }
    ],
    hint: 'Un enlace tiene el rol <code>link</code>: <code>page.getByRole(\'link\', { name: \'Carro\' })</code>. Para el título usa el rol <code>heading</code>, y para el mensaje <code>getByText</code>.',
    sol: START + `test('ir al carro vacío', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Usuario').fill('standard_user');
  await page.getByLabel('Contraseña').fill('secret123');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await page.getByRole('link', { name: 'Carro' }).click();
  await expect(page).toHaveURL(/carro/);
  await expect(page.getByRole('heading', { name: 'Tu carro' })).toBeVisible();
  await expect(page.getByText('Tu carro está vacío')).toBeVisible();
});`
  },
  {
    type: 'code', final: true,
    q: 'Sesión completa de punta a punta.',
    task: `<p>Automatiza este caso de prueba completo en un solo test:</p>
<ol><li>Inicia sesión con <b>standard_user</b> / <b>secret123</b> y verifica que el título <b>Inventario</b> es visible</li>
<li>Haz clic en <b>Cerrar sesión</b> y verifica que vuelves a <code>/login</code></li>
<li>Verifica que el botón <b>Ingresar</b> está visible</li>
<li>Intenta entrar de nuevo con <b>standard_user</b> y la contraseña <b>Secret123</b> (con mayúscula)</li>
<li>Verifica que aparece <b>Usuario o contraseña incorrectos</b></li></ol>`,
    app: 'tienda',
    start: START + `test('sesión completa', async ({ page }) => {\n\n});`,
    reqs: [
      { t: 'Inicia sesión y verifica el título «Inventario»', f: (r, H) => login(r, H) && txtAssert(r, H, /^Inventario$/, el => el.tagName === 'H1') },
      { t: 'Cierra sesión y verifica la URL /login', f: (r, H) => H.act(r, 'click', e => /Cerrar sesión/.test(e.textContent)) && H.assert(r, 'toHaveURL', e => /login/.test(String(e.expected))) },
      { t: 'Verifica que el botón «Ingresar» es visible', f: (r, H) => H.assert(r, 'toBeVisible', e => e.el?.tagName === 'BUTTON' && /Ingresar/.test(e.el.textContent)) },
      { t: 'Reintenta con la contraseña Secret123', f: (r, H) => H.act(r, 'fill', e => e.id === 'p', 'Secret123') },
      { t: 'Verifica el mensaje de error exacto', f: (r, H) => H.assert(r, ['toHaveText', 'toContainText'], e => e.el?.getAttribute('role') === 'alert' && N(e.el.textContent) === 'Usuario o contraseña incorrectos') }
    ],
    hint: '«Cerrar sesión» es un botón de la barra superior. Después de cerrar sesión, la página de login es nueva: vuelve a llenar ambos campos.',
    sol: START + `test('sesión completa', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Usuario').fill('standard_user');
  await page.getByLabel('Contraseña').fill('secret123');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page.getByRole('heading', { name: 'Inventario' })).toBeVisible();

  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page).toHaveURL(/login/);
  await expect(page.getByRole('button', { name: 'Ingresar' })).toBeVisible();

  await page.getByLabel('Usuario').fill('standard_user');
  await page.getByLabel('Contraseña').fill('Secret123');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page.getByRole('alert')).toHaveText('Usuario o contraseña incorrectos');
});`
  }
);

/* ---------------- Sección 2 ---------------- */
push(2,
  {
    type: 'code',
    q: 'Elimina un producto específico del carro.',
    task: `<p>Empieza en <code>/inventario</code>:</p>
<ol><li>Agrega <b>Mochila urbana</b> y <b>Botella térmica</b></li><li>Entra al carro con el enlace <b>Carro</b></li><li>Elimina <b>solo</b> la Botella térmica</li><li>Verifica con <code>toHaveCount</code> que queda 1 producto en la lista y que es la Mochila urbana</li></ol>
<p class="small">Regla: sin <code>nth()</code>, <code>first()</code> ni <code>last()</code>. Cada producto del carro tiene su propio botón «Eliminar».</p>`,
    app: 'tienda',
    start: START + `test('eliminar del carro', async ({ page }) => {\n  await page.goto('/inventario');\n\n});`,
    reqs: [
      { t: 'Agrega los dos productos desde el inventario', f: (r, H) => H.act(r, 'click', e => e.dataset.act === 'add' && e.dataset.id === 'mochila') && H.act(r, 'click', e => e.dataset.act === 'add' && e.dataset.id === 'botella') },
      { t: 'Elimina la Botella térmica y no la mochila', f: r => r.tests.some(t => t.state.cart.join() === 'mochila' && t.entries.some(e => e.name === 'click' && e.el?.dataset.act === 'del' && e.el.dataset.id === 'botella')) },
      { t: 'Verifica con toHaveCount(1) los productos del carro', f: (r, H) => H.assert(r, 'toHaveCount', e => e.expected === 1 && e.list?.[0]?.closest('.a-cartlist')) },
      { t: 'Verifica que el producto que queda es la Mochila urbana', f: (r, H) => H.assert(r, ['toHaveText', 'toContainText'], e => (e.el?.closest?.('.a-cartlist') || (Array.isArray(e.expected) && e.list)) && /Mochila urbana/.test(JSON.stringify(e.expected))) || H.assert(r, ['toContainText', 'toHaveText'], e => /Mochila urbana/.test(String(e.expected)) && !!e.el?.closest('.a-cartlist')) },
      { t: 'No usa nth(), first() ni last()', f: (r, H) => !H.usedAny(r, ['nth', 'first', 'last']) }
    ],
    hint: 'En el carro, cada fila es un <code>listitem</code>. Filtra por texto y busca el botón dentro: <code>page.getByRole(\'listitem\').filter({ hasText: \'Botella térmica\' }).getByRole(\'button\', { name: \'Eliminar\' })</code>. Después de eliminar, la lista tarda un instante en actualizarse; toHaveCount espera.',
    sol: START + `test('eliminar del carro', async ({ page }) => {
  await page.goto('/inventario');
  const producto = nombre => page.getByRole('listitem').filter({ hasText: nombre });
  await producto('Mochila urbana').getByRole('button', { name: 'Agregar al carro' }).click();
  await producto('Botella térmica').getByRole('button', { name: 'Agregar al carro' }).click();
  await page.getByRole('link', { name: 'Carro' }).click();
  await producto('Botella térmica').getByRole('button', { name: 'Eliminar' }).click();
  await expect(page.getByRole('listitem')).toHaveCount(1);
  await expect(page.getByRole('listitem')).toContainText('Mochila urbana');
});`
  },
  {
    type: 'code', final: true,
    q: 'Arma un carro y verifica su contenido.',
    task: `<p>Empieza en <code>/inventario</code>:</p>
<ol><li>Agrega <b>Gorro de lana</b> y luego <b>Botella térmica</b></li><li>Verifica que el contador del carro muestra <b>2</b></li><li>Verifica que esas dos tarjetas ahora tienen el botón <b>Quitar</b></li>
<li>Entra al carro y verifica que la lista contiene exactamente esos dos productos, en ese orden</li><li>Verifica que el total es <b>Total: $22.980</b></li></ol>
<p class="small">Reglas: solo localizadores getBy… (nada de CSS ni XPath) y sin nth(), first() ni last().</p>`,
    app: 'tienda',
    start: START + `test('carro con dos productos', async ({ page }) => {\n  await page.goto('/inventario');\n\n});`,
    reqs: [
      { t: 'Agrega solo el gorro y la botella, en ese orden', f: r => r.tests.some(t => t.state.cart.join() === 'gorro,botella') },
      { t: 'Verifica el contador en 2', f: (r, H) => H.assert(r, ['toHaveText', 'toContainText'], e => e.el?.dataset?.testid === 'cart-count' && String(e.expected) === '2') },
      { t: 'Verifica «Quitar» en ambas tarjetas', f: (r, H) => ['gorro', 'botella'].every(id => H.assert(r, ['toHaveText', 'toBeVisible', 'toContainText'], e => e.el?.dataset?.id === id && /Quitar/.test(e.el.textContent))) },
      { t: 'Verifica los dos productos del carro en orden', f: (r, H) => H.assert(r, ['toHaveText', 'toContainText'], e => Array.isArray(e.expected) && e.expected.length === 2 && /Gorro/.test(String(e.expected[0])) && /Botella/.test(String(e.expected[1]))) },
      { t: 'Verifica el total exacto', f: (r, H) => H.assert(r, ['toHaveText', 'toContainText'], e => e.el?.dataset?.testid === 'total' && /22\.980/.test(String(e.expected))) },
      { t: 'Sin CSS/XPath ni nth(), first(), last()', f: (r, H) => H.noCss(r) && !H.usedAny(r, ['nth', 'first', 'last']) }
    ],
    hint: 'Para verificar varios elementos en orden, pasa una lista: <code>await expect(page.getByRole(\'listitem\')).toContainText([\'Gorro de lana\', \'Botella térmica\'])</code>. El total tiene <code>data-testid="total"</code>.',
    sol: START + `test('carro con dos productos', async ({ page }) => {
  await page.goto('/inventario');
  const gorro = page.getByRole('listitem').filter({ hasText: 'Gorro de lana' });
  const botella = page.getByRole('listitem').filter({ hasText: 'Botella térmica' });
  await gorro.getByRole('button', { name: 'Agregar al carro' }).click();
  await botella.getByRole('button', { name: 'Agregar al carro' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('2');
  await expect(gorro.getByRole('button')).toHaveText('Quitar');
  await expect(botella.getByRole('button')).toHaveText('Quitar');

  await page.getByRole('link', { name: 'Carro' }).click();
  await expect(page.getByRole('listitem')).toContainText(['Gorro de lana', 'Botella térmica']);
  await expect(page.getByTestId('total')).toHaveText('Total: $22.980');
});`
  }
);

/* ---------------- Sección 3 ---------------- */
push(3,
  {
    type: 'code',
    q: 'Verifica los estados intermedios de un pago.',
    task: `<p>En <code>/checkout</code>, un buen test también revisa lo que pasa <i>mientras</i> se procesa:</p>
<ol><li>Haz clic en <b>Pagar $45.990</b></li><li>Verifica que el botón queda <b>deshabilitado</b></li><li>Verifica que se ve <b>Procesando pago…</b></li><li>Verifica que aparece <b>Pago aprobado</b></li><li>Verifica que el mensaje de procesando <b>desaparece</b></li></ol>
<p class="small">Reglas: sin waitForTimeout ni isVisible().</p>`,
    app: 'pago',
    start: START + `test('estados del pago', async ({ page }) => {\n  await page.goto('/checkout');\n\n});`,
    reqs: [
      { t: 'Verifica que el botón Pagar queda deshabilitado', f: (r, H) => H.assert(r, 'toBeDisabled', e => /Pagar/.test(e.el?.textContent || '')) },
      { t: 'Verifica que se ve «Procesando pago…»', f: (r, H) => txtAssert(r, H, /Procesando pago/) },
      { t: 'Verifica «Pago aprobado»', f: (r, H) => txtAssert(r, H, /^Pago aprobado$/) },
      { t: 'Verifica que el mensaje de procesando desaparece', f: r => hiddenAssert(r, /status|Procesando/) },
      { t: 'Sin waitForTimeout ni isVisible()', f: (r, H) => H.noWait(r) && noVis(r, H) }
    ],
    hint: 'Hay aserciones para cada estado: <code>toBeDisabled()</code>, <code>toBeVisible()</code> y <code>toBeHidden()</code>. El mensaje «Procesando pago…» tiene <code>role="status"</code>.',
    sol: START + `test('estados del pago', async ({ page }) => {
  await page.goto('/checkout');
  const pagar = page.getByRole('button', { name: /Pagar/ });
  await pagar.click();
  await expect(pagar).toBeDisabled();
  await expect(page.getByRole('status')).toHaveText('Procesando pago…');
  await expect(page.getByRole('heading', { name: 'Pago aprobado' })).toBeVisible();
  await expect(page.getByRole('status')).toBeHidden();
});`
  },
  {
    type: 'code', final: true,
    q: 'Una compra completa.',
    task: `<p>Automatiza el flujo completo de compra:</p>
<ol><li>Inicia sesión con <b>standard_user</b> / <b>secret123</b></li><li>Agrega <b>Chaqueta polar</b> y <b>Gorro de lana</b></li><li>Entra al carro y verifica <b>Total: $54.980</b></li>
<li>Haz clic en <b>Finalizar compra</b> y verifica que el botón queda deshabilitado</li><li>Verifica el mensaje <b>¡Gracias por tu compra!</b></li><li>Verifica que el contador del carro desaparece y que ya no hay productos en la lista</li></ol>
<p class="small">Reglas: sin waitForTimeout ni isVisible(). La compra tarda en procesarse.</p>`,
    app: 'tienda',
    start: START + `test('compra completa', async ({ page }) => {\n\n});`,
    reqs: [
      { t: 'Inicia sesión y agrega la chaqueta y el gorro', f: (r, H) => login(r, H) && H.act(r, 'click', e => e.dataset.id === 'chaqueta' && e.dataset.act === 'add') && H.act(r, 'click', e => e.dataset.id === 'gorro' && e.dataset.act === 'add') },
      { t: 'Verifica el total exacto en el carro', f: (r, H) => H.assert(r, ['toHaveText', 'toContainText'], e => e.el?.dataset?.testid === 'total' && /54\.980/.test(String(e.expected))) },
      { t: 'Verifica que «Finalizar compra» queda deshabilitado', f: (r, H) => H.assert(r, 'toBeDisabled', e => /Finalizar compra/.test(e.el?.textContent || '')) },
      { t: 'Verifica «¡Gracias por tu compra!»', f: (r, H) => r.tests.some(t => t.state.thanks) && txtAssert(r, H, /Gracias por tu compra/) },
      { t: 'Verifica que el contador desaparece y la lista queda vacía', f: r => hiddenAssert(r, /cart-count/) && hiddenAssert(r, /listitem|Eliminar/) },
      { t: 'Sin waitForTimeout ni isVisible()', f: (r, H) => H.noWait(r) && noVis(r, H) }
    ],
    hint: 'Para «ya no hay productos» puedes usar <code>await expect(page.getByRole(\'listitem\')).toHaveCount(0)</code>. Para el contador, <code>toBeHidden()</code>. Ojo con el orden: verifica primero el mensaje de gracias, así sabes que la compra terminó.',
    sol: START + `test('compra completa', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Usuario').fill('standard_user');
  await page.getByLabel('Contraseña').fill('secret123');
  await page.getByRole('button', { name: 'Ingresar' }).click();

  for (const nombre of ['Chaqueta polar', 'Gorro de lana']) {
    await page.getByRole('listitem').filter({ hasText: nombre })
      .getByRole('button', { name: 'Agregar al carro' }).click();
  }
  await page.getByRole('link', { name: 'Carro' }).click();
  await expect(page.getByTestId('total')).toHaveText('Total: $54.980');

  const finalizar = page.getByRole('button', { name: 'Finalizar compra' });
  await finalizar.click();
  await expect(finalizar).toBeDisabled();
  await expect(page.getByRole('status')).toHaveText('¡Gracias por tu compra!');
  await expect(page.getByTestId('cart-count')).toBeHidden();
  await expect(page.getByRole('listitem')).toHaveCount(0);
});`
  }
);

/* ---------------- Sección 4 ---------------- */
push(4,
  {
    type: 'code',
    q: 'Crea un Page Object para el inventario.',
    task: `<p>Escribe una clase <code>InventarioPage</code> con:</p>
<ul><li>Un método <code>agregar(nombre)</code> que agregue al carro el producto con ese nombre</li><li>Una propiedad <code>contador</code> con el localizador del contador del carro</li></ul>
<p>Luego un test que abra <code>/inventario</code>, agregue <b>Mochila urbana</b> y <b>Gorro de lana</b> usando tu clase, y verifique que <code>contador</code> muestra <b>2</b>.</p>`,
    app: 'tienda',
    start: START + `class InventarioPage {\n  constructor(page) {\n    this.page = page;\n  }\n}\n\ntest('agregar con Page Object', async ({ page }) => {\n\n});`,
    reqs: [
      { t: 'La clase tiene un método async agregar(nombre)', f: (r, H) => H.code(r, /class\s+InventarioPage[\s\S]*async\s+agregar\s*\(\s*\w+\s*\)/) },
      { t: 'La clase define this.contador', f: (r, H) => H.code(r, /this\.contador\s*=/) },
      { t: 'El test usa new InventarioPage(page) y llama dos veces a agregar()', f: (r, H) => H.code(r, /new\s+InventarioPage\s*\(\s*page\s*\)/) && (r.code.match(/\.agregar\s*\(/g) || []).length >= 2 },
      { t: 'Quedan en el carro solo la mochila y el gorro', f: r => r.tests.some(t => [...t.state.cart].sort().join() === 'gorro,mochila') },
      { t: 'Verifica el contador en 2', f: (r, H) => H.assert(r, ['toHaveText', 'toContainText'], e => e.el?.dataset?.testid === 'cart-count' && String(e.expected) === '2') }
    ],
    hint: 'Dentro del método usa el parámetro para filtrar: <code>this.page.getByRole(\'listitem\').filter({ hasText: nombre })</code>. En el test: <code>await expect(inventario.contador).toHaveText(\'2\')</code>.',
    sol: START + `class InventarioPage {
  constructor(page) {
    this.page = page;
    this.contador = page.getByTestId('cart-count');
  }
  async abrir() {
    await this.page.goto('/inventario');
  }
  async agregar(nombre) {
    await this.page.getByRole('listitem').filter({ hasText: nombre })
      .getByRole('button', { name: 'Agregar al carro' }).click();
  }
}

test('agregar con Page Object', async ({ page }) => {
  const inventario = new InventarioPage(page);
  await inventario.abrir();
  await inventario.agregar('Mochila urbana');
  await inventario.agregar('Gorro de lana');
  await expect(inventario.contador).toHaveText('2');
});`
  },
  {
    type: 'code',
    q: 'Genera varios tests desde una tabla de datos.',
    task: `<p>Tienes tres casos negativos de login. En vez de copiar el mismo test tres veces, recorre una lista y crea un test por caso:</p>
<table class="cmds"><tr><td>Usuario</td><td>Contraseña</td><td>Mensaje esperado</td></tr>
<tr><td><i>(vacío)</i></td><td>secret123</td><td>El usuario es obligatorio</td></tr>
<tr><td>standard_user</td><td><i>(vacío)</i></td><td>La contraseña es obligatoria</td></tr>
<tr><td>standard_user</td><td>clave_mala</td><td>Usuario o contraseña incorrectos</td></tr></table>
<p class="small">Cada test debe tener un nombre distinto, por ejemplo con el mensaje esperado.</p>`,
    app: 'tienda',
    start: START + `const casos = [\n  // completa los tres casos\n];\n\n`,
    reqs: [
      { t: 'Crea los tests dentro de un for o forEach', f: (r, H) => H.code(r, /(for\s*\(|\.forEach\s*\()[\s\S]*test\s*\(/) },
      { t: 'Se ejecutan 3 tests con nombres distintos', f: r => r.tests.length >= 3 && new Set(r.tests.map(t => t.title)).size === r.tests.length },
      { t: 'Cada mensaje esperado se verifica en su propio test', f: r => ['El usuario es obligatorio', 'La contraseña es obligatoria', 'Usuario o contraseña incorrectos'].every(m => r.tests.some(t => t.entries.some(e => e.type === 'assert' && e.status === 'ok' && e.el?.getAttribute('role') === 'alert' && N(e.el.textContent) === m && String(e.expected) === m))) },
      { t: 'Cada test verifica que sigue en /login', f: r => r.tests.filter(t => t.entries.some(e => e.matcher === 'toHaveURL' && e.status === 'ok')).length >= 3 }
    ],
    hint: 'Estructura: <code>for (const caso of casos) { test(`login: ${caso.mensaje}`, async ({ page }) => { ... }); }</code>. Puedes llamar <code>fill(caso.usuario)</code> aunque el valor sea un texto vacío.',
    sol: START + `const casos = [
  { usuario: '', clave: 'secret123', mensaje: 'El usuario es obligatorio' },
  { usuario: 'standard_user', clave: '', mensaje: 'La contraseña es obligatoria' },
  { usuario: 'standard_user', clave: 'clave_mala', mensaje: 'Usuario o contraseña incorrectos' },
];

for (const caso of casos) {
  test(\`login inválido: \${caso.mensaje}\`, async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Usuario').fill(caso.usuario);
    await page.getByLabel('Contraseña').fill(caso.clave);
    await page.getByRole('button', { name: 'Ingresar' }).click();
    await expect(page.getByRole('alert')).toHaveText(caso.mensaje);
    await expect(page).toHaveURL(/login/);
  });
}`
  },
  {
    type: 'code', final: true,
    q: 'Una suite con tres Page Objects.',
    task: `<p>Construye una suite mantenible para la tienda:</p>
<ol><li>Clases <code>LoginPage</code>, <code>InventarioPage</code> y <code>CarroPage</code></li>
<li>Un <code>test.describe</code> con un <code>beforeEach</code> que inicie sesión usando <code>LoginPage</code></li>
<li>Test 1: agrega <b>Mochila urbana</b> y <b>Chaqueta polar</b>, entra al carro, verifica <b>Total: $74.980</b>, finaliza la compra y verifica <b>¡Gracias por tu compra!</b></li>
<li>Test 2: agrega <b>Botella térmica</b> y <b>Gorro de lana</b>, entra al carro, elimina el gorro y verifica que queda 1 producto y <b>Total: $12.990</b></li></ol>
<p class="small">Las aserciones van en los tests, no dentro de las clases.</p>`,
    app: 'tienda',
    start: START + `class LoginPage {\n  constructor(page) {\n    this.page = page;\n  }\n}\n\nclass InventarioPage {\n  constructor(page) {\n    this.page = page;\n  }\n}\n\nclass CarroPage {\n  constructor(page) {\n    this.page = page;\n  }\n}\n\ntest.describe('Compras', () => {\n\n});`,
    reqs: [
      { t: 'Define las tres clases', f: (r, H) => ['LoginPage', 'InventarioPage', 'CarroPage'].every(c => H.code(r, new RegExp('class\\s+' + c + '\\b'))) },
      { t: 'beforeEach inicia sesión con new LoginPage(page) en cada test', f: (r, H) => H.code(r, /beforeEach\s*\(\s*async[\s\S]*new\s+LoginPage\s*\(\s*page\s*\)/) && r.tests.length >= 2 && loginEach(r) },
      { t: 'Las clases no contienen expect()', f: r => !/class\s+\w+Page\s*\{(?:(?!\n\}).)*expect\s*\(/s.test(r.code) },
      { t: 'Test 1: total $74.980 y compra finalizada', f: (r, H) => r.tests.some(t => t.state.thanks && t.entries.some(e => e.type === 'assert' && e.status === 'ok' && e.el?.dataset?.testid === 'total' && /74\.980/.test(String(e.expected)))) && txtAssert(r, H, /Gracias por tu compra/) },
      { t: 'Test 2: elimina el gorro y verifica 1 producto y $12.990', f: r => r.tests.some(t => t.state.cart.join() === 'botella' && t.entries.some(e => e.name === 'click' && e.el?.dataset.act === 'del' && e.el.dataset.id === 'gorro') && t.entries.some(e => e.matcher === 'toHaveCount' && e.status === 'ok' && e.expected === 1) && t.entries.some(e => e.status === 'ok' && e.el?.dataset?.testid === 'total' && /12\.990/.test(String(e.expected)))) }
    ],
    hint: 'Ideas de métodos: <code>LoginPage.ingresar(usuario, clave)</code>, <code>InventarioPage.agregar(nombre)</code> e <code>irAlCarro()</code>, <code>CarroPage.eliminar(nombre)</code> y <code>finalizar()</code>. Guarda en <code>CarroPage</code> los localizadores <code>this.total</code> y <code>this.productos</code> para usarlos en las aserciones.',
    sol: START + `class LoginPage {
  constructor(page) {
    this.page = page;
  }
  async ingresar(usuario, clave) {
    await this.page.goto('/login');
    await this.page.getByLabel('Usuario').fill(usuario);
    await this.page.getByLabel('Contraseña').fill(clave);
    await this.page.getByRole('button', { name: 'Ingresar' }).click();
  }
}

class InventarioPage {
  constructor(page) {
    this.page = page;
  }
  async agregar(nombre) {
    await this.page.getByRole('listitem').filter({ hasText: nombre })
      .getByRole('button', { name: 'Agregar al carro' }).click();
  }
  async irAlCarro() {
    await this.page.getByRole('link', { name: 'Carro' }).click();
  }
}

class CarroPage {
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

test.describe('Compras', () => {
  test.beforeEach(async ({ page }) => {
    await new LoginPage(page).ingresar('standard_user', 'secret123');
    await expect(page).toHaveURL(/inventario/);
  });

  test('compra de dos productos', async ({ page }) => {
    const inventario = new InventarioPage(page);
    const carro = new CarroPage(page);
    await inventario.agregar('Mochila urbana');
    await inventario.agregar('Chaqueta polar');
    await inventario.irAlCarro();
    await expect(carro.total).toHaveText('Total: $74.980');
    await carro.finalizar();
    await expect(carro.mensaje).toHaveText('¡Gracias por tu compra!');
  });

  test('eliminar un producto del carro', async ({ page }) => {
    const inventario = new InventarioPage(page);
    const carro = new CarroPage(page);
    await inventario.agregar('Botella térmica');
    await inventario.agregar('Gorro de lana');
    await inventario.irAlCarro();
    await carro.eliminar('Gorro de lana');
    await expect(carro.productos).toHaveCount(1);
    await expect(carro.total).toHaveText('Total: $12.990');
  });
});`
  }
);

/* ---------------- Sección 5 ---------------- */
push(5,
  {
    type: 'code',
    q: 'Corrige un formulario automatizado por IA.',
    task: `<p>La IA escribió este test de <code>/registro</code> sin ver la página. Corrígelo para que registre a <b>Ippo Makunouchi</b> (<b>ippo@kamogawagym.jp</b>, país <b>Japón</b>, términos aceptados) y verifique el mensaje completo <b>Cuenta creada para Ippo Makunouchi</b>.</p>
<p class="small">Reglas: sin CSS ni XPath, sin waitForTimeout, y la casilla se marca con <code>check()</code>.</p>`,
    app: 'registro',
    start: START + `// Generado por IA
test('registro', async ({ page }) => {
  await page.goto('/registro');
  await page.fill('#name', 'Ippo Makunouchi');
  await page.getByLabel('Correo electrónico').fill('ippo@kamogawagym.jp');
  await page.getByLabel('Confirmar correo').fill('ippo@kamogawagym.jp');
  await page.getByLabel('País').fill('Japón');
  await page.getByText('Acepto').click();
  await page.click('button[type=submit]');
  await page.waitForTimeout(2000);
  await expect(page.getByText('Cuenta creada')).toBeVisible();
});`,
    reqs: [
      { t: 'Completa nombre, correo y confirmación', f: (r, H) => H.act(r, 'fill', e => e.id === 'nombre', 'Ippo Makunouchi') && H.act(r, 'fill', e => e.id === 'correo', 'ippo@kamogawagym.jp') && H.act(r, 'fill', e => e.id === 'correo2', 'ippo@kamogawagym.jp') },
      { t: 'Selecciona Japón con selectOption()', f: (r, H) => H.act(r, 'selectOption', e => e.id === 'pais' && e.value === 'jp') },
      { t: 'Marca los términos con check()', f: (r, H) => H.act(r, 'check', e => e.id === 'tyc') },
      { t: 'Verifica el mensaje completo con toHaveText', f: (r, H) => H.assert(r, 'toHaveText', e => e.el?.getAttribute('role') === 'status' && String(e.expected) === 'Cuenta creada para Ippo Makunouchi') },
      { t: 'Sin CSS/XPath ni waitForTimeout', f: (r, H) => H.noCss(r) && H.noWait(r) }
    ],
    hint: 'Ejecuta primero el test tal como está y lee cada error: te dirá qué línea falla y por qué. Hay cinco problemas distintos.',
    sol: START + `test('registro', async ({ page }) => {
  await page.goto('/registro');
  await page.getByLabel('Nombre completo').fill('Ippo Makunouchi');
  await page.getByLabel('Correo electrónico', { exact: true }).fill('ippo@kamogawagym.jp');
  await page.getByLabel('Confirmar correo electrónico').fill('ippo@kamogawagym.jp');
  await page.getByLabel('País').selectOption('Japón');
  await page.getByLabel('Acepto los términos y condiciones').check();
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByRole('status')).toHaveText('Cuenta creada para Ippo Makunouchi');
});`
  },
  {
    type: 'code',
    q: 'Convierte un plan del planner en tests.',
    task: `<p>El agente planner dejó este plan en <code>specs/buscador.md</code>. Escribe un test por escenario.</p>
<pre class="plan"><code>## 2.1 Búsqueda sin resultados
Pasos: abrir /productos, buscar "tablet" y presionar Enter
Esperado:
- la tabla no muestra filas de datos
- el texto de resultados dice "0 productos"

## 2.2 La búsqueda no distingue mayúsculas
Pasos: abrir /productos, buscar "MONITOR" y presionar Enter
Esperado:
- queda 1 fila de datos y contiene "Monitor 24 pulgadas"
- el texto de resultados dice "1 producto"</code></pre>`,
    app: 'buscador',
    start: START + `test.describe('Buscador (plan 2)', () => {\n\n});`,
    reqs: [
      { t: 'Hay un test por escenario (al menos 2)', f: r => r.tests.length >= 2 },
      { t: '2.1: busca «tablet» y verifica 0 filas y «0 productos»', f: r => r.tests.some(t => t.entries.some(e => e.name === 'fill' && e.args?.[0] === 'tablet') && t.entries.some(e => e.matcher === 'toHaveCount' && e.status === 'ok' && e.expected === 0) && t.entries.some(e => e.status === 'ok' && e.el?.dataset?.testid === 'resultados' && String(e.expected) === '0 productos')) },
      { t: '2.2: busca «MONITOR» en mayúsculas y verifica 1 fila con el monitor', f: r => r.tests.some(t => t.entries.some(e => e.name === 'fill' && e.args?.[0] === 'MONITOR') && t.entries.some(e => e.matcher === 'toHaveCount' && e.status === 'ok' && e.expected === 1) && t.entries.some(e => e.type === 'assert' && e.status === 'ok' && /Monitor 24 pulgadas/.test(String(e.expected)))) },
      { t: '2.2: verifica «1 producto»', f: r => r.tests.some(t => t.entries.some(e => e.status === 'ok' && e.el?.dataset?.testid === 'resultados' && String(e.expected) === '1 producto')) },
      { t: 'Sin waitForTimeout', f: (r, H) => H.noWait(r) }
    ],
    hint: 'Las filas de datos: <code>page.getByRole(\'rowgroup\').nth(1).getByRole(\'row\')</code>. Verifica primero el texto de resultados: esa aserción espera a que termine la búsqueda.',
    sol: START + `test.describe('Buscador (plan 2)', () => {
  const filas = page => page.getByRole('rowgroup').nth(1).getByRole('row');

  test.beforeEach(async ({ page }) => {
    await page.goto('/productos');
  });

  test('2.1 búsqueda sin resultados', async ({ page }) => {
    await page.getByRole('searchbox').fill('tablet');
    await page.getByRole('searchbox').press('Enter');
    await expect(page.getByTestId('resultados')).toHaveText('0 productos');
    await expect(filas(page)).toHaveCount(0);
  });

  test('2.2 no distingue mayúsculas', async ({ page }) => {
    await page.getByRole('searchbox').fill('MONITOR');
    await page.getByRole('searchbox').press('Enter');
    await expect(page.getByTestId('resultados')).toHaveText('1 producto');
    await expect(filas(page)).toHaveCount(1);
    await expect(filas(page)).toContainText('Monitor 24 pulgadas');
  });
});`
  },
  {
    type: 'code', final: true,
    q: 'Haz de healer en una app que cambió.',
    task: `<p>Salió una versión nueva de la tienda y la suite quedó en rojo. Haz el trabajo del agente healer, con criterio de QA:</p>
<ol><li>Ejecuta la suite, lee los errores y revisa la app nueva en el navegador</li>
<li>Arregla los localizadores <b>sin debilitar las aserciones</b>: el título se verifica por su texto exacto y el contador sigue verificándose en 1</li>
<li>Agrega un tercer test para el escenario 3 del plan: <i>agregar la Mochila urbana, entrar a la bolsa, sacarla y verificar el mensaje de bolsa vacía</i></li></ol>
<p class="small">Reglas: sin CSS/XPath, sin waitForTimeout y sin nth(), first() ni last().</p>`,
    app: 'tienda2',
    start: START + `test.describe('Tienda', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Usuario').fill('standard_user');
    await page.getByLabel('Contraseña').fill('secret123');
    await page.getByRole('button', { name: 'Ingresar' }).click();
    await expect(page).toHaveURL(/inventario/);
  });

  test('muestra el inventario', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Inventario' })).toBeVisible();
  });

  test('agrega la mochila', async ({ page }) => {
    await page.getByRole('listitem').filter({ hasText: 'Mochila urbana' })
      .getByRole('button', { name: 'Agregar al carro' }).click();
    await expect(page.getByTestId('cart-count')).toHaveText('1');
  });

  // Escenario 3 del plan: sacar un producto de la bolsa
});`,
    reqs: [
      { t: 'La suite tiene al menos 3 tests y todos inician sesión', f: r => r.tests.length >= 3 && loginEach(r) },
      { t: 'El título se verifica con su texto nuevo exacto', f: (r, H) => H.assert(r, ['toBeVisible', 'toHaveText'], e => e.el?.tagName === 'H1' && N(e.el.textContent) === 'Productos' && (/exact:\s*true/.test(e.loc?.desc || '') || /^Productos$/.test(String(e.expected)) || /\^Productos\$/.test(e.loc?.desc || '') || /name: 'Productos'/.test(e.loc?.desc || ''))) },
      { t: 'El contador se sigue verificando en 1', f: (r, H) => H.assert(r, ['toHaveText'], e => e.el?.dataset?.testid === 'cart-count' && String(e.expected) === '1') },
      { t: 'Escenario 3: saca la mochila y verifica «Tu bolsa está vacía»', f: (r, H) => r.tests.some(t => t.entries.some(e => e.name === 'click' && e.el?.dataset.act === 'del') && t.state.cart.length === 0) && txtAssert(r, H, /^Tu bolsa está vacía$/) },
      { t: 'Sin CSS/XPath, waitForTimeout ni nth/first/last', f: (r, H) => H.noCss(r) && H.noWait(r) && !H.usedAny(r, ['nth', 'first', 'last']) }
    ],
    hint: 'Revisa en el navegador simulado los textos nuevos: el botón de login, el título, el botón de agregar y el enlace de la bolsa cambiaron de nombre. La URL sigue siendo /inventario. En la bolsa, el botón para quitar un producto también cambió.',
    sol: START + `test.describe('Tienda', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Usuario').fill('standard_user');
    await page.getByLabel('Contraseña').fill('secret123');
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page).toHaveURL(/inventario/);
  });

  test('muestra el inventario', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Productos', exact: true })).toBeVisible();
  });

  test('agrega la mochila', async ({ page }) => {
    await page.getByRole('listitem').filter({ hasText: 'Mochila urbana' })
      .getByRole('button', { name: 'Añadir a la bolsa' }).click();
    await expect(page.getByTestId('cart-count')).toHaveText('1');
  });

  test('saca un producto de la bolsa', async ({ page }) => {
    await page.getByRole('listitem').filter({ hasText: 'Mochila urbana' })
      .getByRole('button', { name: 'Añadir a la bolsa' }).click();
    await page.getByRole('link', { name: 'Bolsa' }).click();
    await page.getByRole('listitem').filter({ hasText: 'Mochila urbana' })
      .getByRole('button', { name: 'Sacar' }).click();
    await expect(page.getByText('Tu bolsa está vacía')).toBeVisible();
  });
});`
  }
);
}
