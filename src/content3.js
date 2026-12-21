/* ------------------------------------------------------------------ */
{
  id: 3,
  title: 'Actuar y verificar',
  blurb: 'Acciones, esperas automáticas y aserciones que no fallan al azar.',
  lessons: [
    {
      t: 'Las acciones que más vas a usar',
      body: `
<table class="cmds">
<tr><td><code>click()</code></td><td>Botones, enlaces, cualquier cosa clicable.</td></tr>
<tr><td><code>fill('texto')</code></td><td>Borra el campo y escribe. Solo para inputs y textareas.</td></tr>
<tr><td><code>check()</code> / <code>uncheck()</code></td><td>Casillas y radios. Si ya estaba marcada, check() no la desmarca.</td></tr>
<tr><td><code>selectOption('Francia')</code></td><td>Listas desplegables <code>&lt;select&gt;</code>. Acepta el value o el texto visible.</td></tr>
<tr><td><code>press('Enter')</code></td><td>Presiona una tecla sobre el elemento.</td></tr>
<tr><td><code>hover()</code></td><td>Pasa el mouse por encima (menús, tooltips).</td></tr>
<tr><td><code>setInputFiles('cv.pdf')</code></td><td>Sube un archivo a un <code>input type="file"</code>.</td></tr>
</table>
<p class="tip">Prefiere <code>check()</code> antes que <code>click()</code> en casillas: deja la casilla marcada aunque ya lo estuviera, y falla si no quedó marcada.</p>`
    },
    {
      t: 'Playwright espera por ti',
      body: `
<p class="lead">Antes de cada acción, Playwright espera hasta 5 segundos (configurable) a que el elemento esté listo.</p>
<p>Para un <code>click()</code> verifica que el elemento:</p>
<ul class="dl"><li>exista y sea único,</li><li>esté visible,</li><li>esté estable (sin animación),</li><li>esté habilitado,</li><li>reciba el clic (que nada lo tape).</li></ul>
<p>Por eso casi nunca necesitas pausas. Si la app tarda, Playwright espera solo lo necesario.</p>
<pre><code>// ✗ Pausa fija: lenta si la app es rápida, insuficiente si es lenta
await page.waitForTimeout(3000);

// ✓ Espera exactamente hasta que aparezca
await expect(page.getByText('Pago aprobado')).toBeVisible();</code></pre>
<p class="tip"><code>waitForTimeout</code> en un test es una señal de alerta en cualquier revisión de código. La documentación oficial dice que solo sirve para depurar.</p>`
    },
    {
      t: 'Aserciones web-first',
      body: `
<p class="lead">Las aserciones sobre localizadores reintentan hasta que se cumplen o se acaba el tiempo. Por eso llevan <code>await</code>.</p>
<table class="cmds">
<tr><td><code>toBeVisible()</code> / <code>toBeHidden()</code></td><td>Se ve o no se ve.</td></tr>
<tr><td><code>toHaveText('…')</code></td><td>Texto completo (ignora espacios extra).</td></tr>
<tr><td><code>toContainText('…')</code></td><td>Contiene ese texto.</td></tr>
<tr><td><code>toHaveValue('…')</code></td><td>Valor de un input.</td></tr>
<tr><td><code>toBeChecked()</code></td><td>Casilla marcada.</td></tr>
<tr><td><code>toBeEnabled()</code> / <code>toBeDisabled()</code></td><td>Habilitado o no.</td></tr>
<tr><td><code>toHaveCount(3)</code></td><td>Cantidad de elementos que encuentra el localizador.</td></tr>
<tr><td><code>expect(page).toHaveURL(/x/)</code></td><td>URL actual.</td></tr>
</table>
<p>Para negar, usa <code>.not</code>: <code>await expect(boton).not.toBeVisible()</code>.</p>`
    },
    {
      t: 'La trampa de isVisible()',
      body: `
<p class="lead">Estas dos líneas parecen iguales. No lo son.</p>
<pre><code>// ✗ Mira UNA vez, en este instante, y compara
expect(await page.getByText('Pago aprobado').isVisible()).toBe(true);

// ✓ Reintenta hasta 5 segundos
await expect(page.getByText('Pago aprobado')).toBeVisible();</code></pre>
<p><code>isVisible()</code>, <code>textContent()</code>, <code>count()</code> e <code>inputValue()</code> leen el valor en el momento. Si el mensaje aparece medio segundo después, la primera línea falla y la segunda pasa.</p>
<p><code>toBe()</code>, <code>toEqual()</code> y <code>toContain()</code> son aserciones genéricas: comparan valores y nunca reintentan. Úsalas para datos que ya tienes, no para la página.</p>
<p class="tip">Si quieres seguir validando aunque algo falle, usa <code>expect.soft(...)</code>: registra el fallo y el test continúa hasta el final.</p>`
    },
    {
      t: 'Tablas y listas',
      body: `
<p class="lead">Para verificar resultados de búsqueda o tablas, combina localizadores con <code>toHaveCount</code> y <code>filter</code>.</p>
<pre><code>const filas = page.getByRole('row');
await expect(filas).toHaveCount(4); // ¡ojo! incluye la fila de encabezados

// Solo las filas de datos que mencionan "Teclado"
const teclados = page.getByRole('row').filter({ hasText: 'Teclado' });
await expect(teclados).toHaveCount(2);
await expect(teclados.first()).toContainText('Teclado mecánico');</code></pre>
<p>Para verificar el texto de varios elementos a la vez, pasa una lista:</p>
<pre><code>await expect(page.getByRole('listitem')).toHaveText(['Uno', 'Dos', 'Tres']);</code></pre>`
    }
  ],
  quiz: [
    {
      type: 'mc',
      q: 'Después de pagar, «Pago aprobado» aparece 2 segundos más tarde. ¿Qué pasa con esta línea?',
      code: `expect(await page.getByText('Pago aprobado').isVisible()).toBe(true);`,
      opts: [
        'Falla: isVisible() revisa una sola vez, en ese instante, y toBe() no reintenta.',
        'Pasa: isVisible() espera hasta 5 segundos a que aparezca el texto.',
        'Pasa, porque el await hace que espere a que la página termine de cargar.',
        'Falla por modo estricto.'
      ],
      a: 0,
      why: 'El <code>await</code> solo espera a que isVisible() responda, y responde «false» de inmediato. La versión correcta es <code>await expect(page.getByText(\'Pago aprobado\')).toBeVisible()</code>.'
    },
    {
      type: 'multi',
      q: 'Marca las aserciones que reintentan automáticamente hasta que se cumplen.',
      opts: [
        "await expect(page.getByRole('alert')).toHaveText('Guardado')",
        "expect(await page.getByRole('row').count()).toBe(3)",
        "await expect(page).toHaveURL(/perfil/)",
        "expect(titulo).toEqual('Inventario')",
        "await expect(page.getByRole('row')).toHaveCount(3)",
        "await expect(page.getByLabel('Acepto')).toBeChecked()"
      ],
      a: [0, 2, 4, 5],
      why: 'Las aserciones web-first reciben un localizador o <code>page</code>. Las que reciben un valor ya calculado (<code>count()</code>, un string) comparan una sola vez.'
    },
    {
      type: 'bug',
      q: 'Este test falla siempre en la línea del país. Marca la línea con el error.',
      lines: [
        "test('perfil', async ({ page }) => {",
        "  await page.goto('/perfil');",
        "  await page.getByLabel('Nombre').fill('Tony');",
        "  await page.getByLabel('País').fill('Estados Unidos');",
        "  await page.getByLabel('Recibir novedades').check();",
        "  await page.getByRole('button', { name: 'Guardar' }).click();",
        "});"
      ],
      a: [3],
      why: '«País» es una lista desplegable (<code>&lt;select&gt;</code>). <code>fill()</code> solo funciona con campos de texto; para listas se usa <code>selectOption(\'Chile\')</code>.'
    },
    {
      type: 'blanks',
      q: 'Completa con la aserción correcta en cada línea.',
      code: `// la URL contiene "checkout"
await expect(page).[[toHaveURL]](/checkout/);
// el campo correo tiene el valor escrito
await expect(page.getByLabel('Correo')).[[toHaveValue]]('tony@stark.com');
// hay exactamente 3 productos en la lista
await expect(page.getByRole('listitem')).[[toHaveCount]](3);
// el botón Pagar no se puede presionar
await expect(page.getByRole('button', { name: 'Pagar' })).[[toBeDisabled]]();
// el spinner ya no se ve
await expect(page.getByRole('status')).[[not]].toBeVisible();`,
      alts: { 4: ['not', 'not.toBeVisible'] },
      why: 'Cada aserción web-first tiene un propósito concreto. Para negar cualquiera de ellas se antepone <code>.not</code>.'
    },
    {
      type: 'mc',
      q: 'Un compañero agregó <code>await page.waitForTimeout(5000)</code> antes de cada aserción «para que no falle». ¿Cuál es el problema principal?',
      opts: [
        'Hace la suite mucho más lenta y aun así no garantiza nada: si la app tarda 6 segundos, falla igual.',
        'waitForTimeout no existe en Playwright.',
        'Rompe el modo estricto.',
        'Ninguno: es la forma recomendada de esperar respuestas del servidor.'
      ],
      a: 0,
      why: 'Una pausa fija siempre cuesta lo mismo y no sabe cuándo la app está lista. Las aserciones web-first esperan lo justo.'
    },
    {
      type: 'code',
      q: 'Verifica un pago que tarda en procesarse.',
      task: `<p>En <code>/checkout</code>:</p>
<ol><li>Haz clic en <b>Pagar $45.990</b></li><li>Verifica que aparece <b>Pago aprobado</b> (tarda unos segundos)</li><li>Verifica que el número de orden contiene <b>48213</b></li></ol>
<p class="small">Regla: sin <code>waitForTimeout</code>.</p>`,
      app: 'pago',
      start: `import { test, expect } from '@playwright/test';

test('pago aprobado', async ({ page }) => {
  await page.goto('/checkout');

});`,
      reqs: [
        { t: 'Hace clic en el botón Pagar', f: (r, H) => H.act(r, 'click', e => /Pagar/.test(e.textContent)) },
        { t: 'Verifica «Pago aprobado» con una aserción web-first', f: (r, H) => H.assert(r, ['toBeVisible', 'toHaveText', 'toContainText'], e => e.el && /Pago aprobado/.test(e.el.textContent) && !/N° de orden/.test(e.el.textContent)) },
        { t: 'Verifica que el número de orden contiene 48213', f: (r, H) => H.assert(r, ['toContainText', 'toHaveText'], e => e.el && /48213/.test(e.el.textContent) && /48213/.test(String(e.expected))) },
        { t: 'No usa waitForTimeout', f: (r, H) => H.noWait(r) }
      ],
      hint: 'El tiempo de espera por defecto (5 s) alcanza. El número de orden tiene <code>data-testid="orden"</code>; como el texto completo es «N° de orden: 48213», te conviene <code>toContainText</code>.',
      sol: `import { test, expect } from '@playwright/test';

test('pago aprobado', async ({ page }) => {
  await page.goto('/checkout');
  await page.getByRole('button', { name: /Pagar/ }).click();
  await expect(page.getByRole('heading', { name: 'Pago aprobado' })).toBeVisible();
  await expect(page.getByTestId('orden')).toContainText('48213');
});`
    },
    {
      type: 'code',
      q: 'Prueba un buscador con resultados en tabla.',
      task: `<p>En <code>/productos</code>:</p>
<ol><li>Escribe <b>teclado</b> en el buscador y presiona <b>Enter</b></li><li>Verifica con <code>toHaveCount</code> que la tabla muestra <b>2 productos</b></li><li>Verifica que la primera fila de resultados contiene <b>Teclado mecánico</b></li></ol>
<p class="small">Mira bien la tabla antes de contar filas.</p>`,
      app: 'buscador',
      start: `import { test, expect } from '@playwright/test';

test('buscar teclados', async ({ page }) => {
  await page.goto('/productos');

});`,
      reqs: [
        { t: 'Escribe «teclado» en el buscador', f: (r, H) => H.act(r, 'fill', e => e.type === 'search', /^teclado$/i) || H.act(r, 'pressSequentially', e => e.type === 'search', /^teclado$/i) },
        { t: 'Presiona Enter', f: (r, H) => H.has(r, e => e.name === 'press' && e.key === 'Enter') },
        { t: 'Verifica con toHaveCount que la tabla quedó con 2 filas de datos (no solo que existen 2 teclados)', f: (r, H) => H.assert(r, 'toHaveCount', e => {
          const body = e.list?.[0]?.closest('table')?.querySelectorAll('tbody tr');
          return !!body && body.length === 2 && [...body].every(tr => e.list.includes(tr)) && e.expected === e.list.length;
        }) },
        { t: 'Verifica que la primera fila contiene «Teclado mecánico»', f: (r, H) => H.assert(r, ['toContainText', 'toHaveText'], e => e.el?.tagName === 'TR' || e.el?.tagName === 'TD' ? /Teclado mecánico/.test(e.el.textContent) && /Teclado mecánico/.test(String(e.expected)) : false) },
        { t: 'No usa waitForTimeout', f: (r, H) => H.noWait(r) }
      ],
      hint: 'Antes de buscar ya hay 2 filas con «Teclado» en la tabla, así que contar filas filtradas por texto pasaría aunque el buscador no funcionara. Cuenta todas las filas del cuerpo de la tabla: <code>page.getByRole(\'rowgroup\').nth(1).getByRole(\'row\')</code> (el primer rowgroup es el encabezado).',
      sol: `import { test, expect } from '@playwright/test';

test('buscar teclados', async ({ page }) => {
  await page.goto('/productos');
  const buscador = page.getByRole('searchbox', { name: 'Buscar productos' });
  await buscador.fill('teclado');
  await buscador.press('Enter');
  const filas = page.getByRole('rowgroup').nth(1).getByRole('row');
  await expect(filas).toHaveCount(2);
  await expect(filas.first()).toContainText('Teclado mecánico');
});`
    }
  ]
},
