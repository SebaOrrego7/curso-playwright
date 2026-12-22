// Corre todas las soluciones e inicios en TypeScript y en JavaScript, y los laboratorios de la clase.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage();
  p.on('pageerror', e => console.log('PAGEERROR', e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html'));
  const out = await p.evaluate(async () => {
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
    res.push('FALLAS: ' + bad);
    return res;
  });
  console.log(out.join('\n'));
  await b.close();
})();
