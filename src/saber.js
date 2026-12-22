/* ===== Recuadros al final de cada lección =====
   err: «Error común» (siempre visible, una o dos líneas).
   more: «Saber más» (plegado; para quien quiera profundizar).
   Se escriben en JavaScript; lang.js los muestra en TypeScript cuando corresponde.
   Se asocian por sección y título de la lección: no cambian preguntas ni el avance guardado. */
{
const SABER = {
  1: {
    'Lo que ya sabes sirve': {
      err: 'Querer automatizar todo de una vez. Empieza por los casos que repites en cada regresión: login, compra, búsqueda. Son los que más tiempo te devuelven.',
      more: `<p>Una regla práctica para elegir qué automatizar:</p>
<ul><li><b>Sí:</b> flujos críticos que se prueban en cada versión y tienen un resultado claro.</li>
<li><b>Después:</b> casos que cambian cada semana o dependen de datos difíciles de preparar.</li>
<li><b>No:</b> pruebas exploratorias o de aspecto visual subjetivo («se ve bien»). Ahí tu ojo sigue siendo mejor.</li></ul>`
    },
    'Instalar y ejecutar': {
      err: 'Ejecutar <code>npx playwright test</code> fuera de la carpeta del proyecto. Sale «No tests found»: entra primero a la carpeta con <code>cd</code>.',
      more: `<p>Dos comandos más que te ahorran tiempo:</p>
<table class="cmds">
<tr><td><code>npx playwright test -g "login"</code></td><td>Ejecuta solo los tests cuyo nombre contiene «login».</td></tr>
<tr><td><code>npx playwright test --project=chromium</code></td><td>Usa un solo navegador en vez de todos los de la configuración.</td></tr>
</table>
<p>Si usas VS Code, instala la extensión <b>Playwright Test for VSCode</b>: ejecutas cada test con un clic, ves el navegador y tiene «Pick locator» para obtener el localizador de un elemento.</p>`
    },
    'Anatomía de un test': {
      err: 'Dos tests con el mismo nombre en un archivo. Playwright se detiene con «duplicate test title»: cada <code>test(\'…\')</code> necesita un nombre único.',
      more: `<p>Mientras escribes un test te sirven estas variantes:</p>
<pre><code>test.only('solo este', async ({ page }) => { /* … */ });   // ejecuta solo este test del archivo
test.skip('pendiente', async ({ page }) => { /* … */ });   // lo salta y lo marca como omitido</code></pre>
<p>No dejes un <code>test.only</code> al subir tu código: los demás tests del archivo dejarían de correr sin que nadie lo note.</p>`
    },
    'async y await': {
      err: 'Olvidar un <code>await</code> antes de una acción o un <code>expect</code>. El test puede pasar sin haber verificado nada, o fallar en otra línea con un error confuso.',
      more: `<p>Cómo reconocer que falta un <code>await</code>:</p>
<ul><li>El test termina «demasiado rápido» y pasa aunque la página esté rota.</li>
<li>Aparece un error como «Target page, context or browser has been closed».</li>
<li>VS Code subraya la promesa con el aviso «Promise returned … is not awaited» (con la regla de ESLint <code>no-floating-promises</code>).</li></ul>
<p>Regla simple: todo lo que empieza con <code>page.</code> o <code>expect(</code> lleva <code>await</code> delante.</p>`
    },
    'Codegen: grabar para aprender': {
      err: 'Copiar el código grabado tal cual y darlo por terminado. Codegen no agrega aserciones: tú decides qué verificar al final.',
      more: `<p>Opciones útiles de codegen:</p>
<table class="cmds">
<tr><td><code>npx playwright codegen --viewport-size=390,844 https://tu-app.cl</code></td><td>Graba con el tamaño de un celular.</td></tr>
<tr><td><code>npx playwright codegen --save-storage=sesion.json https://tu-app.cl</code></td><td>Guarda la sesión iniciada para usarla después en tus tests.</td></tr>
</table>
<p>En la barra de codegen, el botón de «aserción» te deja hacer clic en un elemento y genera un <code>expect</code> de visible, texto o valor.</p>`
    }
  }
};
for (const s of SECTIONS) {
  const m = SABER[s.id]; if (!m) continue;
  for (const l of s.lessons) { const x = m[l.t]; if (x) Object.assign(l, x); }
}
}
