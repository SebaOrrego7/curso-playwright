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
  if (ruta === 'config/grupos') return op === 'leer' ? admin(u.email) : u.email === SUPER;
  if (ruta === 'config/clase') return op === 'leer' || admin(u.email);
  return ruta === 'progreso/' + u.uid || ruta === 'resumen/' + u.uid || admin(u.email);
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
  'firebase-ai.js': `export class GoogleAIBackend {} export const getAI=()=>({});
    export const getGenerativeModel=(ai,o)=>({ startChat:({history})=>({ sendMessageStream:async(q,op)=>{
      const n=(window.__pedidos||=[]).push({ modelo:o.model, q, sys:o.systemInstruction, h:JSON.parse(JSON.stringify(history)), op }), r=window.__ia(o.model,q,n);
      if(r.error) throw new Error(r.error); if(r.cuelga) await new Promise(()=>{});
      return { stream:(async function*(){ for(const t of r.trozos){ if(t.espera){ await new Promise(ok=>{ window.__sigue=ok; }); continue; } if(t.error) throw new Error(t.error); yield { text:()=>t }; } window.__fin=n; })() }; },
      sendMessage:async q=>{ const n=(window.__pedidos||=[]).push({ modelo:o.model, q, completa:true, h:JSON.parse(JSON.stringify(history)) }), r=(window.__iaCompleta||window.__ia)(o.model,q,n);
      if(r.error) throw new Error(r.error); if(r.cuelga) await new Promise(()=>{}); window.__fin=n; return { response:{ text:()=>(r.trozos||[]).filter(t=>typeof t==='string').join('') } }; } }) });`,
  'firebase-firestore.js': `const call=async(...a)=>{ const r=await window.__servidor(...a); if(r.error) throw Object.assign(new Error(r.error),{code:r.error}); return r; };
    const rev=v=>Array.isArray(v)?v.map(rev):v&&typeof v==='object'?('__t' in v?{toDate:()=>new Date(v.__t)}:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,rev(x)]))):v;
    const snap=(id,d)=>({ id, exists:()=>!!d, data:()=>rev(d) });
    export const getFirestore=()=>({}), doc=(db,...p)=>p.join('/'), collection=(db,p)=>p, serverTimestamp=()=>'__ahora__';
    export const getDocFromServer=async p=>snap(p.split('/')[1],(await call('leer',p,window.__u)).d);
    export const getDocsFromServer=async p=>({ docs:(await call('lista',p,window.__u)).docs.map(x=>snap(x.id,x.d)) });
    export const setDoc=(p,d)=>call('escribir',p,window.__u,d);
    export const writeBatch=()=>{ const w=[]; return { set:(p,d)=>w.push([p,d]), commit:async()=>{ for(const [p,d] of w) await setDoc(p,d); } }; };
    export const runTransaction=async(db,f)=>{ let w=[]; const r=await f({ get:getDocFromServer, set:(p,d)=>w.push([p,d]) }); for(const [p,d] of w) await setDoc(p,d); return r; };
    const subs={}; window.__aviso=(p,d)=>(subs[p]||[]).forEach(f=>f(snap(p,d)));
    export const onSnapshot=(p,ok,bad)=>{ (subs[p]||=[]).push(ok); window.__oir(p); getDocFromServer(p).then(ok,bad); return ()=>{ subs[p]=subs[p].filter(x=>x!==ok); }; };`
};
let nav;
const uid = m => 'u-' + m.split('@')[0];
const errores = [];
async function navegador(correo, { nombre, reloj, ...o } = {}) { // un «equipo»: contexto nuevo con su propio almacenamiento. reloj: el tiempo se puede adelantar
  const c = await nav.newContext({ reducedMotion: 'reduce', ...o }); c.setDefaultTimeout(6000); if (reloj) await c.clock.install();
  await c.addInitScript(m => { window.__cuenta = m; }, correo && { uid: uid(correo), email: correo, name: nombre ?? correo.split('@')[0] });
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
const L = (p, l) => p.click(`.langsw [data-lang=${l}]`);
const guardada = (m, f) => espera(() => { const s = nube(m); return s && f(s); }, 'guardado en la nube');

/* ---------- chat: la IA contesta lo que diga window.__ia(modelo, pregunta) ---------- */
async function chat(correo, hash, o = {}) {
  const c = await navegador(correo, o); await c.addInitScript(() => { window.__chatListo = true; window.__ia = () => ({ trozos: ['Hola'] }); });
  const p = await abrir(c, hash); await p.click('#gIn'); await dentro(p); return p;
}
const pregunta = async (p, q) => { await p.fill('#aiIn', q); await p.press('#aiIn', 'Enter'); };
const libre = async p => { await p.waitForFunction(() => !document.querySelector('.ai-msg.typing') && (window.__fin === window.__pedidos?.length || document.querySelector('.ai-msg:last-child').classList.contains('err'))); await p.waitForTimeout(30); };
const ultimo = p => p.locator('.ai-msg').last().innerText();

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
    assert.match(await s.innerText('#toast'), /reinició el progreso/); assert.equal(await s.evaluate(() => location.hash), '#seccion-1');
  },
  async certificado() { // R2-05 y el resumen «1 de 1 test pasó». Espera el primer dato de sesión: si llega después, tapa la página
    const p = await abrir(await navegador(null, { viewport: { width: 390, height: 844 } })); await p.waitForFunction(() => Curso.authKnown); await p.evaluate(() => { for (const x of SECTIONS) { Curso.S.passed[x.id] = Curso.S.studied[x.id] = true; Curso.S.best[x.id] = 1; } Curso.requireLogin = Curso.connecting = false; }); await ir(p, '#certificado');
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

Object.assign(casos, {
  async chatVisible() { // con la clave de App Check (Fraud Defense) lo ven todos los que iniciaron sesión; sin clave, solo los administradores (R3-11)
    docs['config/admins'] = { correos: ['eva@x.cl'] };
    const a = await entrar('ana@x.cl'), e = await entrar('eva@x.cl', '#seccion-1'), otro = await chat('leo@x.cl', '', { nombre: '' });
    assert.deepEqual([await a.isVisible('#aiFab'), await e.isVisible('#aiFab'), await otro.isVisible('#aiFab')], [true, true, true]);
    await otro.click('#aiFab'); assert.match(await otro.innerText('.ai-empty'), /^Hola\. /);
    await e.evaluate(() => { __ia = () => ({ error: '[403 ] Firebase AI Logic API has not been used' }); }); await e.click('#aiFab'); await pregunta(e, 'x'); await e.waitForSelector('.ai-msg.err');
    assert.match(await ultimo(e), /^El asistente aún no está activado en Firebase \(AI Logic y App Check\)\.\nDetalle para el administrador: \[403/);
    await ir(e, '#evaluacion-1'); assert.ok(await e.isHidden('#aiFab') && await e.isHidden('#aiPane')); await ir(e, '#seccion-1');
    docs['config/admins'] = { correos: [] }; await e.evaluate(() => Curso.checkRole()); await e.waitForSelector('#aiFab');   // al dejar de ser admin lo sigue viendo
  },
  async chatTexto() { // R3-04, R3-06, R3-07, lenguaje y saltos de línea
    const p = await chat('ana@x.cl', '#seccion-1'); await p.click('#aiFab');
    const di = async (t, q = 'x') => { await p.evaluate(t => { __ia = () => ({ trozos: t }); }, [].concat(t)); await pregunta(p, q); await libre(p); return p.locator('.ai-msg.bot').last(); };
    const js = 'const n = `Hola ${x}`;\n/**\n * uno\n */\nconst z = 2 ** 3 ** 2;\n\n- fin', yml = 'steps:\n  - uses: a@v4\n  - run: npm test';
    const b = await di(['Usa **esto**:\n```Java', 'Script\n' + js + '\n```\nY:\n\n```yaml\n' + yml + '\n```\n- **uno**\n- `2 ** 3 ** 2`\n\n**Fin**\nlisto <img src=x onerror=window.__xss=1>'], 'línea 1\nlínea 2');
    assert.deepEqual(await b.locator('pre').allTextContents(), [js, yml]);
    assert.deepEqual([await b.locator('li').allTextContents(), await b.locator('b').allTextContents(), await b.locator('li code').textContent()], [['uno', '2 ** 3 ** 2'], ['esto', 'uno', 'Fin'], '2 ** 3 ** 2']);
    assert.match(await b.innerText(), /Fin\nlisto <img/); assert.equal(await p.evaluate(() => window.__xss), undefined);
    assert.equal(await p.locator('.ai-msg.me').innerText(), 'línea 1\nlínea 2');
    const pedidos = () => p.evaluate(() => __pedidos), ts = (await pedidos())[0];
    assert.ok(ts.q.includes('ejemplos en TypeScript') && /en TypeScript, salvo que el contexto diga JavaScript/.test(ts.sys) && ts.op.signal);
    await p.click('#optBtn'); await p.click('#langMine'); await di('Hola'); assert.ok((await pedidos())[1].q.includes('ejemplos en JavaScript'));
    // sin texto: se avisa y no queda en el historial
    for (const t of [[], [''], [' ', '\n']]) { await di(t); assert.match(await ultimo(p), /no devolvió una respuesta/); assert.equal(await p.locator('.ai-msg.bot').count(), 2); }
    await di('Hola'); assert.equal((await pedidos()).at(-1).h.length, 4);
    // el modelo de respaldo empieza de cero
    await p.evaluate(() => { __ia = m => /lite/.test(m) ? { trozos: ['Completa.'] } : { trozos: ['Mitad ', { error: '[503 ] unavailable' }] }; }); await p.click('.ai-new'); await pregunta(p, 'x'); await libre(p); assert.equal(await ultimo(p), 'Completa.');
  },
  async chatFoco() { // R3-03, R3-08, R3-10
    const p = await chat(SUPER, '#clase-1'); await p.click('[data-lab] >> nth=0'); await p.waitForSelector('.ed-ta'); await p.click('#aiFab');
    await p.evaluate(() => { __ia = () => ({ trozos: ['a ', { espera: 1 }, 'b'] }); }); await pregunta(p, 'hola'); await p.waitForFunction(() => window.__sigue);
    await p.focus('.ed-ta'); await p.evaluate(() => __sigue()); await libre(p); assert.equal(await p.evaluate(() => document.activeElement.className), 'ed-ta');
    await p.evaluate(() => { __ia = () => ({ trozos: ['c'] }); }); await pregunta(p, 'otra'); await libre(p); assert.equal(await p.evaluate(() => document.activeElement.id), 'aiIn');
    await p.click('.ai-x'); await p.click('#bbig'); assert.ok(await p.evaluate(() => { const f = document.querySelector('#aiFab'); f.focus(); return document.activeElement !== f && document.querySelector('#aiPane').inert; }));
    await p.keyboard.press('Escape'); await p.click('#aiFab'); await p.fill('#aiIn', 'borrador privado');
    await p.evaluate(() => { __cuenta = { uid: 'u-beto', email: 'beto@x.cl', name: 'beto' }; }); await p.click('#gOut'); await p.waitForSelector('#gIn'); await p.click('#gIn'); await dentro(p); await p.click('#aiFab');
    assert.deepEqual([await p.inputValue('#aiIn'), await p.locator('.ai-msg').count()], ['', 0]);
  },
  async chatColgado() { // R3-05: una petición que no termina no bloquea el chat
    const p = await chat('ana@x.cl', '', { reloj: true }); await p.click('#aiFab');
    await p.evaluate(() => { __ia = () => ({ trozos: ['a medias ', { espera: 1 }, 'TARDE'] }); }); await pregunta(p, 'x'); await p.waitForFunction(() => window.__sigue);
    await p.click('.ai-new'); assert.ok(await p.evaluate(() => __pedidos[0].op.signal && document.querySelectorAll('.ai-msg').length === 0));
    await p.evaluate(() => { __ia = () => ({ trozos: ['nueva'] }); }); await p.click('.ai-sug button >> nth=0'); await libre(p); await p.evaluate(() => __sigue()); await p.waitForTimeout(50);
    assert.equal(await p.locator('.ai-msg').count(), 2); assert.equal(await ultimo(p), 'nueva'); assert.equal((await p.evaluate(() => __pedidos[1].h)).length, 0);
    // si la respuesta por partes no empieza en 12 s, se pide completa (45 s más); con texto a medias se corta a los 30 s sin recibir nada
    for (const [r, extra] of [['({ trozos: ["mitad", { espera: 1 }] })', 0], ['({ cuelga: 1 })', 1]]) {
      const n = await p.evaluate(r => { __ia = () => eval(r); return __pedidos.length; }, r); await pregunta(p, 'x'); await p.waitForFunction(n => __pedidos.length > n, n); await p.waitForTimeout(50);
      if (extra) { await p.clock.runFor(11000); assert.ok(await p.evaluate(() => !__pedidos.at(-1).completa)); await p.clock.runFor(1500); await p.waitForTimeout(50);
        assert.ok(await p.evaluate(() => __pedidos.at(-1).completa)); await p.clock.runFor(44000); assert.ok(await p.isHidden('.ai-msg.err')); await p.clock.runFor(1500); }
      else { await p.clock.runFor(29000); assert.ok(await p.isHidden('.ai-msg.err')); await p.clock.runFor(1500); }
      await p.waitForSelector('.ai-msg.err'); assert.match(await ultimo(p), /tardando demasiado/); await p.click('.ai-new');
    }
    await p.evaluate(() => { __ia = () => ({ trozos: ['ok'] }); }); await pregunta(p, 'x'); await libre(p); assert.equal(await ultimo(p), 'ok');
  },
  async tiempo() { // R3-09: dos ventanas a la vista cuentan una vez y sin sesión no se cuenta
    const p = await entrar('ana@x.cl', '#seccion-1', { reloj: true }), q = await abrir(p.context(), '#seccion-2'); await dentro(q);
    const total = async x => (await S(x)).time?.total || 0, pasar = async (ps, min) => { for (let i = 0; i < min * 12; i++) { if (i % 12 === 0) for (const x of ps) await x.evaluate(() => dispatchEvent(new Event('mousemove'))); await p.clock.runFor(5000); } };   // el reloj es el mismo para las dos ventanas
    await p.clock.runFor(7000); const t0 = await total(p); await pasar([p, q], 10); const t = await total(p) - t0; assert.ok(Math.abs(t - 600) <= 15, 'dos ventanas, 10 min: ' + t);
    await q.close(); const t1 = await total(p); await pasar([p], 2); assert.ok(Math.abs(await total(p) - t1 - 120) <= 15);
    await p.click('#gOut'); await p.waitForSelector('#gIn'); await pasar([p], 3); assert.equal(await total(p), 0);
    await p.evaluate(() => { __cuenta = { uid: 'u-beto', email: 'beto@x.cl', name: 'beto' }; }); await p.click('#gIn'); await dentro(p); assert.equal(await total(p), 0);
    assert.ok(nube('ana@x.cl').time.total >= 705);
    const r = docs['progreso/u-ana'].resumen.tiempo; assert.equal(Object.values(r.dias).reduce((a, b) => a + b), r.total); assert.ok(!('semana' in r));
  },
  async detalle() { // el panel lee resúmenes livianos y abre el avance completo de una persona
    const q = 'Escribe un test que inicie sesión';
    const est = { passed: { 1: true }, best: { 1: 1, 2: 0.4 }, seen: { 1: 4, 2: 1 }, studied: { 1: true }, att: {}, drafts: {}, time: { total: 3000, sec: { 1: 2400, 2: 600 }, days: {} } };
    docs['progreso/u-ana'] = { nombre: 'Ana', correo: 'ana@x.cl', foto: '', estado: JSON.stringify(est), resumen: { aprobadas: [1], mejor: { 1: 1, 2: 0.4 }, vistas: { 1: 4, 2: 1 }, fallas: {}, tiempo: { total: 3000, sec: { 1: 2400, 2: 600 }, dias: {} } }, reinicio: null, actualizado: { __t: Date.now() } };
    const p = await entrar(SUPER);
    const qs = await p.evaluate(() => { const z = SECTIONS[1].quiz; return [0, 1, z.findIndex(q => q.type === 'code')]; });
    est.att[2] = { seed: 1, qs, ans: { 0: { done: true, ok: true, tries: 1 }, 1: { done: true, ok: false, tries: 2, fails: 2 }, 2: { done: true, ok: false, tries: 3, fails: 3 } }, cur: 2, done: false, n: 1, u: 1 };
    const cq = await p.evaluate(i => SECTIONS[1].quiz[i].q, qs[2]);
    est.drafts['2-' + cq + '@ts'] = "import { test, expect } from '@playwright/test';\n\ntest('agregar', async ({ page }) => {\n  await page.goto('/inventario');\n});";
    docs['progreso/u-ana'].estado = JSON.stringify(est);
    await ir(p, '#equipo'); await p.waitForSelector('.tteam');
    await espera(() => docs['config/resumen']?.listo && docs['resumen/u-ana'], 'resúmenes creados');
    assert.ok(!(await p.$('.warnbox')), 'con reglas nuevas no hay aviso');
    await p.click('#teamRe'); await p.waitForSelector('.tteam');
    await p.click('.who >> text=Ana'); await p.waitForSelector('.stu-sec');
    const t = await p.locator('.team').innerText();
    assert.ok(/1 de 6 secciones aprobadas/.test(t) && /Aprobada/.test(t) && /En curso/.test(t) && /5 de 5\s*lecciones vistas/.test(t), t.slice(0, 400));
    assert.ok(/2 intentos de evaluación/.test(t) && /Ver su código/.test(await p.locator('.stu-att').last().innerHTML()), 'intentos y código');
    if (process.env.FOTOS) { await p.click('.stu-att summary'); await p.screenshot({ path: '/tmp/stu.png', fullPage: true }); }
    await p.click('#stuBack'); await p.waitForSelector('.tstat');
    assert.ok(/1 de \d+/.test(await p.locator('.tstat tbody tr').first().innerText()));
    if (process.env.FOTOS) await p.screenshot({ path: '/tmp/team.png', fullPage: true });
  },
  async grupos() { // el super admin crea grupos con color, los asigna y filtra; un admin los ve sin poder cambiarlos
    for (const [u, n] of [['u-ana', 'Ana'], ['u-bea', 'Bea'], ['u-ciro', 'Ciro']]) docs['progreso/' + u] = { nombre: n, correo: n.toLowerCase() + '@x.cl', foto: '', estado: '{}', resumen: { aprobadas: [], mejor: {}, vistas: {}, fallas: {} } };
    const p = await entrar(SUPER); await ir(p, '#equipo'); await p.waitForSelector('.tteam');
    assert.equal(await p.locator('.gbar').count(), 0, 'sin grupos no hay filtro');
    await p.fill('.gnew [type=text]', 'Grupo 1'); await p.click('[data-gadd]');
    await espera(() => docs['config/grupos']?.lista?.length === 1, 'grupo creado');
    await p.waitForSelector('.gsel');
    await p.fill('.gnew [type=text]', 'Grupo <b>2</b>'); await p.locator('.gnew [type=text]').press('Enter');
    await espera(() => docs['config/grupos']?.lista?.length === 2, 'segundo grupo');
    const [g1, g2] = docs['config/grupos'].lista;
    assert.ok(/^#[0-9a-f]{6}$/.test(g1.color) && g1.color !== g2.color, 'colores distintos por defecto');
    await p.waitForFunction(() => document.querySelectorAll('.gsel').length === 4 && document.querySelectorAll('.gsel option').length === 12);
    const fila = n => p.locator('.tteam tbody tr', { hasText: n });
    await fila('Ana').locator('.gsel').selectOption(g1.id); await espera(() => docs['config/grupos'].miembros['u-ana'] === g1.id, 'ana en g1');
    await p.waitForFunction(() => !document.querySelector('.gsel[disabled]'));
    await fila('Bea').locator('.gsel').selectOption(g1.id); await espera(() => docs['config/grupos'].miembros['u-bea'] === g1.id, 'bea en g1');
    await p.waitForFunction(() => !document.querySelector('.gsel[disabled]') && document.querySelectorAll('.tteam .ghead').length === 2 && document.querySelector('.ghead .gchip[data-solid]'));
    assert.equal((await p.locator('.gbar .gchip', { hasText: 'Grupo 1' }).innerText()).replace(/\s/g, ''), 'Grupo12');
    assert.ok((await p.locator('.gbar').innerHTML()).includes('&lt;b&gt;'), 'nombre escapado');
    await p.click('.gbar [data-gf="' + g1.id + '"]'); await p.waitForFunction(() => document.querySelectorAll('.tteam tbody tr:not(.ghead)').length === 2);
    await p.click('.gbar [data-gf="-"]'); await p.waitForFunction(() => document.querySelectorAll('.tteam tbody tr:not(.ghead)').length === 2);
    assert.match(await p.locator('.tteam tbody').innerText(), /Ciro/);
    await p.click('.gbar [data-gf="' + g2.id + '"]'); await p.waitForSelector('text=Nadie en este grupo.');
    await p.click('.gbar [data-gf=""]'); await p.waitForFunction(() => document.querySelectorAll('.tteam tbody tr:not(.ghead)').length === 4);
    // renombrar y cambiar color
    const li = p.locator(`.glist li[data-gid="${g1.id}"]`);
    await li.locator('[type=text]').fill('Mañana'); await li.locator('[type=color]').fill('#123456'); await li.locator('[data-gsave]').click();
    await espera(() => docs['config/grupos'].lista[0].nombre === 'Mañana' && docs['config/grupos'].lista[0].color === '#123456', 'renombrado');
    // borrar deja a sus personas sin grupo
    await p.waitForSelector(`.glist li[data-gid="${g1.id}"] [data-gdel]`);
    await p.click(`.glist li[data-gid="${g1.id}"] [data-gdel]`); await p.click(`.glist li[data-gid="${g1.id}"] [data-gdel]`);
    await espera(() => docs['config/grupos'].lista.length === 1 && !Object.keys(docs['config/grupos'].miembros).length, 'borrado');
    // un admin ve chips y filtro, pero no edita
    docs['config/grupos'].miembros['u-ciro'] = g2.id; docs['config/admins'] = { correos: ['eva@x.cl'] };
    const e = await entrar('eva@x.cl'); await ir(e, '#equipo'); await e.waitForSelector('.tteam .gchip');
    assert.deepEqual([await e.locator('.gsel').count(), await e.locator('.glist').count(), await e.locator('.gbar').count()], [0, 0, 1]);
  },
  async gruposCache() { // QA 23-dic: filtrar no vuelve a leer del servidor ni pierde los grupos sin conexión; sin nombres repetidos ni fechas del futuro
    docs['config/grupos'] = { lista: [{ id: 'g1', nombre: 'Uno', color: '#dc2626' }], miembros: { 'u-ana': 'g1' } };
    for (const n of ['ana', 'bea']) docs['progreso/u-' + n] = { nombre: n, correo: n + '@x.cl', foto: '', estado: '{}', resumen: { aprobadas: [] }, actualizado: { __t: n === 'bea' ? 4e12 : Date.now() } };
    docs['progreso/u-raro'] = { nombre: 'raro', correo: 'raro@x.cl', resumen: 'texto', actualizado: 'ayer' };
    const p = await entrar(SUPER, '#equipo'); await p.waitForSelector('.gbar');
    assert.ok(Array.isArray(docs['resumen/u-raro'].resumen.aprobadas), 'un documento malformado no impide crear los resúmenes');
    assert.equal(await p.locator('.tteam tr', { hasText: 'bea@x.cl' }).locator('.when').last().innerText(), '–');
    falla = 'offline'; await p.click('.gbar [data-gf="g1"]'); await p.waitForFunction(() => document.querySelectorAll('.tteam tbody tr:not(.ghead)').length === 1);
    assert.equal(await p.locator('.warnbox').count(), 0); await p.click('.gbar [data-gf=""]');
    await p.locator('.tteam tr', { hasText: 'bea@x.cl' }).locator('.gsel').selectOption('g1'); await p.waitForFunction(() => /Revisa tu conexión/.test(document.querySelector('#toast').textContent));
    assert.equal(await p.locator('.gbar .gchip').count(), 3, 'un guardado fallido conserva los grupos'); falla = null;
    await p.fill('.gnew [type=text]', 'uno'); await p.click('[data-gadd]'); await p.waitForFunction(() => /Ya hay un grupo/.test(document.querySelector('#toast').textContent)); assert.equal(docs['config/grupos'].lista.length, 1);
  },
  async claseGuiada() { // QA 23-dic: el paso se conserva al redibujar, hay un solo laboratorio y la presentación se cierra al salir de la página
    const p = await entrar(SUPER, '#clase-4'), paso = () => p.$$eval('[data-gd]', e => e.findIndex(x => x.classList.contains('on')));
    await p.click('[data-gd="3"]'); await L(p, 'js'); assert.equal(await paso(), 3); await p.evaluate(() => Curso.refresh()); assert.equal(await paso(), 3);
    await p.click('[data-lab="1"]'); await L(p, 'ts'); assert.ok(await p.isVisible('#clCard .ed-ta'), 'el ejercicio abierto sigue abierto'); assert.equal(await p.locator('#run').count(), 1);
    await p.click('[data-gd="2"]'); assert.deepEqual([await p.locator('#run').count(), await p.locator('#gdCard #run').count(), await p.locator('text=Abierto abajo').count()], [1, 1, 0]);
    await p.click('#clPres'); await p.waitForSelector('.pres'); await p.click('.pr-x'); assert.equal(await p.evaluate(() => document.activeElement.id), 'clPres');
    await p.click('#clPres'); await ir(p, '#seccion-1'); assert.equal(await p.locator('.pres').count(), 0); assert.ok(!await p.evaluate(() => document.body.classList.contains('presenting')));
  },
  async pistas() { // QA 23-dic: «Qué revisar» explica el error que de verdad ocurrió
    const p = await entrar(SUPER, '#clase-1'), T = b => `test('t', async ({ page }) => {\n  await page.goto('/login');\n  ${b}\n});`;
    await p.evaluate(() => { const e = Engine.execute, b = Engine.executeBdd; Engine.execute = (a, c, d, u) => e(a, c, d, u, { delay: 0 }); Engine.executeBdd = (a, c, d, u) => b(a, c, d, u, { delay: 0 }); });
    const pista = async code => { await p.fill('.ed-ta', code); await p.click('#run'); await p.waitForFunction(() => !document.querySelector('#run.busy') && document.querySelector('.rmsg')); return p.innerText('.why'); };
    assert.match(await pista(T("await expect(page.getByRole('heading')).toHaveText('Otro');")), /algo distinto/);
    assert.match(await pista(T("await expect(page.getByRole('button')).toBeDisabled();")), /estado que esperas/);
    assert.match(await pista(T("await page.getByRole('button', { name: 'Zzz' }).click();")), /no encontró/);
    assert.match(await pista(T("await page.getByLabel('Usuario').escribir('a');")), /método que no existe/);
    await ir(p, '#clase-6'); assert.match(await pista("Scenario: Login\n  Given que estoy en la página de login"), /Feature:/);
    assert.match(await pista("Feature: X\n\nScenario: Login\n  Given que vuelo a la luna"), /no tiene un step/);
  },
  async semana() { // R3-02: los últimos 7 días se suman al abrir el panel; valores falsos o antiguos no lo rompen
    const dia = n => new Date(Date.now() - n * 864e5).toLocaleDateString('en-CA', { timeZone: 'America/Santiago' }), fila = (n, tiempo, hace = 0) => { docs['progreso/' + n] = { nombre: n, correo: n + '@x.cl', foto: '', estado: '{}', resumen: { aprobadas: [], mejor: {}, vistas: {}, fallas: {}, tiempo }, reinicio: null, actualizado: { __t: Date.now() - hace * 864e5 } }; };
    fila('reciente', { total: 3600, sec: {}, dias: { [dia(0)]: 600, [dia(6)]: 300, [dia(7)]: 900 } }); fila('dejo', { total: 600, sec: {}, dias: { [dia(21)]: 600 } }, 21);
    fila('antigua', { total: 1200, sec: {}, semana: 1200 }, 1); fila('antiguadejo', { total: 1200, sec: {}, semana: 1200 }, 21);
    fila('enorme', { total: 9e15, sec: { 1: 9e15 }, dias: { [dia(0)]: 9e15, [dia(-300)]: 5000, x: 5 } }); fila('semanota', { total: 60, sec: {}, semana: 9e15 });
    fila('roto', { total: '<img src=x>', sec: 'x', dias: { [dia(0)]: '<img src=x>' } }); fila('lista', { total: -5, dias: [1, 2] }); fila('nada', null);
    const p = await entrar(SUPER, '#equipo'); await p.waitForSelector('.tteam');
    const v = Object.fromEntries(await p.evaluate(() => [...document.querySelectorAll('.tteam tbody tr')].map(r => [r.querySelector('.who').textContent, [...r.querySelectorAll('.when')].slice(0, 2).map(c => c.textContent)])));
    assert.deepEqual([v.reciente, v.dejo, v.antigua, v.antiguadejo, v.enorme, v.semanota], [['1 h 0 min', '15 min'], ['10 min', '–'], ['20 min', '20 min'], ['20 min', '–'], ['2000 h 0 min', '24 h 0 min'], ['1 min', '168 h 0 min']]);
    for (const k of ['roto', 'lista', 'nada']) assert.deepEqual(v[k], ['–', '–'], k);
  },
  async opciones() { // R3-01, R3-12: el menú cabe en la pantalla, se maneja con el teclado y reinicia solo con sesión
    for (const [correo, tams] of [['ana@x.cl', [[320, 640], [360, 740], [390, 844], [768, 1024], [740, 360], [1366, 768]]], [SUPER, [[320, 740], [390, 844], [600, 800], [768, 1024]]], [null, [[360, 740], [390, 844], [768, 1024]]]]) {
      const c = await navegador(correo), p = await abrir(c, '#referencia'); if (correo) { await p.click('#gIn'); await dentro(p); } else await p.waitForSelector('#gIn');
      for (const [width, height] of tams) {
        await p.setViewportSize({ width, height }); await p.click('#optBtn'); if (correo) await p.click('#resetMine');
        const r = await p.evaluate(() => { const l = document.querySelector('#optList').getBoundingClientRect(); return { izq: l.left, der: innerWidth - l.right, aba: innerHeight - l.bottom, tapado: [...document.querySelectorAll('#optList [role=menuitem]')].filter(b => { const x = b.getBoundingClientRect(); return [x.left + 4, x.right - 4].some(px => document.elementFromPoint(px, x.top + x.height / 2) !== b); }).map(b => b.id) }; });
        assert.ok(r.izq >= 0 && r.der >= 0 && (r.aba >= 0 || height < 480) && !r.tapado.length, `${correo} ${width}: ${JSON.stringify(r)}`); await p.keyboard.press('Escape');
      }
      if (!correo) { // sin sesión no se ofrece un reinicio que no ocurre
        await p.click('#optBtn'); assert.ok(await p.isDisabled('#resetMine')); assert.match(await p.innerText('#resetNote'), /Inicia sesión/);
      }
      await c.close();
    }
    const p = await entrar('ana@x.cl'), foco = () => p.evaluate(() => document.activeElement.id || document.activeElement.textContent); await p.click('#optBtn');
    const f = []; for (const k of ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'Home', 'End']) { await p.keyboard.press(k); f.push(await foco()); }
    assert.deepEqual(f, ['langMine', 'resetMine', 'Hoja de referencia', 'resetMine', 'Hoja de referencia', 'resetMine']);
    await p.keyboard.press('Tab'); assert.ok(await p.isHidden('#optList') && !['optBtn', 'resetMine'].includes(await foco()));
    await p.click('#optBtn'); await p.keyboard.press('Escape'); assert.deepEqual([await p.isHidden('#optList'), await foco()], [true, 'optBtn']);
    await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(() => Curso.toast('Modo administrador activado: todo abierto y con soluciones.')); const t = await p.locator('#toast').boundingBox(); assert.ok(t.width > 300 && t.x >= 0 && t.x + t.width <= 390, JSON.stringify(t));
  },
  async miReinicio() { // reiniciar mi avance: pide confirmar, llega a la nube y al otro equipo
    const A = await entrar('ana@x.cl', '#seccion-1'), B = await entrar('ana@x.cl'); await poner(A, { ...listo, passed: { 1: true }, best: { 1: 1 } }); await A.evaluate(() => { Curso.S.time = { total: 60, sec: {}, days: {} }; Curso.onSave(true); }); await guardada('ana@x.cl', s => s.passed[1]);
    await B.evaluate(() => Curso.onSave(true)); await B.reload(); await dentro(B); assert.ok((await S(B)).passed[1]);
    await A.click('#optBtn'); await A.click('#resetMine'); assert.match(await A.innerText('#resetNote'), /tiempo de estudio, en todos los equipos/); assert.ok((await S(A)).passed[1], 'un clic no borra');
    await A.keyboard.press('Escape'); await A.click('#optBtn'); assert.equal(await A.innerText('#resetMine'), 'Reiniciar mi avance'); await A.click('#resetMine'); await A.click('#resetMine');
    await guardada('ana@x.cl', s => s.resetSeen && !s.passed[1] && !s.time); await B.reload(); await dentro(B); assert.deepEqual((await S(B)).passed, {});
    await A.reload(); await dentro(A); assert.deepEqual((await S(A)).passed, {});
  },
  async teclas() { // R3-12: press con una letra escribe en el campo; Enter y Espacio siguen igual
    const p = await abrir(await navegador(null)), r = await p.evaluate(async () => {
      const out = {}, u = "page.getByLabel('Usuario')";
      for (const [k, a] of Object.entries({ teclado: `await ${u}.click(); await page.keyboard.press('a'); await page.keyboard.press('Space'); await page.keyboard.press('b'); await expect(${u}).toHaveValue('a b');`, localizador: `await ${u}.press('a'); await ${u}.press('Shift'); await expect(${u}).toHaveValue('a');`, enter: `await ${u}.press('Enter'); await expect(${u}).toHaveValue('');` })) {
        const d = document.body.appendChild(document.createElement('div')), x = await Engine.execute(`test('x', async ({ page }) => { await page.goto('/login'); ${a} });`, APPS.tienda, d, null, { delay: 0 }); d.remove(); out[k] = x.error || x.tests[0].error || 'ok';
      }
      return out;
    });
    assert.deepEqual(r, { teclado: 'ok', localizador: 'ok', enter: 'ok' });
  },
  async borradorOtroLenguaje() { // B-04: si solo hay código en el otro lenguaje se avisa y se puede abrir, sin perder nada
    const p = await entrar('gabi@x.cl'); await poner(p, listo); await enCodigo(p); const aviso = p.locator('#otherdraft');
    assert.equal(await aviso.isVisible(), false);
    await L(p, 'js'); await p.fill('.ed-ta', '// mi código JS'); assert.equal(await aviso.isVisible(), false);
    await L(p, 'ts'); assert.ok(/código guardado en JavaScript/.test(await aviso.innerText())); assert.ok(!(await p.inputValue('.ed-ta')).includes('mi código'));
    await aviso.locator('button').click();
    assert.equal(await p.inputValue('.ed-ta'), '// mi código JS'); assert.equal(await p.evaluate(() => Lang.get() + document.activeElement.className), 'jsed-ta'); assert.equal(await aviso.isVisible(), false);
    await L(p, 'ts'); await p.fill('.ed-ta', '// TS mío'); await L(p, 'js'); assert.equal(await aviso.isVisible(), false); await L(p, 'ts'); assert.equal(await aviso.isVisible(), false); assert.equal(await p.inputValue('.ed-ta'), '// TS mío');
    await p.click('#reset'); await p.click('#reset'); await L(p, 'js'); await L(p, 'ts'); assert.equal(await aviso.isVisible(), true);   // en TypeScript quedó el código inicial
    // en los ejercicios de varios archivos también, y un .feature sin tocar no cuenta
    await p.evaluate(() => Curso.setAdmin(true)); await enCodigo(p, 6); assert.equal(await aviso.isVisible(), false);
    await L(p, 'js'); await p.fill('.ed-ta', 'Feature: mío'); await L(p, 'ts'); assert.equal(await aviso.isVisible(), true);
  },
  async cambioLenguaje() { // B-08, B-10, B-11: foco, posición y respuestas sin comprobar
    const p = await entrar(SUPER);
    await ir(p, '#seccion-4'); await p.click('[data-l="1"]'); await p.evaluate(() => scrollTo(0, 260)); await p.locator('.langsw [data-lang=js]').evaluate(b => b.focus({ preventScroll: true })); await p.keyboard.press('Enter');
    assert.deepEqual(await p.evaluate(() => [document.activeElement.dataset.lang, scrollY, Lang.get()]), ['js', 260, 'js']); await L(p, 'ts');
    const pregunta = async (s, tipo, mas = () => true) => { await ir(p, '#evaluacion-' + s); if (await p.$('#qstart')) await p.click('#qstart'); const k = await p.evaluate(([s, t, m]) => Curso.S.att['a' + s].qs.findIndex(i => { const q = Lang.view(SECTIONS[s - 1]).quiz[i]; return q.type === t && (0, eval)(m)(q); }), [s, tipo, mas.toString()]); assert.ok(k >= 0, tipo); await p.click(`[data-q="${k}"]`); return k; };
    for (const t of ['mc', 'multi']) { await pregunta(3, t); await p.click('.opt >> nth=1'); const x = await p.getAttribute('.opt.sel', 'data-k'); await L(p, 'js'); assert.equal(await p.getAttribute('.opt.sel', 'data-k'), x); await p.reload(); assert.equal(await p.getAttribute('.opt.sel', 'data-k'), x); assert.ok(await p.isEnabled('#chk')); await L(p, 'ts'); }
    const k = await pregunta(5, 'bug', q => q._map && q._map.filter(x => x < 0).length > 1 && q.h.split(':')[1] > 1), marcadas = async () => (await p.waitForSelector('.bline'), p.$$eval('.bline.sel', e => e.map(x => +x.dataset.i)));
    const nuevas = await p.evaluate(k => { const q = Lang.view(SECTIONS[4]).quiz[Curso.S.att.a5.qs[k]]; return q._map.flatMap((x, i) => x < 0 ? [i] : []).slice(0, 2); }, k);
    for (const i of [...nuevas, 0]) await p.click(`.bline[data-i="${i}"]`);
    const antes = (await marcadas()).join(); assert.equal(antes.split(',').length, 3); await p.reload(); assert.equal((await marcadas()).join(), antes);
    await p.click('#chk'); assert.ok(/^Incorrecto/.test(await p.innerText('.fb'))); await p.reload(); assert.equal((await marcadas()).join(), antes);
  },
  async lenguajeRemoto() { // B-09: el lenguaje elegido en otra pestaña o equipo se ve al leer y no interrumpe a quien responde
    const c = await navegador('hugo@x.cl'), A = await abrir(c); await A.click('#gIn'); await dentro(A); await poner(A, listo);
    const B = await abrir(c), ve = p => p.getAttribute('.langsw [aria-pressed=true]', 'data-lang'); await dentro(B);
    await ir(A, '#seccion-1'); await L(B, 'js'); await espera(async () => await ve(A) === 'js', 'la lección cambia'); await L(B, 'ts'); await espera(async () => await ve(A) === 'ts', 'y vuelve');
    await enCodigo(A); await A.click('.ed-ta'); await A.keyboard.type('// hola '); const texto = await A.inputValue('.ed-ta');
    await L(B, 'js'); await A.waitForTimeout(250);
    assert.deepEqual([await ve(A), await A.inputValue('.ed-ta'), await A.evaluate(() => document.activeElement.className)], ['ts', texto, 'ed-ta']); assert.ok(/elegiste JavaScript/.test(await A.innerText('#toast')));
    await A.keyboard.type('x'); await A.waitForTimeout(100); assert.equal(await ve(A), 'ts');
    await L(A, 'ts'); assert.equal((await S(A)).lang, 'ts');   // pulsar el que ya se ve lo confirma
    await espera(async () => await ve(B) === 'ts', 'el otro lo recibe'); await L(B, 'js'); await A.waitForTimeout(100); await ir(A, '#seccion-1'); assert.equal(await ve(A), 'js');
    // otro equipo, a través de la nube
    await A.evaluate(() => save(true)); await guardada('hugo@x.cl', s => s.lang === 'js'); const D = await entrar('hugo@x.cl', '#seccion-1'); assert.equal(await ve(D), 'js');
    await L(A, 'ts'); await A.evaluate(() => save(true)); await guardada('hugo@x.cl', s => s.lang === 'ts'); await D.evaluate(() => { Curso.S.certName = 'Hugo'; Curso.S.certT = Date.now(); save(true); }); await espera(async () => await ve(D) === 'ts', 'el otro equipo lo muestra');
  },
  async avanzado() { // se abre solo con las 6 secciones aprobadas; el laboratorio terminado se guarda y se une entre equipos
    const p = await entrar('ana@x.cl', '#avanzado'), at = () => p.evaluate(() => location.hash);
    assert.equal(await at(), '#inicio'); await ir(p, '#avanzado-correos-practica'); assert.equal(await at(), '#inicio');
    assert.ok(await p.locator('.adv-home.lock').count() && !await p.locator('.adv-home a').count());
    await p.evaluate(() => { for (const s of SECTIONS) Curso.S.passed[s.id] = Curso.S.studied[s.id] = true; Curso.setAdmin(false); });
    await p.click('.adv-home a'); await p.waitForSelector('.adv-card'); assert.equal(await p.locator('.adv-card').count(), 6); await p.click('.adv-card[href="#avanzado-simular"]');
    for (let i = 0; i < 3; i++) await p.click('[data-go="1"]'); await p.click('.lnav a'); await p.waitForSelector('#advNext', { state: 'attached' });
    assert.ok(await p.locator('#advNext').isHidden() && !await p.locator('#sol').count());
    const corre = async code => { await p.fill('.ed-ta', code); await p.click('#run'); await p.waitForSelector('.rmsg', { timeout: 15000 }); return p.innerText('.rmsg'); };
    assert.match(await corre('const a = 1;'), /haz que el test pase/); assert.ok(!(await S(p)).adv);
    assert.match(await corre(await p.evaluate(() => Lang.view(AVANZADO.find(t => t.id === 'simular').lab).sol)), /Todo en orden/);
    assert.ok(await p.locator('#advNext').isVisible()); await guardada('ana@x.cl', x => x.adv?.simular && Object.keys(x.passed).length === 6);
    await ir(p, '#avanzado-ia-practica'); await p.click('#advFin'); await guardada('ana@x.cl', x => x.adv?.simular && x.adv?.ia);
    const otro = await entrar('ana@x.cl', '#avanzado'); await otro.waitForFunction(() => document.querySelectorAll('.adv-ok').length === 2);
    assert.deepEqual(await otro.evaluate(() => [Curso.mergeState({ adv: { ia: true } }, { adv: { correos: true } }).adv, Curso.cleanState({ adv: { otro: true, ia: 'si' } }).adv ?? null]), [{ ia: true, correos: true }, null]);
    const a = await entrar(SUPER, '#equipo'); await a.click('[data-who]:has-text("ana")'); await a.waitForSelector('.stu-sum'); assert.match(await a.innerText('.stu-sum'), /avanzado: 2 de 6/);
    await ir(a, '#avanzado-correos'); assert.equal(await a.locator('.lesson').count(), 1);
  },
  async textosLenguaje() { // B-01, B-05, B-06, B-07, B-14: cada modo muestra solo lo suyo
    const p = await entrar(SUPER); const main = () => p.innerText('#main');
    const lee = async () => { const o = {}; await ir(p, '#referencia'); o.ref = await main(); for (const [s, l] of [[4, 1], [6, 1], [6, 2], [6, 5]]) { await ir(p, '#seccion-' + s); await p.click(`[data-l="${l}"]`); o[s + '-' + l] = await main(); }
      await enCodigo(p); o.pestana = await p.innerText('.ed-bar'); await enCodigo(p, 6); o.notas = [];
      for (const b of await p.$$eval('.qdots button.cd', e => e.map(x => x.dataset.q))) { await p.click(`[data-q="${b}"]`); o.notas.push(await p.locator('.task .tsnote').count()); } return o; };
    const ts = await lee(); await L(p, 'js'); const js = await lee();
    assert.ok(/login\.spec\.ts/.test(ts.ref) && /constructor\(page: Page\)/.test(ts.ref) && /this: CustomWorld, p: string/.test(ts.ref));
    assert.ok(/login\.spec\.js/.test(js.ref) && /constructor\(page\)/.test(js.ref) && !/\.ts\b|CustomWorld,|: Page/.test(js.ref));
    assert.ok(/tsx\/cjs/.test(ts['6-1']) && /npm i -D .*tsx/.test(ts['6-1']) && !/ts-node/.test(ts['6-1'])); assert.ok(/npm i -D/.test(js['6-1']) && !/tsx|TypeScript/.test(js['6-1']));
    assert.ok(/Qué son los tipos/.test(ts['4-1']) && /Los tipos en el World/.test(ts['6-2'])); assert.ok(!/tipos/.test(js['4-1']) && !/tipos en el World/.test(js['6-2']));
    assert.ok(/\.spec\.ts/.test(ts['6-5']) && !/\.spec\.ts/.test(js['6-5']) && /\.spec\.js/.test(js['6-5']));
    assert.deepEqual([ts.pestana, js.pestana, ts.notas, js.notas], ['prueba.spec.ts', 'prueba.spec.js', [0, 0, 1], [0, 0, 0]]);
  }
});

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
