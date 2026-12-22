/* ===== Ejercicios de código adicionales y desafíos finales ===== */
{
const push = (id, ...qs) => SECTIONS.find(s => s.id === id).quiz.push(...qs);
const login = (r, H) => H.act(r, 'fill', e => e.id === 'u', 'standard_user') && H.act(r, 'fill', e => e.id === 'p', 'secret123');
const loginEach = r => r.tests.every(t => t.entries.some(e => e.type === 'action' && e.el?.id === 'p' && e.status === 'ok'));
const clic = re => e => e.name === 'click' && re.test(e.el?.textContent);
const quedaUno = (rt, H, o) => H.cuenta(rt, '.a-cartlist', 'li', 1, o);
const busca = (t, txt) => Engine.H.act({ tests: [t] }, 'fill', null, txt);
const nombres = PRODUCTS.map(p => p.name);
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
      { t: 'Verifica el mensaje completo «El usuario es obligatorio», no solo una parte', f: (r, H) => H.dice(r, '[role=alert]', 'El usuario es obligatorio') },
      { t: 'Verifica con toHaveURL() que la URL sigue siendo /login', f: (r, H) => H.url(r, '/login') }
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
      { t: 'Verifica con toHaveURL() que la URL es /carro', f: (r, H) => H.url(r, '/carro') },
      { t: 'Verifica el título completo «Tu carro»', f: (r, H) => H.dice(r, 'h1', 'Tu carro') },
      { t: 'Verifica el mensaje completo «Tu carro está vacío»', f: (r, H) => H.dice(r, 'p', 'Tu carro está vacío') }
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
      { t: 'Inicia sesión y verifica el título «Inventario»', f: (r, H) => login(r, H) && H.dice(r, 'h1', 'Inventario') },
      { t: 'Cierra sesión y, después, verifica con toHaveURL() que la URL es /login', f: (r, H) => H.url(r, '/login', clic(/Cerrar sesión/)) },
      { t: 'Después de cerrar sesión, verifica que el botón «Ingresar» es visible', f: (r, H) => H.dice(r, 'form button', 'Ingresar', { tras: clic(/Cerrar sesión/) }) },
      { t: 'Reintenta con la contraseña Secret123', f: (r, H) => H.act(r, 'fill', e => e.id === 'p', 'Secret123') },
      { t: 'Verifica el mensaje completo «Usuario o contraseña incorrectos»', f: (r, H) => H.dice(r, '[role=alert]', 'Usuario o contraseña incorrectos') }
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
      { t: 'Verifica con toHaveCount(1) que en el carro queda un solo producto en total (sin filtrar por nombre)', f: (r, H) => quedaUno(r, H, { con: ['toHaveCount'] }) },
      { t: 'Verifica en el carro que el producto que queda es la Mochila urbana', f: (r, H) => H.producto(r, '.a-cartlist li', 'Mochila urbana', nombres) },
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
      { t: 'Verifica el contador en 2', f: (r, H) => H.dice(r, '[data-testid=cart-count]', '2') },
      { t: 'Verifica «Quitar» en ambas tarjetas', f: (r, H) => ['gorro', 'botella'].every(id => H.dice(r, `button[data-id=${id}]`, 'Quitar')) },
      { t: 'Verifica los dos productos del carro y su orden en una sola aserción, con una lista', f: (r, H) => H.producto(r, '.a-cartlist li:first-child', 'Gorro de lana', nombres) && H.producto(r, '.a-cartlist li:last-child', 'Botella térmica', nombres) && H.verifs(r).some(e => H.depende(e, c => { const l = c.querySelector('.a-cartlist'); if (!l) return false; l.append(l.firstElementChild); })) },
      { t: 'Verifica el total $22.980', f: (r, H) => H.dice(r, '[data-testid=total]', '22.980') },
      { t: 'Sin CSS/XPath ni nth(), first(), last()', f: (r, H) => H.noCss(r) && !H.usedAny(r, ['nth', 'first', 'last']) }
    ],
    hint: 'Para verificar varios elementos en orden, pasa una lista: <code>await expect(page.getByRole(\'listitem\')).toContainText([\'Gorro de lana\', \'Botella térmica\'])</code>. Esa aserción acepta que haya más productos; <code>toHaveCount(2)</code> confirma que son solo esos dos. El total tiene <code>data-testid="total"</code>.',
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
  await expect(page.getByRole('listitem')).toHaveCount(2);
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
      { t: 'Verifica que el botón Pagar queda deshabilitado', f: (r, H) => H.apagado(r, '[data-act=pagar]') },
      { t: 'Verifica el texto completo «Procesando pago…»', f: (r, H) => H.dice(r, '[role=status]', 'Procesando pago') },
      { t: 'Verifica el texto completo «Pago aprobado»', f: (r, H) => H.dice(r, '.a-done h2', 'Pago aprobado') },
      { t: 'Al final, verifica que el mensaje de procesando ya no se ve', f: (r, H) => H.verifs(r).some(e => e.foto.querySelector('.a-done:not([hidden])') && H.depende(e, c => { c.querySelector('[role=status]').hidden = false; })) },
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
      { t: 'Verifica el total $54.980 en el carro', f: (r, H) => H.dice(r, '[data-testid=total]', '54.980') },
      { t: 'Verifica que «Finalizar compra» queda deshabilitado', f: (r, H) => H.apagado(r, '[data-act=buy]') },
      { t: 'Verifica el mensaje completo «¡Gracias por tu compra!»', f: (r, H) => H.dice(r, '.a-ok', 'Gracias por tu compra') },
      { t: 'Después de comprar, verifica que el contador ya no se ve y que no queda ninguno de los dos productos en la lista', f: (r, H) => {
        const fin = H.verifs(r, clic(/Finalizar compra/));
        return fin.some(e => H.depende(e, c => { const b = c.querySelector('[data-testid=cart-count]'); if (!b) return false; b.hidden = false; b.textContent = '2'; })) &&
          ['Chaqueta polar', 'Gorro de lana'].every(n => fin.some(e => e.foto.querySelector('.a-ok') && H.depende(e, c => { c.querySelector('main').insertAdjacentHTML('beforeend', `<ul class="a-cartlist"><li><span>${n}</span><button>Eliminar</button></li></ul>`); })));
      } },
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
      { t: 'La clase tiene un método agregar(nombre)', f: (r, H) => H.code(r, /class\s+InventarioPage[\s\S]*(?<![.\w])(this\.)?agregar\s*(\(\s*(?:\.\.\.|[\w{[])(?:[^()]|\([^()]*\))*\)\s*\{|=\s*(async\b|\(\s*\w|\w+\s*=>))/) },
      { t: 'La clase tiene la propiedad contador', f: (r, H) => H.code(r, /this\.contador\s*=|\bget\s+contador\s*\(/) },
      { t: 'El test usa new InventarioPage(page) y agrega los productos con agregar(), una llamada por producto o en un bucle', f: (r, H) => {
        const usos = (H.limpio(r).match(/\.agregar\s*\(/g) || []).length;
        return H.code(r, /new\s+InventarioPage\s*\(\s*page\s*\)/) && (usos >= 2 || (usos === 1 && H.code(r, /\b(for|while)\s*\(|\.(forEach|map)\s*\(/)));
      } },
      { t: 'Quedan en el carro solo la mochila y el gorro', f: r => r.tests.some(t => [...t.state.cart].sort().join() === 'gorro,mochila') },
      { t: 'Verifica el contador en 2', f: (r, H) => H.dice(r, '[data-testid=cart-count]', '2') }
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
      { t: 'Crea los tests dentro de un bucle (for, forEach o map)', f: (r, H) => H.code(r, /(for\s*\(|\.(forEach|map)\s*\()[\s\S]*test\s*\(/) },
      { t: 'Se ejecutan 3 tests con nombres distintos', f: r => r.tests.length >= 3 && new Set(r.tests.map(t => t.title)).size === r.tests.length },
      { t: 'Cada mensaje completo se verifica en su propio test', f: (r, H) => ['El usuario es obligatorio', 'La contraseña es obligatoria', 'Usuario o contraseña incorrectos'].every(m => r.tests.some(t => H.dice(t, '[role=alert]', m))) },
      { t: 'Cada test verifica con toHaveURL() que sigue en /login', f: (r, H) => r.tests.every(t => H.url(t, '/login')) }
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
      { t: 'beforeEach inicia sesión con new LoginPage(page) en cada test', f: (r, H) => H.code(r, /beforeEach\s*\([\s\S]*new\s+LoginPage\s*\(/) && r.tests.length >= 2 && r.tests.every(t => t.entries.some(e => e.fase === 'before' && e.el?.id === 'p' && e.status === 'ok')) },
      { t: 'Las clases no contienen expect()', f: (r, H) => !H.clases(r).some(c => /^class\s+\w+Page\b/.test(c) && /\bexpect\s*[(.]/.test(c)) },
      { t: 'Test 1: verifica el total $74.980, finaliza la compra y verifica «¡Gracias por tu compra!»', f: (r, H) => r.tests.some(t => t.state.thanks && H.dice(t, '[data-testid=total]', '74.980') && H.dice(t, '.a-ok', 'Gracias por tu compra')) },
      { t: 'Test 2: elimina el gorro y verifica que queda 1 producto en total y $12.990', f: (r, H) => r.tests.some(t => t.state.cart.join() === 'botella' && t.entries.some(e => e.name === 'click' && e.el?.dataset.act === 'del' && e.el.dataset.id === 'gorro') && quedaUno(t, H) && H.dice(t, '[data-testid=total]', '12.990')) }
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
      { t: 'Verifica el mensaje completo «Cuenta creada para Ippo Makunouchi» con toHaveText', f: (r, H) => H.dice(r, '[role=status]', 'Cuenta creada para Ippo Makunouchi', { exacto: true, con: ['toHaveText'] }) },
      { t: 'Sin CSS/XPath ni waitForTimeout', f: (r, H) => H.noCss(r) && H.noWait(r) }
    ],
    hint: 'Ejecuta primero el test tal como está y lee cada error: te dirá qué línea falla y por qué. Hay siete problemas distintos.',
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
      { t: '2.1: busca «tablet» y verifica «0 productos» y que la tabla no tiene ninguna fila de datos (sin filtrar por texto)', f: (r, H) => r.tests.some(t => busca(t, 'tablet') && H.filas(t, 0) && H.dice(t, '[data-testid=resultados]', '0 productos')) },
      { t: '2.2: busca «MONITOR» en mayúsculas y verifica que queda 1 fila en total y que contiene «Monitor 24 pulgadas»', f: (r, H) => r.tests.some(t => busca(t, 'MONITOR') && H.filas(t, 1) && H.producto(t, 'tbody tr', 'Monitor 24 pulgadas', APPS.buscador.state().rows.map(x => x[0]))) },
      { t: '2.2: verifica «1 producto»', f: (r, H) => r.tests.some(t => busca(t, 'MONITOR') && H.dice(t, '[data-testid=resultados]', '1 producto')) },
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
      { t: 'El título se verifica con su texto nuevo exacto: con exact: true o con toHaveText', f: (r, H) => H.dice(r, 'h1', 'Productos', { exacto: true }) },
      { t: 'El contador se sigue verificando en 1, con toHaveText', f: (r, H) => H.dice(r, '[data-testid=cart-count]', '1', { exacto: true }) },
      { t: 'Escenario 3: saca la mochila y verifica «Tu bolsa está vacía»', f: (r, H) => r.tests.some(t => t.state.cart.length === 0 && H.dice(t, 'p', 'Tu bolsa está vacía', { tras: e => e.name === 'click' && e.el?.dataset.act === 'del' })) },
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
