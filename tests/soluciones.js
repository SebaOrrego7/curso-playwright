/* Las soluciones de referencia deben pasar y cumplir todos los requisitos; el código inicial no.
   Uso: python3 build.py && node tests/soluciones.js (termina con código 1 si algo falla) */
const { chromium } = require('playwright');
const path = require('path');
const EJERCICIOS = 28;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  let fallas = 0;
  p.on('pageerror', e => { fallas++; console.log('PAGEERROR', e.message); });
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html'));
  const { res, resumen } = await p.evaluate(async () => {
    const root = document.createElement('div'); document.body.appendChild(root);
    const res = [];
    for (const s of SECTIONS) for (const [i, q] of s.quiz.entries()) if (q.type === 'code') {
      for (const [lab, code] of [['sol', q.sol], ['start', q.start]]) {
        const r = q.files ? await Engine.executeBdd(q.files.map(f => ({ name: f.name, code: lab === 'sol' ? f.sol : f.start })), APPS[q.app], root, null, { delay: 0 })
                          : await Engine.execute(code, APPS[q.app], root, null, { delay: 0 });
        const passed = Engine.H.allOk(r);
        const reqs = q.reqs.map(x => { try { return passed && !!x.f(r, Engine.H, q); } catch (e) { return 'ERR ' + e.message; } });
        const todo = passed && reqs.every(x => x === true);
        res.push({ lab, bien: lab === 'sol' ? todo : !todo && !reqs.some(x => typeof x === 'string'),
          txt: `S${s.id}Q${i + 1} ${lab.padEnd(5)} ${passed ? 'PASS' : 'FAIL'} | ${reqs.map(x => x === true ? '✓' : x === false ? '✗' : x).join(' ')} | ${(r.error || r.tests.filter(t => !t.ok).map(t => t.error).join(' | ')).slice(0, 160).replace(/\n/g, ' ')}` });
      }
    }
    // laboratorio guiado de la clase: cada paso debe ejecutarse y pasar
    for (const [sid, c] of Object.entries(CLASE)) for (const [i, st] of (c.guiado?.pasos || []).entries()) {
      const r = st.files ? await Engine.executeBdd(st.files.map(f => ({ name: f.name, code: f.start })), APPS[c.guiado.app], root, null, { delay: 0 })
                         : await Engine.execute(st.start, APPS[c.guiado.app], root, null, { delay: 0 });
      const ok = Engine.H.allOk(r) && r.tests.length > 0;
      res.push({ lab: 'guiado', bien: ok, txt: `Clase ${sid} paso ${i + 1} ${ok ? 'PASS' : 'FAIL'} | ${(r.error || r.tests.filter(t => !t.ok).map(t => t.error).join(' ') || '').toString().slice(0, 160)}` });
    }
    // laboratorios de Avanzado, en TypeScript y JavaScript
    for (const l of ['ts', 'js']) { Lang.set(l); for (const t of AVANZADO) if (t.lab) for (const lab of ['sol', 'start']) {
      const q = Lang.view(t.lab), r = await Engine.execute(q[lab], APPS[q.app], root, null, { delay: 0 }), passed = Engine.H.allOk(r);
      const reqs = q.reqs.map(x => { try { return passed && !!x.f(r, Engine.H, q); } catch (e) { return 'ERR ' + e.message; } }), todo = passed && reqs.every(x => x === true);
      res.push({ lab: 'avanzado', bien: lab === 'sol' ? todo : !todo && !reqs.some(x => typeof x === 'string'),
        txt: `Avanzado ${t.id} ${l} ${lab} ${passed ? 'PASS' : 'FAIL'} | ${reqs.map(x => x === true ? '✓' : x === false ? '✗' : x).join(' ')} | ${(r.error || r.tests.filter(t => !t.ok).map(t => t.error).join(' | ')).slice(0, 220).replace(/\n/g, ' ')}` });
    } }
    return { res, resumen: SECTIONS.map(s => `S${s.id}: ${s.quiz.length} preguntas, ${s.quiz.filter(q => q.type === 'code').length} código`) };
  });
  for (const r of res) { if (!r.bien) fallas++; console.log(r.bien ? '     ' : 'FALLA', r.txt); }
  console.log(resumen.join('\n'));
  const n = res.filter(r => r.lab === 'sol').length;
  if (n !== EJERCICIOS) { fallas++; console.log(`FALLA: se esperaban ${EJERCICIOS} ejercicios de código y hay ${n}`); }
  console.log(fallas ? `${fallas} fallas` : `${n} soluciones pasan y ningún código inicial cumple todo`);
  await b.close();
  process.exit(fallas ? 1 : 0);
})();
