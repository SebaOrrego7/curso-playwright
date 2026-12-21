/* ===== Preguntas adicionales (12 por sección) ===== */
{
const add = (id, before, after) => {
  const q = SECTIONS.find(s => s.id === id).quiz;
  const firstCode = q.findIndex(x => x.type === 'code');
  q.splice(firstCode < 0 ? q.length : firstCode, 0, ...before);
  q.push(...after);
};
const N = Engine.norm;

/* ---------------- Sección 1 ---------------- */
add(1, [
  {
    type: 'mc',
    q: 'Quieres ejecutar solo <code>login.spec.ts</code> y revisar paso a paso cómo se veía la página en cada acción. ¿Qué comando usas?',
    opts: [
      'npx playwright test login.spec.ts --ui',
      'npx playwright codegen login.spec.ts',
      'npx playwright show-report login.spec.ts',
      'npx playwright test --headed --all'
    ],
    a: 0,
    why: 'El nombre del archivo filtra qué tests se ejecutan y <code>--ui</code> abre el modo UI, donde ves cada paso con su captura y su DOM. Codegen graba tests nuevos y show-report abre el reporte de la última ejecución.'
  },
  {
    type: 'bug',
    q: 'Este archivo ni siquiera llega a ejecutarse: Playwright muestra un error de sintaxis. Marca la línea que lo provoca.',
    lines: [
      "import { test, expect } from '@playwright/test';",
      "",
      "test('ver inventario', ({ page }) => {",
      "  await page.goto('/inventario');",
      "  await expect(page.getByRole('heading', { name: 'Inventario' })).toBeVisible();",
      "});"
    ],
    a: [2],
    why: 'La función del test no es <code>async</code>, y <code>await</code> solo se puede usar dentro de una función async. El error aparece en la línea 4, pero el arreglo va en la línea 3: <code>async ({ page }) =&gt;</code>.'
  },
  {
    type: 'blanks',
    q: 'Completa cada comando según lo que quieres hacer.',
    code: `// grabar un flujo en el navegador y obtener el código
npx playwright [[codegen]] https://qa.tienda.cl

// ejecutar todos los tests viendo la ventana del navegador
npx playwright test [[--headed]]

// abrir el reporte HTML de la última ejecución
npx playwright [[show-report]]

// abrir el modo UI para depurar
npx playwright test [[--ui]]`,
    why: 'Son los cuatro comandos que más vas a usar: <code>codegen</code> para grabar, <code>--headed</code> para ver el navegador, <code>show-report</code> para el reporte y <code>--ui</code> para depurar.'
  },
  {
    type: 'multi',
    q: 'Marca solo las líneas que son <b>aserciones</b>, es decir, las que verifican el resultado esperado.',
    opts: [
      "await page.getByRole('button', { name: 'Ingresar' }).click();",
      "await expect(page).toHaveURL(/inventario/);",
      "await page.getByLabel('Usuario').fill('standard_user');",
      "await expect(page.getByRole('alert')).toHaveText('Usuario o contraseña incorrectos');",
      "await page.goto('/login');",
      "await expect(page.getByTestId('cart-count')).toHaveText('2');"
    ],
    a: [1, 3, 5],
    why: 'Las aserciones empiezan con <code>expect(...)</code>: son el resultado esperado de tu caso. <code>goto</code>, <code>fill</code> y <code>click</code> son acciones, los pasos del caso.'
  }
], []);

/* ---------------- Sección 2 ---------------- */
add(2, [
  {
    type: 'mc',
    q: 'La página muestra el texto «Enviar» en un título y también en un botón. ¿Por qué conviene <code>getByRole(\'button\', { name: \'Enviar\' })</code> en vez de <code>getByText(\'Enviar\')</code>?',
    opts: [
      'Porque getByText encuentra cualquier elemento con ese texto: aquí encontraría el título y el botón y fallaría por modo estricto.',
      'Porque getByText no funciona con botones.',
      'Porque getByText es más lento que getByRole.',
      'Da lo mismo: ambos encuentran solo elementos clicables.'
    ],
    a: 0,
    why: '<code>getByText</code> busca por texto sin importar qué tipo de elemento es. <code>getByRole</code> además exige que sea un botón, que es lo que tu caso de prueba realmente dice.'
  },
  {
    type: 'mc',
    q: 'Hay tres botones: «Guardar», «GUARDAR» y «Guardar borrador». ¿Cuáles encuentra este localizador?',
    code: `page.getByRole('button', { name: /^guardar$/i })`,
    opts: [
      '«Guardar» y «GUARDAR»: la expresión exige el texto completo pero ignora mayúsculas.',
      'Solo «Guardar».',
      'Los tres, porque name siempre busca contenido parcial.',
      'Ninguno: name no acepta expresiones regulares.'
    ],
    a: 0,
    why: 'Con una expresión regular tú controlas la coincidencia: <code>^</code> y <code>$</code> obligan a que sea el texto completo y la <code>i</code> ignora mayúsculas. «Guardar borrador» queda fuera.'
  },
  {
    type: 'blanks',
    q: 'Completa cada localizador.',
    code: `// solo el botón cuyo nombre es exactamente "Guardar"
page.getByRole('button', { name: 'Guardar', [[exact]]: [[true]] });

// el contador que tiene data-testid="cart-count"
page.[[getByTestId]]('cart-count');

// el campo que muestra "Buscar por nombre" como texto de ejemplo
page.[[getByPlaceholder]]('Buscar por nombre');

// el título principal "Inventario"
page.getByRole('[[heading]]', { name: 'Inventario' });

// el enlace "Carro"
page.getByRole('[[link]]', { name: 'Carro' });`,
    why: 'Cada tipo de elemento tiene su forma natural de encontrarlo: <code>exact: true</code> para nombres exactos, <code>getByTestId</code> para atributos data-testid, <code>getByPlaceholder</code> para el texto de ejemplo, y los roles <code>heading</code> y <code>link</code>.'
  },
  {
    type: 'mc',
    q: 'En una tabla de clientes hay filas para «Bart», «Bart Simpson» y «Bartolomé». ¿Qué fila encuentra esta línea?',
    code: `page.getByRole('row').filter({
  has: page.getByRole('cell', { name: 'Bart', exact: true })
})`,
    opts: [
      'Solo la fila que tiene una celda cuyo texto es exactamente «Bart».',
      'Las filas de «Bart» y «Bart Simpson».',
      'Las tres, porque todas contienen «bart».',
      'Ninguna: has no se puede combinar con exact.'
    ],
    a: 0,
    why: '<code>has</code> conserva las filas que contienen otro elemento. Como esa celda se busca con <code>exact: true</code>, solo cuenta la que dice exactamente «Bart». Con <code>hasText: \'Bart\'</code> habrías obtenido las tres filas.'
  }
], [
  {
    type: 'code',
    q: 'Completa una tarea específica de una lista.',
    task: `<p>En <code>/tareas</code> hay una lista de tareas, cada una con su casilla. Escribe un test que:</p>
<ol><li>Marque como completada <b>Actualizar matriz de casos</b></li><li>Verifique que su casilla quedó marcada</li><li>Verifique que la otra tarea sigue sin marcar</li><li>Verifique que el contador dice <b>1 pendiente</b></li></ol>
<p class="small">Regla: sin <code>nth()</code>, <code>first()</code> ni <code>last()</code>.</p>`,
    app: 'tareas',
    start: `import { test, expect } from '@playwright/test';

test('completar una tarea', async ({ page }) => {
  await page.goto('/tareas');

});`,
    reqs: [
      { t: 'Marca la casilla de «Actualizar matriz de casos» (y solo esa)', f: r => r.tests.some(t => /<li class="done"><input[^>]*Actualizar matriz/.test(t.html) && !/<li class="done"><input[^>]*Preparar datos/.test(t.html)) },
      { t: 'Verifica con toBeChecked() que quedó marcada', f: (r, H) => H.assert(r, 'toBeChecked', e => /Actualizar matriz/.test(e.el?.closest('li')?.textContent || '')) },
      { t: 'Verifica que «Preparar datos de prueba» no está marcada', f: (r, H) => H.has(r, e => e.type === 'assert' && ((e.matcher === 'toBeChecked' && e.neg) || (e.matcher === 'toBeChecked' && e.expected?.checked === false)) && /Preparar datos/.test(e.el?.closest('li')?.textContent || '')) },
      { t: 'Verifica el contador «1 pendiente»', f: (r, H) => H.assert(r, ['toHaveText', 'toContainText'], e => e.el?.dataset?.testid === 'pendientes' && /1 pendiente/.test(String(e.expected))) },
      { t: 'No usa nth(), first() ni last()', f: (r, H) => !H.usedAny(r, ['nth', 'first', 'last']) }
    ],
    hint: 'Cada casilla tiene un nombre accesible como «Completar Actualizar matriz de casos», así que <code>getByRole(\'checkbox\', { name: ... })</code> funciona. Otra forma: filtra el <code>listitem</code> por texto y busca la casilla dentro. Para negar: <code>await expect(casilla).not.toBeChecked()</code>.',
    sol: `import { test, expect } from '@playwright/test';

test('completar una tarea', async ({ page }) => {
  await page.goto('/tareas');
  const matriz = page.getByRole('listitem').filter({ hasText: 'Actualizar matriz de casos' });
  const datos = page.getByRole('listitem').filter({ hasText: 'Preparar datos de prueba' });
  await matriz.getByRole('checkbox').check();
  await expect(matriz.getByRole('checkbox')).toBeChecked();
  await expect(datos.getByRole('checkbox')).not.toBeChecked();
  await expect(page.getByTestId('pendientes')).toHaveText('1 pendiente');
});`
  }
]);

/* ---------------- Sección 3 ---------------- */
add(3, [
  {
    type: 'mc',
    q: 'La casilla «Recibir novedades» ya viene marcada. ¿Qué pasa con cada línea?',
    code: `// opción A
await page.getByLabel('Recibir novedades').check();
// opción B
await page.getByLabel('Recibir novedades').click();`,
    opts: [
      'A la deja marcada; B la desmarca.',
      'Ambas la desmarcan.',
      'Ambas la dejan marcada.',
      'A falla porque la casilla ya estaba marcada; B la deja marcada.'
    ],
    a: 0,
    why: '<code>check()</code> garantiza el estado final: si ya estaba marcada no hace nada. <code>click()</code> solo hace clic, así que alterna el estado. Por eso para casillas se prefiere check() o uncheck().'
  },
  {
    type: 'mc',
    q: 'El elemento muestra «N° de orden: 48213». ¿Cuál de estas aserciones pasa?',
    opts: [
      "await expect(orden).toContainText('48213')",
      "await expect(orden).toHaveText('48213')",
      "await expect(orden).toHaveValue('48213')",
      "await expect(orden).toHaveText('n° de orden: 48213')"
    ],
    a: 0,
    why: '<code>toHaveText</code> con un string compara el texto completo y distingue mayúsculas. <code>toContainText</code> acepta una parte. <code>toHaveValue</code> es para campos de formulario, no para textos.'
  },
  {
    type: 'mc',
    q: 'Este test tiene tres <code>expect.soft</code> y el primero falla. ¿Qué ocurre?',
    code: `await expect.soft(page.getByTestId('nombre')).toHaveText('Tony');
await expect.soft(page.getByTestId('correo')).toHaveText('tony@stark.com');
await expect.soft(page.getByTestId('pais')).toHaveText('Estados Unidos');`,
    opts: [
      'El test sigue, ejecuta las tres verificaciones y al final se marca como fallido.',
      'El test se detiene en la primera línea, como un expect normal.',
      'El test pasa, porque los fallos soft son solo advertencias.',
      'El test se reintenta automáticamente.'
    ],
    a: 0,
    why: 'Una aserción soft registra el fallo y deja que el test continúe, así ves todos los problemas de una pantalla en una sola ejecución. Pero el test igual termina como fallido.'
  },
  {
    type: 'mc',
    q: 'Un reporte tarda unos 8 segundos en generarse. ¿Cuál es la mejor forma de esperarlo solo en esa verificación?',
    opts: [
      "await expect(page.getByText('Reporte listo')).toBeVisible({ timeout: 10000 });",
      "await page.waitForTimeout(8000);",
      "expect(await page.getByText('Reporte listo').isVisible({ timeout: 10000 })).toBe(true);",
      "Subir el timeout de expect a 60 segundos en la configuración para toda la suite."
    ],
    a: 0,
    why: 'Las aserciones aceptan <code>{ timeout }</code> para un caso puntual. Esperan como máximo 10 s pero continúan apenas aparece el texto. Subir el timeout de toda la suite haría que cada falla real tarde un minuto en reportarse.'
  }
], [
  {
    type: 'code',
    q: 'Prueba un caso negativo de formulario.',
    task: `<p>En <code>/registro</code>, prueba que el formulario rechaza correos distintos:</p>
<ol><li>Completa todo correctamente (nombre <b>Kylian Mbappé</b>, país <b>Francia</b>, términos aceptados), pero usa <b>kylian@mbappe.fr</b> en el correo y <b>kylian@mbappe.com</b> en la confirmación</li>
<li>Presiona <b>Crear cuenta</b></li>
<li>Verifica que aparece el error <b>Los correos no coinciden</b></li>
<li>Verifica que <b>no</b> aparece el mensaje de cuenta creada</li></ol>`,
    app: 'registro',
    start: `import { test, expect } from '@playwright/test';

test('registro con correos distintos', async ({ page }) => {
  await page.goto('/registro');

});`,
    reqs: [
      { t: 'Escribe correos distintos en correo y confirmación', f: (r, H) => H.act(r, 'fill', e => e.id === 'correo', 'kylian@mbappe.fr') && H.act(r, 'fill', e => e.id === 'correo2', 'kylian@mbappe.com') },
      { t: 'Selecciona Francia y acepta los términos', f: (r, H) => H.act(r, 'selectOption', e => e.id === 'pais' && e.value === 'fr') && H.act(r, 'check', e => e.id === 'tyc') },
      { t: 'Verifica el texto exacto del error', f: (r, H) => H.assert(r, ['toHaveText', 'toContainText'], e => e.el?.getAttribute('role') === 'alert' && N(e.el.textContent) === 'Los correos no coinciden') },
      { t: 'Verifica que el mensaje de cuenta creada no se ve', f: (r, H) => H.has(r, e => e.type === 'assert' && ((e.matcher === 'toBeHidden' && !e.neg) || (e.matcher === 'toBeVisible' && e.neg)) && /status|Cuenta creada/i.test(e.loc?.desc || '')) }
    ],
    hint: 'El error tiene <code>role="alert"</code> y el mensaje de éxito <code>role="status"</code>. Para verificar que algo no se ve: <code>await expect(page.getByRole(\'status\')).toBeHidden()</code>. Ojo: si verificas que algo NO aparece justo después del clic, verifica primero el error, para estar seguro de que la app ya respondió.',
    sol: `import { test, expect } from '@playwright/test';

test('registro con correos distintos', async ({ page }) => {
  await page.goto('/registro');
  await page.getByLabel('Nombre completo').fill('Kylian Mbappé');
  await page.getByLabel('Correo electrónico', { exact: true }).fill('kylian@mbappe.fr');
  await page.getByLabel('Confirmar correo electrónico').fill('kylian@mbappe.com');
  await page.getByLabel('País').selectOption('Francia');
  await page.getByLabel('Acepto los términos y condiciones').check();
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByRole('alert')).toHaveText('Los correos no coinciden');
  await expect(page.getByRole('status')).toBeHidden();
});`
  }
]);

/* ---------------- Sección 4 ---------------- */
add(4, [
  {
    type: 'mc',
    q: 'Un <code>test.describe</code> tiene un <code>beforeEach</code> que inicia sesión y 3 tests. Si ejecutas el archivo completo, ¿cuántas veces se inicia sesión?',
    opts: ['3 veces, una antes de cada test.', '1 vez, antes del primer test.', '4 veces: una por el describe y una por cada test.', 'Depende del orden en que estén escritos los tests.'],
    a: 0,
    why: '<code>beforeEach</code> corre antes de cada test, y cada test tiene su propia página limpia. Por eso la precondición se repite.'
  },
  {
    type: 'mc',
    q: 'Un compañero puso <code>await expect(this.page).toHaveURL(/inventario/)</code> dentro del método <code>iniciarSesion()</code> del Page Object. ¿Cuál es el problema?',
    opts: [
      'Ya no puedes reutilizar el método para probar un login fallido, porque siempre exigirá llegar al inventario.',
      'Los Page Objects no pueden usar expect: da error de sintaxis.',
      'Hace que el método sea sincrónico.',
      'Ninguno: es la práctica recomendada.'
    ],
    a: 0,
    why: 'El Page Object describe qué se puede hacer en la pantalla y el test decide qué resultado espera. Así el mismo <code>iniciarSesion()</code> sirve para el caso válido y para el caso con contraseña incorrecta.'
  },
  {
    type: 'blanks',
    q: 'Completa la configuración.',
    code: `export default defineConfig({
  // reintentar 2 veces solo en CI
  [[retries]]: process.env.CI ? 2 : 0,
  use: {
    // permite escribir page.goto('/login')
    [[baseURL]]: 'https://qa.mi-app.cl',
    // grabar la traza cuando un test se reintenta
    [[trace]]: 'on-first-retry',
    // captura de pantalla solo cuando falla
    [[screenshot]]: 'only-on-failure',
  },
});`,
    why: 'Son las cuatro opciones que casi toda suite configura el primer día: <code>retries</code>, <code>baseURL</code>, <code>trace</code> y <code>screenshot</code>.'
  },
  {
    type: 'mc',
    q: '¿Dónde debería ir la contraseña del usuario de QA que usan tus tests?',
    opts: [
      'En una variable de entorno, por ejemplo process.env.QA_PASSWORD, configurada en tu equipo y en el CI.',
      'Escrita en el Page Object, así está en un solo lugar.',
      'En un comentario al inicio del archivo de test.',
      'En el nombre del test, para que aparezca en el reporte.'
    ],
    a: 0,
    why: 'Lo que está en el código termina en el repositorio, en los reportes y a veces en un prompt de IA. Las credenciales se leen del entorno.'
  }
], [
  {
    type: 'code',
    q: 'Escribe varios tests que comparten la preparación.',
    task: `<p>En <code>/productos</code>, crea un <code>test.describe</code> con un <code>beforeEach</code> que abra la página, y dos tests:</p>
<ol><li><b>Buscar «mouse»</b>: queda 1 fila de datos y el texto de resultados dice <b>1 producto</b></li>
<li><b>Buscar «xyz»</b>: no queda ninguna fila de datos y el texto dice <b>0 productos</b></li></ol>
<p class="small">El texto de resultados tiene <code>data-testid="resultados"</code>.</p>`,
    app: 'buscador',
    start: `import { test, expect } from '@playwright/test';

test.describe('Buscador de productos', () => {

});`,
    reqs: [
      { t: 'Usa test.beforeEach para abrir /productos', f: (r, H) => H.code(r, /beforeEach\s*\(\s*async[\s\S]*goto\s*\(\s*['"`]\/productos/) },
      { t: 'Ejecuta al menos 2 tests y todos pasan', f: r => r.tests.length >= 2 },
      { t: 'Un test busca «mouse» y verifica «1 producto»', f: (r, H) => r.tests.some(t => t.entries.some(e => e.name === 'fill' && /^mouse$/i.test(e.args?.[0])) && t.entries.some(e => e.type === 'assert' && e.status === 'ok' && e.el?.dataset?.testid === 'resultados' && /^1 producto$/.test(String(e.expected)))) },
      { t: 'Un test busca «xyz» y verifica «0 productos»', f: (r, H) => r.tests.some(t => t.entries.some(e => e.name === 'fill' && /^xyz$/i.test(e.args?.[0])) && t.entries.some(e => e.type === 'assert' && e.status === 'ok' && e.el?.dataset?.testid === 'resultados' && /^0 productos$/.test(String(e.expected)))) },
      { t: 'Verifica con toHaveCount la cantidad de filas de datos (1 y 0)', f: (r, H) => H.assert(r, 'toHaveCount', e => e.expected === 1) && H.assert(r, 'toHaveCount', e => e.expected === 0) }
    ],
    hint: 'Después de presionar Enter la tabla tarda en filtrar. Si verificas primero el texto de resultados con <code>toHaveText</code>, esa aserción espera por ti. Las filas de datos: <code>page.getByRole(\'rowgroup\').nth(1).getByRole(\'row\')</code>.',
    sol: `import { test, expect } from '@playwright/test';

test.describe('Buscador de productos', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/productos');
  });

  test('buscar mouse', async ({ page }) => {
    const buscador = page.getByRole('searchbox', { name: 'Buscar productos' });
    await buscador.fill('mouse');
    await buscador.press('Enter');
    await expect(page.getByTestId('resultados')).toHaveText('1 producto');
    await expect(page.getByRole('rowgroup').nth(1).getByRole('row')).toHaveCount(1);
  });

  test('buscar sin resultados', async ({ page }) => {
    const buscador = page.getByRole('searchbox', { name: 'Buscar productos' });
    await buscador.fill('xyz');
    await buscador.press('Enter');
    await expect(page.getByTestId('resultados')).toHaveText('0 productos');
    await expect(page.getByRole('rowgroup').nth(1).getByRole('row')).toHaveCount(0);
  });
});`
  }
]);

/* ---------------- Sección 5 ---------------- */
add(5, [
  {
    type: 'mc',
    q: '¿Qué ventaja tiene el agente <b>generator</b> frente a pedirle un test a un chat de IA sin acceso a la app?',
    opts: [
      'Ejecuta los pasos contra la app real mientras escribe, así comprueba que los localizadores y las aserciones existen.',
      'Escribe tests que nunca fallan.',
      'No necesita un plan: adivina qué probar.',
      'Genera tests en cualquier herramienta, no solo en Playwright.'
    ],
    a: 0,
    why: 'Un chat sin acceso a la app inventa localizadores que suenan bien. El generator verifica en vivo cada selector y cada aserción mientras escribe el test.'
  },
  {
    type: 'mc',
    q: 'El <b>healer</b> no pudo arreglar un test y lo marcó como omitido (skip), porque cree que la funcionalidad está rota. ¿Qué haces?',
    opts: [
      'Reviso manualmente la funcionalidad. Si está rota, reporto el bug y dejo el test como evidencia hasta que se corrija.',
      'Acepto el cambio: si el healer lo omitió, el test ya no es necesario.',
      'Borro el test para que la suite quede en verde.',
      'Le pido al healer que lo intente hasta que pase.'
    ],
    a: 0,
    why: 'Un test que falla porque la app tiene un bug está haciendo su trabajo. Tu criterio de QA decide si es un bug o un test desactualizado.'
  },
  {
    type: 'multi',
    q: 'Marca lo que más mejora el test que te genera una IA cuando lo incluyes en el prompt.',
    opts: [
      'Los pasos y el resultado esperado del caso de prueba.',
      'El HTML o el snapshot de accesibilidad de la pantalla.',
      'Las reglas del equipo: getByRole, sin waitForTimeout, aserciones web-first.',
      'Pedirle que «lo haga bien y sin errores».',
      'Que ya tienes baseURL configurada y debe usar rutas relativas.',
      'Escribir el prompt en mayúsculas para que lo tome en serio.'
    ],
    a: [0, 1, 2, 4],
    why: 'La IA necesita contexto concreto: qué probar, cómo es la pantalla y qué reglas seguir. Pedir que «lo haga bien» o escribir en mayúsculas no le da ninguna información.'
  },
  {
    type: 'bug',
    q: 'Una IA generó este Page Object y su test. Marca todas las líneas con problemas.',
    lines: [
      "class LoginPage {",
      "  constructor(page) {",
      "    this.page = page;",
      "    this.ingresar = page.getByText('Ingresar');",
      "  }",
      "  async iniciarSesion(usuario) {",
      "    await this.page.getByLabel('Usuario').fill(usuario);",
      "    await this.page.getByLabel('Contraseña').fill('Qa2024!segura');",
      "    await this.ingresar.click();",
      "  }",
      "}",
      "test('login', async ({ page }) => {",
      "  const login = new LoginPage(page);",
      "  await page.goto('/login');",
      "  login.iniciarSesion('standard_user');",
      "  await expect(page).toHaveURL(/inventario/);",
      "});"
    ],
    a: [3, 7, 14],
    why: 'Línea 4: <code>getByText</code> puede coincidir con otros textos «Ingresar»; para un botón usa <code>getByRole(\'button\', ...)</code>. Línea 8: una contraseña escrita en el código (y el método no permite probar otra). Línea 15: falta <code>await</code>, así que el test no espera a que termine el login.'
  },
  {
    type: 'mc',
    q: 'Un test falla con «Timeout 5000ms exceeded» y la IA te sugiere subir el timeout global a 60 segundos. ¿Qué es lo más razonable?',
    opts: [
      'No aceptarlo todavía: abrir la traza y ver si el localizador es incorrecto o si la app realmente tarda, y decidir con esa información.',
      'Aceptarlo: si la IA lo sugiere, la app debe ser lenta.',
      'Subirlo a 120 segundos para tener margen.',
      'Agregar waitForTimeout(60000) solo en ese test.'
    ],
    a: 0,
    why: 'La mayoría de los timeouts son localizadores que no encuentran nada. Subir el tiempo no lo arregla: solo hace que el test tarde un minuto en fallar.'
  }
], [
  {
    type: 'code',
    q: 'Revisa y corrige otro test generado por IA.',
    task: `<p>Este test de <code>/checkout</code> «pasa a veces». Corrígelo para que sea confiable:</p>
<ol><li>Hace clic en <b>Pagar $45.990</b></li><li>Verifica que aparece <b>Pago aprobado</b></li><li>Verifica que el número de orden contiene <b>48213</b></li></ol>
<p class="small">Reglas: sin <code>waitForTimeout</code>, sin <code>isVisible()</code> y sin <code>locator()</code> con CSS.</p>`,
    app: 'pago',
    start: `import { test, expect } from '@playwright/test';

// Generado por IA
test('pago', async ({ page }) => {
  await page.goto('/checkout');
  await page.locator('button.btn-pay').click();
  await page.waitForTimeout(1000);
  const ok = await page.locator('.success-box h2').isVisible();
  expect(ok).toBe(true);
  expect(await page.locator('[data-testid=orden]').textContent()).toContain('48213');
});`,
    reqs: [
      { t: 'Hace clic en el botón Pagar', f: (r, H) => H.act(r, 'click', e => /Pagar/.test(e.textContent)) },
      { t: 'Verifica «Pago aprobado» con una aserción web-first', f: (r, H) => H.assert(r, ['toBeVisible', 'toHaveText', 'toContainText'], e => e.el && /Pago aprobado/.test(e.el.textContent) && !/N° de orden/.test(e.el.textContent)) },
      { t: 'Verifica el número de orden con una aserción web-first', f: (r, H) => H.assert(r, ['toContainText', 'toHaveText'], e => e.el && /48213/.test(e.el.textContent) && /48213/.test(String(e.expected))) },
      { t: 'No usa waitForTimeout ni isVisible()', f: (r, H) => H.noWait(r) && !H.code(r, /isVisible\s*\(/) },
      { t: 'No usa locator() con CSS ni XPath', f: (r, H) => H.noCss(r) }
    ],
    hint: 'Hay tres problemas mezclados: selectores CSS que no existen en la página, una pausa fija y lecturas instantáneas (<code>isVisible()</code>, <code>textContent()</code>) que no reintentan. Reemplázalas por <code>await expect(...).toBeVisible()</code> y <code>toContainText()</code>.',
    sol: `import { test, expect } from '@playwright/test';

test('pago', async ({ page }) => {
  await page.goto('/checkout');
  await page.getByRole('button', { name: /Pagar/ }).click();
  await expect(page.getByRole('heading', { name: 'Pago aprobado' })).toBeVisible();
  await expect(page.getByTestId('orden')).toContainText('48213');
});`
  }
]);
}
