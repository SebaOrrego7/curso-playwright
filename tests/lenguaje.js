// Corre todas las soluciones e inicios en TypeScript y en JavaScript, y los laboratorios de la clase.
// También: las soluciones con más tipos (Promise<void>, opcionales, uniones) y los mensajes de error de sintaxis con su línea.
// Uso: python3 build.py && node tests/lenguaje.js (termina con código 1 si algo falla)
const { chromium } = require('playwright');
const base = `import { test, expect } from '@playwright/test';

test('login', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Usuario').fill('standard_user');
  await page.getByLabel('Contraseña').fill('secret123');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/inventario/);
});`.split('\n');
// [nombre, { línea: texto nuevo }, línea que debe decir (0: ninguna), mensaje]
const SINTAXIS = [
  ['comilla sin cerrar', { 4: "  await page.goto('/login);" }, 4, /comilla ' sin su pareja/],
  ['comilla doble sin cerrar', { 5: '  await page.getByLabel("Usuario).fill("x");' }, 5, /comilla " sin su pareja/],
  ['falta )', { 7: "  await page.getByRole('button', { name: 'Ingresar' }.click();" }, 7, /falta cerrar un paréntesis/],
  ['falta ) sin punto y coma', { 5: "  await page.getByLabel('Usuario').fill('standard_user'" }, 5, /falta cerrar un paréntesis/],
  ['sobra )', { 7: "  await page.getByRole('button', { name: 'Ingresar' }).click());" }, 7, /sobra «\)»/],
  ['falta } en objeto', { 7: "  await page.getByRole('button', { name: 'Ingresar' ).click();" }, 7, /falta cerrar una llave/],
  ['falta } final', { 9: ')' }, 9, /falta cerrar una llave/],
  ['sobra }', { 9: '}});' }, 9, /sobra «}»/],
  ['falta }) final', { 9: '' }, 0, /termina antes de cerrar.*«}\)»/],
  ['falta } de un for: no se sabe dónde', { 4: "  for (const r of ['/login']) {\n    await page.goto(r);" }, 0, /falta cerrar una llave/],
  ['falta coma', { 3: "test('login' async ({ page }) => {" }, 3, /falta una coma entre «'login'» y «async»/],
  ['falta coma en el import', { 1: "import { test expect } from '@playwright/test';" }, 1, /falta una coma/],
  ['dos puntos en vez de coma', { 7: "  await page.getByRole('button': { name: 'Ingresar' }).click();" }, 7, /va una coma, no dos puntos/],
  ['import sin cerrar', { 1: "import { test, expect from '@playwright/test';" }, 1, /falta cerrar una llave/],
  ['falta punto', { 4: "  await page goto('/login');" }, 4, /falta un punto/],
  ['falta =>', { 3: "test('login', async ({ page }) {" }, 3, /flecha «=>»/],
  ['await sin async', { 3: "test('login', ({ page }) => {" }, 3, /no es async/],
  ['const repetida', { 5: '  const a = 1;', 6: '  const a = 2;' }, 6, /«a» ya está declarada en la línea 5/],
  ['const sin valor', { 5: '  const a;' }, 5, /necesita un valor/],
  ['comillas tipográficas', { 5: '  await page.getByLabel(“Usuario”).fill(‘x’);' }, 5, /tipográficas/],
  ['expresión regular sin cerrar', { 8: '  await expect(page).toHaveURL(/inventario);' }, 8, /expresión regular/],
  ['dos errores: se avisa del primero', { 5: "  await page.getByLabel('Usuario).fill('x');", 7: "  await page.getByRole('button'.click();" }, 5, /comilla/],
].map(([n, cambios, ln, re]) => [n, base.map((x, i) => cambios[i + 1] ?? x).join('\n'), ln, re.source]);
let errores = 0;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  p.on('pageerror', e => { errores++; console.log('PAGEERROR', e.message); });
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html'));
  const out = await p.evaluate(async SINTAXIS => {
    const root = document.createElement('div'); document.body.appendChild(root);
    const res = []; let bad = 0;
    for (const lang of ['ts', 'js']) {
      Lang.set(lang);
      for (const s0 of SECTIONS) { const s = Lang.view(s0); for (const [i, q] of s.quiz.entries()) if (q.type === 'code') {
        for (const lab of ['sol', 'start']) {
          const r = q.files ? await Engine.executeBdd(q.files.map(f => ({ name: f.name, code: lab === 'sol' ? f.sol : f.start })), APPS[q.app], root, null, { delay: 0, label: Lang.label })
                            : await Engine.execute(q[lab], APPS[q.app], root, null, { delay: 0 });
          const passed = Engine.H.allOk(r);
          const reqs = q.reqs.map(x => { try { return passed && !!x.f(r, Engine.H, q); } catch (e) { return 'ERR ' + e.message; } });
          const ok = lab === 'sol' ? passed && reqs.every(x => x === true) : !(passed && reqs.every(x => x === true));
          if (!ok) bad++;
          if (!ok || lab === 'sol') res.push(`${lang} S${s.id}Q${i + 1} ${lab.padEnd(5)} ${ok ? 'OK ' : 'MAL'} ${passed ? 'PASS' : 'FAIL'} | ${reqs.map(x => x === true ? '✓' : x === false ? '✗' : x).join(' ')} | ${(r.error || r.tests.filter(t => !t.ok).map(t => t.error).join(' | ')).slice(0, 160).replace(/\n/g, ' ')}`);
        }
      } }
      for (const [id, c0] of Object.entries(CLASE)) { const c = Lang.view(c0); for (const e of c.ejercicios) if (e.app) {
        const r = await Engine.execute(e.sol, APPS[e.app], root, null, { delay: 0 });
        const ok = Engine.H.allOk(r); if (!ok) bad++;
        res.push(`${lang} clase${id} ${e.t.slice(0, 30)} ${ok ? 'OK' : 'MAL ' + (r.error || '').slice(0, 120)}`);
      } }
    }
    Lang.set('ts');
    const TIPOS = {
      'Promise<void>': t => t.replace(/(async (?:\w+ ?)?\([^()]*\))( =>)? \{/g, '$1: Promise<void>$2 {'),
      'opcional': t => t.replace(/(\w): (string|number)(?=[,)])/g, '$1?: $2'),
      'unión': t => t.replace(/: string(?=[,)])/g, ': (string | RegExp)')
    };
    for (const [n, f] of Object.entries(TIPOS)) for (const s0 of SECTIONS) { const s = Lang.view(s0); for (const [i, q] of s.quiz.entries()) if (q.type === 'code') {
      const r = q.files ? await Engine.executeBdd(q.files.map(x => ({ name: x.name, code: x.sol === x.start || x.name.endsWith('.feature') ? x.sol : f(x.sol) })), APPS[q.app], root, null, { delay: 0, label: Lang.label }) : await Engine.execute(f(q.sol), APPS[q.app], root, null, { delay: 0 });
      const faltan = Engine.H.allOk(r) ? q.reqs.filter(x => !x.f(r, Engine.H, q)).map(x => x.t) : [r.error || r.tests.map(t => t.error).join(' | ')];
      if (faltan.length) { bad++; res.push(`MAL tipos ${n} S${s.id}Q${i + 1}: ${faltan.join(' / ')}`); }
    } }
    for (const lang of ['ts', 'js']) for (const bdd of [false, true]) { Lang.set(lang); for (const [n, code, ln, re] of SINTAXIS) {
      const r = bdd ? await Engine.executeBdd([{ name: 'a.feature', code: 'Feature: a' }, { name: 'x.js', code }], APPS.tienda, root, null, { delay: 0, label: Lang.label }) : await Engine.execute(code, APPS.tienda, root, null, { delay: 0 });
      const m = r.error || 'sin error', dice = +(m.split(':')[0].match(/línea (\d+)/) || [])[1] || 0;
      if (dice !== ln || !new RegExp(re).test(m) || !/^Error de sintaxis/.test(m)) { bad++; res.push(`MAL ${lang}${bdd ? ' cucumber' : ''} ${n}: se esperaba la línea ${ln} y dice «${m}»`); }
    } }
    res.push('FALLAS: ' + bad);
    return res;
  }, SINTAXIS);
  console.log(out.join('\n'));
  await b.close();
  process.exit(errores || out.at(-1) !== 'FALLAS: 0' ? 1 : 0);
})();
