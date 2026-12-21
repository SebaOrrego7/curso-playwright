const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  p.on('pageerror', e => console.log('PAGEERROR', e.message));
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html'));
  const out = await p.evaluate(async () => {
    const root = document.createElement('div'); document.body.appendChild(root);
    const res = [];
    for (const s of SECTIONS) for (const [i, q] of s.quiz.entries()) if (q.type === 'code') {
      for (const [lab, code] of [['sol', q.sol], ['start', q.start]]) {
        const r = q.files ? await Engine.executeBdd(q.files.map(f => ({ name: f.name, code: lab === 'sol' ? f.sol : f.start })), APPS[q.app], root, null, { delay: 0 })
                          : await Engine.execute(code, APPS[q.app], root, null, { delay: 0 });
        const passed = Engine.H.allOk(r);
        const reqs = q.reqs.map(x => { try { return passed && !!x.f(r, Engine.H, q); } catch (e) { return 'ERR ' + e.message; } });
        res.push(`S${s.id}Q${i + 1} ${lab.padEnd(5)} ${passed ? 'PASS' : 'FAIL'} | ${reqs.map(x => x === true ? '✓' : x === false ? '✗' : x).join(' ')} | ${(r.error || r.tests.filter(t => !t.ok).map(t => t.error).join(' | ')).slice(0, 160).replace(/\n/g, ' ')}`);
      }
    }
    return res.concat(SECTIONS.map(s => `S${s.id}: ${s.quiz.length} preguntas, ${s.quiz.filter(q => q.type === 'code').length} código`));
  });
  console.log(out.join('\n'));
  await b.close();
})();
