/* Regresión de guardado, roles y seguridad del panel. No usa red: Firebase se reemplaza por una versión en memoria.
   Uso: node tests/regresion.js   (para correr solo algunas: node tests/regresion.js reinicio panel) */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), assert = require('assert');
const URL0 = 'http://localhost:4599/', SUPER = 'super@prueba.cl';

/* ---------- Firebase en memoria ---------- */
let docs, falla;   // docs: { ruta: datos }. falla: null | 'offline' | 'denegar' | 'colgar' | 'colgar-admins'
const reset = () => { docs = {}; falla = null; for (const o of oyentes) o.paths.clear(); };
const oyentes = [];
const admin = m => m === SUPER || (docs['config/admins']?.correos || []).includes(m);
const puede = (op, ruta, u) => {
  if (!u) return false;
  if (ruta === 'config/admins') return op === 'leer' ? admin(u.email) : u.email === SUPER;
  if (ruta === 'config/clase') return op === 'leer' || admin(u.email);
  return ruta === 'progreso/' + u.uid || admin(u.email);
};
async function servidor(op, ruta, u, datos) {
  if (falla === 'colgar' || (falla === 'colgar-admins' && ruta === 'config/admins')) return new Promise(() => {});
  if (falla === 'offline') return { error: 'unavailable' };
  if (falla === 'denegar' && op === 'escribir') return { error: 'permission-denied' };
  if (op === 'lista') return admin(u?.email) ? { docs: Object.entries(docs).filter(([k]) => k.startsWith(ruta + '/')).map(([k, d]) => ({ id: k.split('/')[1], d })) } : { error: 'permission-denied' };
  if (!puede(op, ruta, u)) return { error: 'permission-denied' };
  if (op === 'leer') return { d: docs[ruta] ?? null };
  docs[ruta] = JSON.parse(JSON.stringify(datos), (k, v) => v === '__ahora__' ? { __t: Date.now() } : v);
  servidor.escrituras = (servidor.escrituras || 0) + 1;
  for (const o of oyentes) if (o.paths.has(ruta)) o.page.evaluate(([r, d]) => window.__aviso?.(r, d), [ruta, docs[ruta]]).catch(() => {});
  return {};
}
const MOD = {
  'firebase-app.js': 'export const initializeApp = () => ({});',
  'firebase-auth.js': `const K='mock.sesion', subs=[]; let cur;
    const read=()=>{ try { const v=JSON.parse(localStorage.getItem(K)); return v && { ...v, displayName:v.name, photoURL:'', emailVerified:true }; } catch { return null; } };
    const fire=()=>{ cur=read(); window.__u = cur && { uid:cur.uid, email:cur.email }; subs.forEach(f=>f(cur)); };
    addEventListener('storage', e=>{ if(e.key===K) fire(); });
    export const getAuth=()=>({}); export class GoogleAuthProvider {}
    export const onAuthStateChanged=(a,f)=>{ subs.push(f); setTimeout(fire); };
    export const signInWithPopup=async()=>{ localStorage.setItem(K, JSON.stringify(window.__cuenta)); fire(); };
    export const signOut=async()=>{ localStorage.removeItem(K); fire(); };`,
  'firebase-firestore.js': `const call=async(...a)=>{ const r=await window.__servidor(...a); if(r.error) throw Object.assign(new Error(r.error),{code:r.error}); return r; };
    const rev=v=>Array.isArray(v)?v.map(rev):v&&typeof v==='object'?('__t' in v?{toDate:()=>new Date(v.__t)}:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,rev(x)]))):v;
    const snap=(id,d)=>({ id, exists:()=>!!d, data:()=>rev(d) });
    export const getFirestore=()=>({}), doc=(db,...p)=>p.join('/'), collection=(db,p)=>p, serverTimestamp=()=>'__ahora__';
    export const getDocFromServer=async p=>snap(p.split('/')[1],(await call('leer',p,window.__u)).d);
    export const getDocsFromServer=async p=>({ docs:(await call('lista',p,window.__u)).docs.map(x=>snap(x.id,x.d)) });
    export const setDoc=(p,d)=>call('escribir',p,window.__u,d);
    export const runTransaction=async(db,f)=>{ let w=[]; const r=await f({ get:getDocFromServer, set:(p,d)=>w.push([p,d]) }); for(const [p,d] of w) await setDoc(p,d); return r; };
    const subs={}; window.__aviso=(p,d)=>(subs[p]||[]).forEach(f=>f(snap(p,d)));
    export const onSnapshot=(p,ok,bad)=>{ (subs[p]||=[]).push(ok); window.__oir(p); getDocFromServer(p).then(ok,bad); return ()=>{ subs[p]=subs[p].filter(x=>x!==ok); }; };`
};
let nav;
const uid = m => 'u-' + m.split('@')[0];
const errores = [];
async function navegador(correo, o = {}) { // un «equipo»: contexto nuevo con su propio almacenamiento
  const c = await nav.newContext({ reducedMotion: 'reduce', ...o }); c.setDefaultTimeout(6000);
  await c.addInitScript(m => { window.__cuenta = m; }, correo && { uid: uid(correo), email: correo, name: correo.split('@')[0] });
  await c.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.href.startsWith(URL0)) return r.fulfill({ contentType: 'text/html; charset=utf-8', body: pagina });
    const m = MOD[u.pathname.split('/').pop()];
    return m ? r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: m }) : r.abort();
  });
  return c;
}
async function abrir(c, hash = '') {
  const p = await c.newPage(), o = { page: p, paths: new Set() }; oyentes.push(o);
  p.on('pageerror', e => errores.push(e.message));
  await p.exposeFunction('__servidor', servidor); await p.exposeFunction('__oir', r => { o.paths.add(r); });
  await p.goto(URL0 + hash); return p;
}
const dentro = async p => { await p.waitForSelector('#gOut'); await p.waitForFunction(() => Curso.S.owner && !Curso.loading); await p.waitForTimeout(50); };
async function entrar(correo, hash = '', o) { const p = await abrir(await navegador(correo, o), hash); await p.click('#gIn'); await dentro(p); return p; }
const ir = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(60); };
const nube = m => { const d = docs['progreso/' + uid(m)]; return d && JSON.parse(d.estado); };
const S = p => p.evaluate(() => JSON.parse(JSON.stringify(Curso.S)));
const espera = async (f, que) => { for (let i = 0; i < 80; i++) { if (await f()) return; await new Promise(r => setTimeout(r, 50)); } throw new Error('No ocurrió: ' + que); };
const poner = (p, o) => p.evaluate(o => { for (const k in o) Object.assign(Curso.S[k], o[k]); Curso.setAdmin(Curso.S.admin); }, o);
const listo = { studied: { 1: true }, seen: { 1: 4 } };
const enCodigo = async (p, id = 1) => { await ir(p, '#evaluacion-' + id); if (await p.$('#qstart')) await p.click('#qstart'); await p.click('.qdots button.cd'); };
const guardada = (m, f) => espera(() => { const s = nube(m); return s && f(s); }, 'guardado en la nube');

/* ---------- casos ---------- */
const casos = {
  async union(p) { // funciones puras
    p = await abrir(await navegador(null));
    const r = await p.evaluate(() => {
      const M = Curso.mergeState, qs = [0, 1, SECTIONS[0].quiz.findIndex(q => q.type === 'code')];
      const at = o => ({ seed: 5, qs, ans: {}, cur: 0, done: false, ...o });
      return {
        aprobado: M({ passed: {}, best: { 1: .4 } }, { passed: { 1: true }, best: { 1: .9 }, studied: { 1: true } }),
        alReves: M({ passed: { 1: true }, best: { 1: .9 } }, { passed: {}, best: {} }),
        borrador: [M({ drafts: { a: 'nuevo' }, dt: { a: 20 } }, { drafts: { a: 'viejo', b: 'otro' }, dt: { a: 10 } }).drafts, M({ drafts: { a: 'viejo' }, dt: { a: 10 } }, { drafts: { a: 'nuevo' }, dt: { a: 20 } }).drafts],
        antiguo: [M({ drafts: { a: 'nuevo' }, dt: { a: 1 } }, { drafts: { a: 'sin fecha' } }).drafts.a, M({ drafts: { a: 'local' } }, { drafts: { a: 'nube' } }).drafts.a],
        respuestas: M({ att: { 1: at({ ans: { 0: { done: true, ok: true, u: 5 } }, u: 5 }) } }, { att: { 1: at({ ans: { 1: { done: true, ok: false, u: 9 } }, u: 9 }) } }).att[1],
        test: M({ att: { 1: at({ ans: { 2: { done: true, ok: true, tries: 2, u: 5 } } }) } }, { att: { 1: at({ ans: { 2: { done: true, ok: false, tries: 3, last: false, u: 9 } } }) } }).att[1].ans[2],
        reintento: [M({ att: { 1: at({ seed: 6, n: 1, u: 10 }) } }, { att: { 1: at({ done: true, u: 99, ans: { 0: { done: true } } }) } }).att[1].seed, M({ att: { 1: at({ done: true, u: 99 }) } }, { att: { 1: at({ seed: 6, n: 1, u: 10 }) } }).att[1].seed],
        vacioNoGana: M({ att: { 1: at({ seed: 6 }) } }, { att: { 1: at({ ans: { 0: { done: true } } }) } }).att[1].seed,
        // el mismo reintento empezado en dos equipos: gana el más respondido, en cualquier orden, y recibe los tests del otro
        empate: [[1, 0], [0, 1]].map(o => { const x = [at({ seed: 6, n: 1, u: 10, qs: [1, 0, qs[2]], ans: { 0: { done: true }, 1: { done: true } } }), at({ seed: 7, n: 1, u: 99, ans: { 2: { done: true, ok: true, tries: 1, u: 99 } } })]; const r = M({ att: { 1: x[o[0]] } }, { att: { 1: x[o[1]] } }).att[1]; return [r.seed, Object.keys(r.ans).join(), r.ans[2].ok]; }),
        empateVacio: [[1, 0], [0, 1]].map(o => { const x = [at({ seed: 6, n: 1, u: 10, ans: { 0: { done: true } } }), at({ seed: 7, n: 1, u: 99 })]; return M({ att: { 1: x[o[0]] } }, { att: { 1: x[o[1]] } }).att[1].seed; }),
        limpio: M({ att: { 1: at({ seed: 8, n: 2, u: 5 }) } }, { att: { 1: at({ seed: 6, n: 1, u: 99, ans: { 0: { done: true }, 2: { done: true, ok: true, tries: 1 } } }) } }).att[1],
        reinicio: [M({ passed: { 1: true }, best: { 1: 1 }, drafts: { a: 'x' }, dt: { a: 9e12 } }, { resetSeen: 50 }), M({ resetSeen: 50 }, { passed: { 1: true } })].map(s => [s.passed, s.drafts, s.resetSeen]),
        ajeno: M({ owner: 'yo', admin: false }, { owner: 'otro', admin: true, clave: true })
      };
    });
    assert.deepEqual([r.aprobado.passed, r.aprobado.best, r.aprobado.studied], [{ 1: true }, { 1: .9 }, { 1: true }]);
    assert.deepEqual([r.alReves.passed, r.alReves.best], [{ 1: true }, { 1: .9 }]);
    assert.deepEqual(r.borrador, [{ a: 'nuevo', b: 'otro' }, { a: 'nuevo' }]);
    assert.deepEqual(r.antiguo, ['nuevo', 'nube']);
    assert.ok(r.respuestas.ans[0].ok && r.respuestas.ans[1].done);
    assert.ok(r.test.ok && r.test.tries === 3);
    assert.deepEqual(r.reintento, [6, 6]);
    assert.equal(r.vacioNoGana, 5);
    assert.deepEqual([r.empate, r.empateVacio], [[[6, '0,1,2', true], [6, '0,1,2', true]], [6, 6]]);
    assert.deepEqual([r.limpio.seed, r.limpio.ans], [8, {}]);
    assert.deepEqual(r.reinicio, [[{}, {}, 50], [{}, {}, 50]]);
    assert.ok(r.ajeno.owner === 'yo' && !r.ajeno.admin && !r.ajeno.clave);
  },
  async danado() { // S-19: un progreso local dañado no deja la página en blanco
    for (const mal of ['{"seen":null,"passed":null}', '{"att":{"1":{"seed":1,"qs":[999],"ans":{},"cur":0}},"studied":{"1":true}}', '{"att":{"1":{"seed":1,"qs":[0],"ans":{"0":null},"cur":7}},"drafts":[1],"best":"x","studied":{"1":true}}', '[]', 'no es json']) {
      const c = await navegador(null); await c.addInitScript(m => localStorage.setItem('pw-curso-qa.v3', m), mal);
      await c.route('**/firebasejs/**', r => r.abort());
      const p = await abrir(c); assert.ok(await p.isVisible('.hero h1'), mal);
      await ir(p, '#evaluacion-1'); assert.ok((await p.innerText('#main')).length > 40, mal); await c.close();
    }
  },
  async equipos() { // F-01/S-04: un equipo con datos viejos no borra lo aprobado
    const A = await entrar('ana@x.cl', '#seccion-1'), B = await entrar('ana@x.cl');
    await poner(B, { ...listo, passed: { 1: true }, best: { 1: .95 } }); await B.evaluate(() => Curso.onSave(true));
    await guardada('ana@x.cl', s => s.passed[1]);
    await A.click('[data-go="1"]'); await A.evaluate(() => Curso.onSave(true)); await espera(async () => (await S(A)).passed[1], 'A recibe lo aprobado');
    assert.deepEqual([nube('ana@x.cl').passed, nube('ana@x.cl').best], [{ 1: true }, { 1: .95 }]);
  },
  async pestanas() { // dos pestañas comparten localStorage: sin guardar en la nube tampoco se pisan
    const A = await entrar('ana@x.cl', '#seccion-1'), B = await abrir(A.context()); await dentro(B); await poner(B, listo); falla = 'offline';
    await enCodigo(B); await B.fill('.ed-ta', '// pestaña B');
    await espera(async () => Object.values((await S(A)).drafts).includes('// pestaña B'), 'la otra pestaña se entera');
    await enCodigo(A); await A.fill('.ed-ta', '// pestaña A, después');
    await espera(async () => await B.inputValue('.ed-ta') === '// pestaña A, después', 'el editor abierto muestra lo más nuevo');
    await poner(B, { passed: { 1: true }, best: { 1: 1 } }); await ir(A, '#seccion-1'); await A.click('[data-l="0"]');
    await A.reload(); await dentro(A); const s = await S(A);
    assert.ok(s.passed[1] && Object.values(s.drafts).includes('// pestaña A, después'));
  },
  async recarga() { // F-02/S-05 y «restaurar código inicial»
    const p = await entrar('ana@x.cl'); await poner(p, listo); await enCodigo(p);
    await p.fill('.ed-ta', '// primero'); await p.evaluate(() => Curso.onSave(true)); await guardada('ana@x.cl', s => Object.values(s.drafts).includes('// primero'));
    await p.fill('.ed-ta', '// recién escrito'); await p.reload(); await dentro(p);
    assert.equal(await p.inputValue('.ed-ta'), '// recién escrito');
    await p.click('#reset'); await p.click('#reset'); const inicial = await p.inputValue('.ed-ta'); assert.ok(!inicial.includes('recién'));
    await p.reload(); await dentro(p); assert.equal(await p.inputValue('.ed-ta'), inicial);
  },
  async reintento() { // un intento nuevo no vuelve al terminado
    const p = await entrar('ana@x.cl'); await poner(p, listo); await ir(p, '#evaluacion-1'); await p.click('#qstart');
    await p.click('.qdots li:last-child button'); await p.click('#finish'); await p.click('#finish'); await guardada('ana@x.cl', s => s.att[1]?.done);
    await p.click('#retry'); const semilla = (await S(p)).att[1].seed; await p.reload(); await dentro(p);
    const a = (await S(p)).att[1]; assert.ok(a.seed === semilla && !a.done && a.n === 1);
    await guardada('ana@x.cl', s => s.att[1]?.seed === semilla);
  },
  async dobleReintento() { // R2-01: «Repetir» en un equipo desactualizado no borra el intento en curso del otro
    const A = await entrar('ana@x.cl'); await poner(A, listo); await ir(A, '#evaluacion-1'); await A.click('#qstart');
    await A.click('.qdots li:last-child button'); await A.click('#finish'); await A.click('#finish'); await guardada('ana@x.cl', s => s.att[1]?.done);
    const B = await entrar('ana@x.cl', '#evaluacion-1'); await A.click('#retry');
    await A.evaluate(() => { const a = Curso.S.att[1]; a.ans[0] = { done: true, ok: true, u: Date.now() }; a.u = Date.now(); Curso.onSave(true); });
    await guardada('ana@x.cl', s => s.att[1].n === 1 && s.att[1].ans[0]?.done); const semilla = nube('ana@x.cl').att[1].seed;
    await B.waitForTimeout(20); await B.click('#retry'); await espera(async () => (await S(B)).att[1].seed === semilla, 'B recibe el intento en curso');
    await A.reload(); await dentro(A); assert.ok((await S(A)).att[1].ans[0].ok && nube('ana@x.cl').att[1].ans[0].ok);
    // un reintento legítimo parte limpio y el equipo que se quedó atrás no lo deshace
    await A.click('.qdots li:last-child button'); await A.click('#finish'); await A.click('#finish'); await guardada('ana@x.cl', s => s.att[1].done);
    await A.click('#retry'); await guardada('ana@x.cl', s => s.att[1].n === 2); await B.evaluate(() => Curso.onSave(true)); await B.click('.qdots li:last-child button'); await B.evaluate(() => { Curso.S.seen[1] = 2; Curso.onSave(true); });
    await espera(async () => (await S(B)).att[1].n === 2, 'B recibe el reintento'); assert.ok(!nube('ana@x.cl').att[1].done && !Object.values(nube('ana@x.cl').att[1].ans).some(r => r.done));
  },
  async almacenamiento() { // R2-02, R2-03: navegador con el almacenamiento bloqueado o lleno
    for (const f of [['getItem', 'setItem'], ['setItem']]) {   // bloqueado del todo, y lleno: se lee pero no se escribe
      const c = await navegador(SUPER), p = await abrir(c); await p.click('#gIn'); await dentro(p);
      await c.addInitScript(fs => { for (const f of fs) { const o = Storage.prototype[f]; Storage.prototype[f] = function (k, ...a) { if (String(k).startsWith('pw-curso')) throw new DOMException('no', 'SecurityError'); return o.call(this, k, ...a); }; } }, f);
      await p.reload(); await dentro(p); await ir(p, '#evaluacion-1'); assert.ok(!/Revisando/.test(await p.innerText('#main')), f);
      const antes = await p.evaluate(() => Curso.S.admin); await p.click('#admToggle'); assert.equal(await p.evaluate(() => Curso.S.admin), !antes, f);
      await p.evaluate(() => Curso.checkRole()); await p.waitForTimeout(100); assert.equal(await p.evaluate(() => Curso.S.admin), !antes, f + ': la elección se conserva');
    }
  },
  async avisoReinicio() { // R2-04: en la evaluación se alcanza a ver el aviso del reinicio
    const s = await entrar('ana@x.cl'); await poner(s, listo); await enCodigo(s); await s.evaluate(() => Curso.onSave(true)); await guardada('ana@x.cl', x => x.studied[1]);
    const a = await entrar(SUPER, '#equipo'); await a.evaluate(() => Curso.resetUser('u-ana'));
    await s.fill('.ed-ta', '// x'); await s.evaluate(() => Curso.onSave(true)); await espera(async () => !(await S(s)).studied[1], 'llega el reinicio'); await s.waitForTimeout(300);
    assert.match(await s.innerText('#toast'), /reinició tu progreso/); assert.equal(await s.evaluate(() => location.hash), '#seccion-1');
  },
  async certificado() { // R2-05 y el resumen «1 de 1 test pasó»
    const p = await abrir(await navegador(null, { viewport: { width: 390, height: 844 } })); await p.evaluate(() => { for (const x of SECTIONS) { Curso.S.passed[x.id] = Curso.S.studied[x.id] = true; Curso.S.best[x.id] = 1; } Curso.requireLogin = Curso.connecting = false; }); await ir(p, '#certificado');
    for (const width of [390, 360]) {
      await p.setViewportSize({ width, height: 844 });
      const [l, f] = await p.evaluate(() => [document.querySelector('.cert-line').getBoundingClientRect().right, document.querySelector('.cert-foot div:last-child').getBoundingClientRect().left]); assert.ok(l <= f, `${width}: ${l} / ${f}`);
    }
    await enCodigo(p); await p.evaluate(() => { const t = document.querySelector('.ed-ta'); t.value = SECTIONS[0].quiz.find(q => q.type === 'code').sol; t.oninput(); });
    await p.click('#run'); await p.waitForSelector('.rmsg', { timeout: 15000 }); assert.equal(await p.innerText('#ostat'), '1 de 1 test pasó');
  },
  async reinicio() { // el reinicio del administrador gana y un equipo viejo no lo deshace
    const s = await entrar('ana@x.cl', '#seccion-1'); for (let i = 0; i < 4; i++) await s.click('[data-go="1"]');
    await poner(s, { passed: { 1: true }, best: { 1: 1 } }); await s.evaluate(() => Curso.onSave(true)); await guardada('ana@x.cl', x => x.passed[1]);
    const a = await entrar(SUPER, '#equipo'); await a.click('tr:has-text("ana@x.cl") [data-reset]'); await a.click('tr:has-text("ana@x.cl") [data-reset]');
    await guardada('ana@x.cl', x => x.resetSeen && !x.passed);
    await enCodigo(s); await s.fill('.ed-ta', '// de antes del reinicio'); await s.evaluate(() => Curso.onSave(true));
    await espera(async () => !(await S(s)).passed[1], 'el alumno conectado queda reiniciado');
    await ir(s, '#inicio'); await ir(s, '#seccion-1'); assert.match(await s.innerText('.lcount'), /Lección 1 de/);   // F-07
    await s.click('[data-go="1"]'); await s.evaluate(() => Curso.onSave(true)); await guardada('ana@x.cl', x => x.seen?.[1] === 1);
    assert.deepEqual([nube('ana@x.cl').passed, nube('ana@x.cl').drafts], [{}, {}]);
  },
  async antiguo() { // documento guardado por la versión anterior, sin fechas
    const p0 = await abrir(await navegador(null)); const key = await p0.evaluate(() => '1-' + SECTIONS[0].quiz.find(q => q.type === 'code').q);
    docs['progreso/u-ana'] = { nombre: 'ana', correo: 'ana@x.cl', foto: '', estado: JSON.stringify({ seen: { 1: 4 }, studied: { 1: true }, best: { 1: .5 }, passed: {}, att: { 1: { seed: 3, qs: [0, 1], ans: { 0: { done: true, ok: true, _tr: 1 } }, cur: 1, done: false } }, drafts: { [key]: '// antiguo' }, wait: {} }), resumen: {}, reinicio: null };
    const p = await entrar('ana@x.cl'), s = await S(p);
    assert.ok(s.att[1].ans[0].ok && s.drafts[key] === '// antiguo' && s.studied[1]);
  },
  async salir() { // F-05/F-06/S-06/F-07
    const p = await entrar('ana@x.cl'); await poner(p, { ...listo, passed: { 1: true }, best: { 1: 1 } });
    falla = 'denegar'; await p.click('#gOut'); await p.waitForSelector('#outDlg[open]'); await p.click('#outStay');
    assert.ok((await S(p)).passed[1] && await p.isVisible('#gOut'));
    await p.click('#gOut'); await p.waitForSelector('#outDlg[open]'); await p.click('#outGo'); await p.waitForSelector('#gIn');
    assert.deepEqual((await S(p)).passed, {}); falla = null;
    // entra otra persona en el mismo navegador: no ve ni sube nada de la anterior
    await p.evaluate(() => { __cuenta = { uid: 'u-beto', email: 'beto@x.cl', name: 'beto' }; }); await p.click('#gIn'); await dentro(p);
    assert.deepEqual([(await S(p)).passed, nube('beto@x.cl').passed, nube('beto@x.cl').drafts], [{}, {}, {}]);
    await p.click('#gOut'); await p.waitForSelector('#gIn');
    // vuelve la primera: recupera lo que no alcanzó a subir
    await p.evaluate(() => { __cuenta = { uid: 'u-ana', email: 'ana@x.cl', name: 'ana' }; }); await p.click('#gIn'); await dentro(p);
    assert.ok((await S(p)).passed[1]); await guardada('ana@x.cl', s => s.passed[1]);
    await p.click('#gOut'); await p.waitForSelector('#gIn'); assert.match(await p.innerText('#toast'), /quedó guardado en tu cuenta/);
    assert.ok(!(await p.evaluate(() => JSON.stringify(localStorage))).includes('u-ana'));
  },
  async roles() { // F-03, F-04, F-21, S-11
    docs['config/admins'] = { correos: ['eva@x.cl'] };
    const e = await entrar('eva@x.cl', '#clase-1'); assert.deepEqual(await e.evaluate(() => [Curso.role, Curso.S.admin, location.hash]), ['admin', true, '#clase-1']);
    docs['config/admins'] = { correos: [] }; await e.reload(); await dentro(e); assert.deepEqual(await e.evaluate(() => [Curso.role, Curso.S.admin]), [null, false]);
    const p = await entrar('ana@x.cl');
    for (const f of ['offline', 'colgar']) { falla = f; await p.reload(); await dentro(p); assert.deepEqual(await p.evaluate(() => [Curso.role, Curso.S.admin, document.querySelector('#teamLink').hidden]), [null, false, true], f); }
    falla = null; const s = await entrar(SUPER); assert.equal(await s.evaluate(() => Curso.role), 'super');
    falla = 'offline'; await s.reload(); await dentro(s); assert.equal(await s.evaluate(() => Curso.S.admin), false);
  },
  async adminAparte() { // F-20: el modo administrador no toca el intento ni el código de la vista de alumno
    const p = await entrar(SUPER, '#evaluacion-1'); await p.click('#qstart'); await p.click('.qdots button.cd'); await p.click('#sol');
    await p.click('#admToggle'); await poner(p, listo); await ir(p, '#inicio'); await enCodigo(p);
    const r = await p.evaluate(() => [Curso.S.att[1].qs.filter(i => SECTIONS[0].quiz[i].type !== 'code').length, document.querySelector('.ed-ta').value === SECTIONS[0].quiz.find(q => q.type === 'code').start]);
    assert.deepEqual(r, [7, true]);
  },
  async panel() { // S-01, S-02, S-03, S-13
    const img = '<img src=x onerror="window.__xss=1">', base = { nombre: 'Bien', correo: 'bien@x.cl', foto: '', estado: '{}', resumen: { aprobadas: [1], mejor: { 2: .5 }, vistas: {}, fallas: { '1:0': { n: 2, f: 1 } } }, reinicio: null, actualizado: { __t: Date.now() } };
    const malos = [{ resumen: { fallas: { '1:0': { n: 1, f: img } } } }, { resumen: { fallas: { '1:0': { n: img, f: 1 } } } }, { resumen: { fallas: { '1:0': null } } }, { resumen: { aprobadas: 5 } }, { resumen: { aprobadas: { a: 1 }, mejor: { 1: img } } }, { resumen: null }, { resumen: 'x' }, { nombre: { a: 1 }, correo: 5 }, { nombre: img, correo: img }, { actualizado: 'x' }, { id: 'u-bien' }, { correo: SUPER, nombre: 'Falso jefe' }, { nombre: '=HYPERLINK("http://x")', correo: '@SUM(1)' }];
    docs['progreso/u-bien'] = base; malos.forEach((m, i) => { docs['progreso/malo' + i] = { ...base, correo: `m${i}@x.cl`, ...m }; });
    const p = await entrar(SUPER, '#equipo', { acceptDownloads: true }); await p.waitForSelector('.tteam');
    assert.equal(await p.locator('.tteam tbody tr').count(), malos.length + 2);
    await p.waitForTimeout(150); assert.equal(await p.evaluate(() => window.__xss), undefined); assert.equal(await p.locator('.team img').count(), 0);
    assert.match(await p.innerText('tr:has-text("Falso jefe")'), /Correo falso/); assert.equal(await p.locator('.role.sup').count(), 1);
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('#teamCsv')]), csv = fs.readFileSync(await d.path(), 'utf8');
    assert.ok(csv.includes(`"'=HYPERLINK`) && csv.includes(`"'@sum(1)`) && !/"[=@+-]/.test(csv));
    // el rol se da con confirmación y se puede quitar aunque la persona ya no tenga fila
    const b = 'tr:has-text("bien@x.cl") [data-role]'; await p.click(b); assert.match(await p.innerText(b), /bien@x\.cl\? Confirmar/); await p.click(b); await p.waitForSelector('.adm-list li');
    assert.deepEqual(docs['config/admins'].correos, ['bien@x.cl']); delete docs['progreso/u-bien']; await ir(p, '#inicio'); await ir(p, '#equipo');
    await p.click('.adm-list [data-unrole]'); await espera(() => !docs['config/admins'].correos.length, 'rol quitado');
  },
  async cuota() { // S-10: escribir no guarda en cada pausa, y abrir sin cambiar nada no escribe
    const p = await entrar('ana@x.cl'); await poner(p, listo); await p.evaluate(() => Curso.onSave(true)); await guardada('ana@x.cl', s => s.studied[1]);
    const n0 = servidor.escrituras; await p.reload(); await dentro(p); assert.equal(servidor.escrituras, n0, 'recargar no escribe');
    await enCodigo(p); for (let i = 0; i < 4; i++) { await p.type('.ed-ta', 'x'); await p.waitForTimeout(500); }
    assert.equal(servidor.escrituras, n0, 'escribir con pausas cortas no sube cada vez');
  },
  async detener() { // F-16, F-17, F-18
    const p = await entrar('ana@x.cl'); await poner(p, listo); await enCodigo(p);
    await p.fill('.ed-ta', "test('x', async ({ page }) => { await page.goto('/login'); while (!(await page.getByText('nunca').isVisible())) {} });");
    await p.click('#run'); await p.waitForTimeout(600); await p.click('#stop'); await p.waitForSelector('#stop', { state: 'hidden', timeout: 1500 });
    assert.equal(await p.innerText('#ostat'), 'Detenido');
    await p.evaluate(() => { const t = document.querySelector('.ed-ta'); t.value = SECTIONS[0].quiz.find(q => q.type === 'code').sol; t.oninput(); });
    await p.click('#run'); await p.waitForTimeout(200); await p.click('[data-nav="1"]'); await p.waitForTimeout(1200);
    const s = await S(p); assert.ok(Object.values(s.att[1].ans).every(r => !r.tries) && !s.stats);
  },
  async clase() { // F-19/S-12: la clase en vivo no interrumpe a quien escribe
    const s = await entrar('ana@x.cl'); await poner(s, listo); await enCodigo(s); await s.focus('.ed-ta');
    const a = await entrar(SUPER, '#clase-1'); await a.click('#liveTog'); await s.waitForSelector('#liveBar:not([hidden])');
    assert.equal(await s.evaluate(() => document.activeElement.className), 'ed-ta'); assert.ok(await s.isVisible('.adm-tab'));
    await a.click('#liveEnd'); await s.waitForSelector('#liveBar', { state: 'hidden' }); assert.equal(await s.evaluate(() => document.activeElement.className), 'ed-ta');
  }
};

/* mismo hash que usa el curso: cambia el correo del super admin por el de prueba */
function cyrb53(s) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507); a ^= Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507); b ^= Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
const pagina = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').replace(/const SUPER = '\w+'/, `const SUPER = '${cyrb53(SUPER)}'`);

(async () => {
  nav = await chromium.launch(); let mal = 0;
  for (const k of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(casos)) {
    reset(); errores.length = 0; const t = Date.now();
    try { await casos[k](); assert.deepEqual(errores, [], 'errores de página'); console.log('✓', k, Date.now() - t, 'ms'); }
    catch (e) { mal++; console.log('✕', k, '\n   ', e.message.slice(0, 700)); }
    for (const c of nav.contexts()) await c.close(); oyentes.length = 0;
  }
  await nav.close(); console.log(mal ? `${mal} con problemas` : 'Todo en orden'); process.exit(mal ? 1 : 0);
})();
