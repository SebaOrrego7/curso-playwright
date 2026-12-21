/* ------------------------------------------------------------------ */
{
  id: 5,
  title: 'Automatizar con IA',
  blurb: 'Usar asistentes de IA y los agentes de Playwright sin perder el criterio de QA.',
  lessons: [
    {
      t: 'Dónde ayuda la IA y dónde no',
      body: `
<p class="lead">Un asistente de IA escribe código rápido. Tu trabajo es saber si ese código prueba lo correcto.</p>
<div class="map">
  <div><h4>Buen uso</h4><ul><li>Generar un primer borrador desde tu caso de prueba</li><li>Explicar un error largo de Playwright</li><li>Pasar tests repetidos a un Page Object</li><li>Proponer casos borde que no habías pensado</li></ul></div>
  <div><h4>Mal uso</h4><ul><li>Aceptar el código sin ejecutarlo</li><li>Pedirle «arregla el test» hasta que pase, aunque ya no verifique nada</li><li>Pegar contraseñas o datos reales de clientes</li><li>Dejar que decida el resultado esperado</li></ul></div>
</div>
<p class="tip">La IA no conoce tu negocio. Un test verde que no valida la regla de negocio es peor que no tener test: da falsa confianza.</p>`
    },
    {
      t: 'Un buen prompt para generar tests',
      body: `
<p class="lead">La IA responde tan bien como la información que le das. Usa esta plantilla:</p>
<pre><code>Actúa como QA automatizador con Playwright Test en TypeScript.

Caso de prueba: Login con contraseña incorrecta
Precondición: usuario standard_user existe
Pasos:
  1. Ir a /login
  2. Ingresar standard_user y una contraseña incorrecta
  3. Presionar «Ingresar»
Resultado esperado: se muestra «Usuario o contraseña incorrectos»
y la URL sigue siendo /login

Reglas:
- Usa getByRole / getByLabel; nada de CSS ni XPath
- Aserciones web-first con await expect(...)
- Prohibido waitForTimeout
- baseURL ya está configurada: usa rutas relativas

Este es el HTML del formulario: (pega aquí el fragmento)</code></pre>
<p>Pegar el HTML (o un snapshot de accesibilidad) evita que la IA invente localizadores que no existen.</p>`
    },
    {
      t: 'Playwright MCP: la IA usa el navegador',
      body: `
<p class="lead">MCP (Model Context Protocol) permite que un asistente como Claude, Copilot o Cursor controle un navegador real a través de Playwright.</p>
<pre><code>// configuración típica del servidor MCP en tu editor
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["@playwright/mcp@latest"]
    }
  }
}</code></pre>
<p>Con esto le puedes pedir «abre /login, inicia sesión y dime qué ves». El asistente navega y lee la página como un <b>snapshot de accesibilidad</b>: roles y nombres, los mismos que usa <code>getByRole</code>. No depende de capturas de pantalla.</p>
<p class="tip">Úsalo para explorar una pantalla nueva y obtener localizadores reales antes de escribir el test.</p>`
    },
    {
      t: 'Agentes de prueba de Playwright',
      body: `
<p class="lead">Playwright incluye tres agentes de IA que trabajan en cadena. Se instalan en tu proyecto con:</p>
<pre><code>npx playwright init-agents --loop=vscode</code></pre>
<p>(También hay opciones para Claude Code, Codex u OpenCode.)</p>
<ol class="rank">
<li><b>Planner</b><span>Explora la app y escribe un plan de pruebas en Markdown dentro de <code>specs/</code>. Parte de un test semilla (<code>seed.spec.ts</code>) que deja la app lista.</span></li>
<li><b>Generator</b><span>Convierte ese plan en archivos de test dentro de <code>tests/</code>, verificando los localizadores contra la app en vivo.</span></li>
<li><b>Healer</b><span>Ejecuta un test que falla, revisa la pantalla, propone un arreglo y lo vuelve a correr. Si cree que la funcionalidad está rota, puede marcar el test como omitido.</span></li>
</ol>
<p class="tip">Tú revisas el plan del planner como revisarías un plan de pruebas de un colega: ¿cubre los casos importantes? ¿los resultados esperados son los del negocio?</p>`
    },
    {
      t: 'Revisar código generado',
      body: `
<p class="lead">Antes de aceptar un test escrito por IA (o por un humano), revisa esta lista:</p>
<ul class="check">
<li>Cada acción y cada <code>expect</code> sobre la página tiene <code>await</code>.</li>
<li>Los localizadores son <code>getByRole</code> / <code>getByLabel</code> / <code>getByTestId</code>, no CSS con clases generadas ni <code>nth-child</code>.</li>
<li>No hay <code>waitForTimeout</code>.</li>
<li>Hay aserciones, y verifican el resultado esperado del caso, no solo que «algo» se ve.</li>
<li>Las aserciones son web-first (<code>toBeVisible</code>, <code>toHaveText</code>), no <code>isVisible()</code> con <code>toBe(true)</code>.</li>
<li>No hay contraseñas ni datos personales reales en el código.</li>
<li>Lo ejecutaste y lo viste pasar. Y si rompes a propósito la funcionalidad, falla.</li>
</ul>
<p class="tip">Ese último punto es el más importante: un test que nunca falla no está probando nada.</p>`
    }
  ],
  quiz: [
    {
      type: 'mc',
      q: 'Un test generado por el agente generator falla porque el botón cambió de «Comprar» a «Pagar ahora». ¿Qué agente está pensado para resolverlo?',
      opts: ['Healer', 'Planner', 'Generator, volviendo a generar toda la suite', 'Ninguno: los agentes solo crean tests nuevos'],
      a: 0,
      why: 'El healer ejecuta el test fallido, inspecciona la pantalla, busca el elemento equivalente y propone el parche. Aun así, revisa su cambio: si la funcionalidad está realmente rota, el arreglo correcto es reportar el bug.'
    },
    {
      type: 'mc',
      q: '¿Por qué Playwright MCP le entrega a la IA un snapshot de accesibilidad en vez de capturas de pantalla?',
      opts: [
        'Porque es texto estructurado con roles y nombres: la IA no tiene que interpretar píxeles y obtiene directamente lo que usa getByRole.',
        'Porque las capturas de pantalla no están permitidas en navegadores headless.',
        'Porque el snapshot incluye el código fuente del backend.',
        'Porque así la IA puede usar selectores CSS más precisos.'
      ],
      a: 0,
      why: 'El árbol de accesibilidad describe la página como la percibe un usuario: botones, campos, enlaces con sus nombres. Es preciso, liviano y se traduce directo a localizadores robustos.'
    },
    {
      type: 'bug',
      q: 'La IA generó este test y «pasa». Marca todas las líneas con problemas.',
      multi: true,
      lines: [
        "test('compra exitosa', async ({ page }) => {",
        "  await page.goto('https://qa.tienda.cl/checkout');",
        "  await page.getByLabel('Email').fill('bruce.wayne@wayne-enterprises.com');",
        "  await page.locator('div.sc-4f2a > button:nth-child(2)').click();",
        "  await page.waitForTimeout(4000);",
        "  expect(page.getByText('Compra confirmada')).toBeVisible();",
        "  await page.getByRole('link', { name: 'Volver' }).click();",
        "});"
      ],
      a: [2, 3, 4, 5],
      why: 'Línea 3: un correo con aspecto de persona real (usa datos ficticios del equipo). Línea 4: CSS frágil con clase generada y posición. Línea 5: pausa fija. Línea 6: falta <code>await</code>, así que la aserción nunca se espera y el test «pasa» aunque no aparezca el mensaje. La URL completa (línea 2) no es ideal con baseURL, pero funciona.'
    },
    {
      type: 'order',
      q: 'Ordena el flujo de trabajo con los agentes de Playwright.',
      items: [
        'Ejecutar npx playwright init-agents',
        'Escribir seed.spec.ts para dejar la app en el estado inicial',
        'Pedir al planner un plan y revisarlo en specs/',
        'Pedir al generator que convierta el plan en tests en tests/',
        'Ejecutar la suite y usar el healer en los tests que fallen',
        'Revisar los cambios del healer antes de hacer commit'
      ],
      why: 'Primero se instalan los agentes y la semilla, luego plan, generación y curación. La revisión humana cierra el ciclo.'
    },
    {
      type: 'multi',
      q: 'Vas a pedirle a una IA que te ayude con un test del sistema de pagos de producción. Marca lo que NO debes incluir en el prompt.',
      opts: [
        'La contraseña real del usuario administrador de QA',
        'El fragmento de HTML del formulario de pago',
        'Un archivo de logs con RUT y tarjetas de clientes reales',
        'Los pasos y el resultado esperado del caso de prueba',
        'El token de la API de producción',
        'Las reglas de estilo del equipo (getByRole, sin waitForTimeout)'
      ],
      a: [0, 2, 4],
      why: 'Credenciales, tokens y datos personales nunca se pegan en un asistente. El HTML, los pasos y las reglas del equipo son justo lo que la IA necesita.'
    },
    {
      type: 'code',
      q: 'Corrige un test generado por IA.',
      task: `<p>Una IA escribió este test para «agregar una tarea» en <code>/tareas</code>. Falla y además tiene malas prácticas. Corrígelo para que:</p>
<ol><li>Agregue la tarea <b>Revisar casos de regresión</b></li><li>Verifique que la tarea nueva aparece en la lista</li><li>Verifique que el contador dice <b>3 pendientes</b></li></ol>
<p class="small">Reglas: sin <code>waitForTimeout</code> y sin <code>locator()</code> con CSS o XPath.</p>`,
      app: 'tareas',
      start: `import { test, expect } from '@playwright/test';

// Generado por IA
test('agregar tarea', async ({ page }) => {
  await page.goto('/tareas');
  await page.locator('#app > div:nth-child(2) > input').fill('Revisar casos de regresión');
  await page.locator('.btn.btn-primary').click();
  await page.waitForTimeout(3000);
  expect(page.locator('li')).toHaveCount(1);
});`,
      reqs: [
        { t: 'Escribe la tarea en el campo y la agrega', f: (r, H) => H.act(r, 'fill', e => e.getAttribute('aria-label') === 'Nueva tarea', 'Revisar casos de regresión') && r.tests.some(t => t.state.items?.includes('Revisar casos de regresión')) },
        { t: 'Verifica que «Revisar casos de regresión» aparece en la lista', f: (r, H) => H.assert(r, ['toBeVisible', 'toHaveText', 'toContainText'], e => (e.el?.tagName === 'LI' || e.el?.tagName === 'SPAN') && /Revisar casos de regresión/.test(e.el.textContent)) || H.assert(r, ['toHaveText', 'toContainText'], e => Array.isArray(e.expected) && e.expected.some(x => /Revisar casos/.test(x))) },
        { t: 'Verifica el contador «3 pendientes»', f: (r, H) => H.assert(r, ['toHaveText', 'toContainText'], e => e.el?.dataset?.testid === 'pendientes' && /3 pendientes|^3$/.test(String(e.expected))) },
        { t: 'No usa waitForTimeout', f: (r, H) => H.noWait(r) },
        { t: 'No usa locator() con CSS ni XPath', f: (r, H) => H.noCss(r) }
      ],
      hint: 'El campo tiene etiqueta accesible «Nueva tarea» y el botón dice «Agregar». La lista ya tenía 2 tareas, así que contar <code>li</code> no sirve para saber si se agregó la tuya: busca tu tarea por su texto. El contador tiene <code>data-testid="pendientes"</code>.',
      sol: `import { test, expect } from '@playwright/test';

test('agregar tarea', async ({ page }) => {
  await page.goto('/tareas');
  await page.getByLabel('Nueva tarea').fill('Revisar casos de regresión');
  await page.getByRole('button', { name: 'Agregar' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'Revisar casos de regresión' })).toBeVisible();
  await expect(page.getByTestId('pendientes')).toHaveText('3 pendientes');
});`
    }
  ]
}
];
