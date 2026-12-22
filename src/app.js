/* ===== Interfaz del curso ===== */
{
const PASS = 0.8;
const ADMIN_HASH = '55570dac';
const KEY = 'pw-curso-qa.v3';
const DRAW = 7, WAIT_MIN = 20;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const main = $('#main');

/* ---------- estado ---------- */
const blank = () => ({ seen: {}, studied: {}, best: {}, passed: {}, att: {}, drafts: {}, wait: {}, admin: false });
let S = blank();
function load(d) {
  if (d && d.S) S = Object.assign(blank(), d.S);
  else try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(blank(), JSON.parse(raw)); } catch {}
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} window.Curso?.onSave?.(); }
window.claude?.hot?.snapshot?.(() => ({ S }));

const sec = id => SECTIONS.find(s => s.id === id);
const unlocked = id => S.admin || id === 1 || !!S.passed[id - 1];
const studyDone = id => S.admin || !!S.studied[id];

/* ---------- resaltado de código ---------- */
const KW = new Set(['await', 'async', 'const', 'let', 'var', 'new', 'class', 'return', 'import', 'from', 'export', 'default', 'this', 'function', 'if', 'else', 'for', 'of', 'true', 'false', 'null', 'undefined', 'constructor']);
function hl(src) {
  let out = '', i = 0, prev = '';
  const E = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  while (i < src.length) {
    const c = src[i], rest = src.slice(i);
    let m;
    if (rest.startsWith('//')) { const j = src.indexOf('\n', i); const t = j < 0 ? rest : src.slice(i, j); out += `<span class="tc">${E(t)}</span>`; i += t.length; continue; }
    if (rest.startsWith('/*')) { const j = src.indexOf('*/', i + 2); const t = j < 0 ? rest : src.slice(i, j + 2); out += `<span class="tc">${E(t)}</span>`; i += t.length; continue; }
    if (c === "'" || c === '"' || c === '`') {
      let j = i + 1; while (j < src.length && src[j] !== c && src[j] !== '\n') { if (src[j] === '\\') j++; j++; }
      const t = src.slice(i, j + 1); out += `<span class="ts">${E(t)}</span>`; i += t.length; prev = 'x'; continue;
    }
    if (c === '/' && /[(,=:[!&|?{};]$|^$/.test(prev) && (m = rest.match(/^\/(?![*/])(?:\\.|[^/\n\\])+\/[gimsuy]*/))) { out += `<span class="ts">${E(m[0])}</span>`; i += m[0].length; prev = 'x'; continue; }
    if ((m = rest.match(/^[A-Za-z_$][\w$]*/))) {
      const w = m[0], after = src.slice(i + w.length);
      const cls = KW.has(w) ? 'tk' : /^\s*\(/.test(after) ? 'tf' : /^[A-Z]/.test(w) ? 'tt' : '';
      out += cls ? `<span class="${cls}">${w}</span>` : w; i += w.length; prev = 'x'; continue;
    }
    if ((m = rest.match(/^\d+/))) { out += `<span class="tn">${m[0]}</span>`; i += m[0].length; prev = 'x'; continue; }
    out += E(c); if (!/\s/.test(c)) prev = c; i++;
  }
  return out;
}
const GKW = /^(\s*)(# language:.*|#.*|@\S.*|(?:Característica|Caracteristica|Feature|Antecedentes|Background|Esquema del escenario|Scenario Outline|Escenario|Scenario|Ejemplos|Examples)\s*:|(?:Dado|Dada|Dados|Cuando|Entonces|Y|Pero|Given|When|Then|And|But)\b)(.*)$/;
function hlG(src) {
  const E = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const rest = t => E(t).replace(/"([^"\n]*)"/g, '<span class="ts">"$1"</span>').replace(/&lt;[\w ]+&gt;/g, m => `<span class="tt">${m}</span>`);
  return src.split('\n').map(line => {
    if (/^\s*\|/.test(line)) return E(line).replace(/\|/g, '<span class="tc">|</span>');
    const m = line.match(GKW); if (!m) return rest(line);
    if (m[2].startsWith('#') || m[2].startsWith('@')) return m[1] + `<span class="tc">${E(m[2] + m[3])}</span>`;
    return m[1] + `<span class="tk">${E(m[2])}</span>` + (m[2].endsWith(':') ? `<span class="tf">${E(m[3])}</span>` : rest(m[3]));
  }).join('\n');
}
function highlightAll(root) { $$('pre > code', root).forEach(c => { if (!c.dataset.hl) { c.innerHTML = c.classList.contains('gherkin') ? hlG(c.textContent) : hl(c.textContent); c.dataset.hl = 1; } }); }
const escH = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- utilidades ---------- */
function shuffle(n, seed) {
  const a = [...Array(n).keys()];
  let x = seed || 1;
  for (let i = n - 1; i > 0; i--) { x = (x * 9301 + 49297) % 233280; const j = Math.floor(x / 233280 * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 3200);
}
function newAttempt(id) {
  const quiz = sec(id).quiz, seed = (Date.now() % 100000) + 1;
  const theory = quiz.map((q, i) => i).filter(i => quiz[i].type !== 'code');
  const code = quiz.map((q, i) => i).filter(i => quiz[i].type === 'code');
  const pick = S.admin ? theory : shuffle(theory.length, seed).slice(0, sec(id).draw || DRAW).map(k => theory[k]).sort((x, y) => x - y);
  return { seed, qs: [...pick, ...code], ans: {}, cur: -1, done: false };
}
function attempt(id) {
  if (!S.att[id] || !S.att[id].qs) S.att[id] = newAttempt(id);
  return S.att[id];
}
function score(id) {
  const quiz = sec(id).quiz, a = attempt(id);
  const r = { th: 0, thN: 0, co: 0, coN: 0 };
  a.qs.forEach((qi, k) => { const code = quiz[qi].type === 'code', ok = !!a.ans[k]?.ok; if (code) { r.coN++; r.co += ok; } else { r.thN++; r.th += ok; } });
  r.need = Math.ceil(r.thN * PASS);
  r.pass = r.co === r.coN && r.th >= r.need;
  r.pct = (r.th + r.co) / (r.thN + r.coN);
  return r;
}
const waitLeft = () => 0;

/* ---------- navegación por hash ---------- */
function route() {
  const h = location.hash.slice(1) || 'inicio';
  let m;
  // en el sitio publicado, el curso exige iniciar sesión con Google; la portada y la hoja de referencia quedan libres
  if (/^(seccion|evaluacion|clase)-\d$|^certificado$|^equipo$/.test(h) && window.Curso.requireLogin && !window.Curso.user) return showGate(h);
  if ((m = h.match(/^seccion-(\d)$/))) return showStudy(+m[1]);
  if ((m = h.match(/^evaluacion-(\d)$/))) return showQuiz(+m[1]);
  if ((m = h.match(/^clase-(\d)$/))) return showClase(+m[1]);
  if (h === 'equipo') return showTeam();
  if (h === 'certificado') return showCert();
  if (h === 'referencia') return showRef();
  showHome();
}
addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });
window.Curso = {
  get S() { return S; },
  replace(next) { S = Object.assign(blank(), next); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} route(); },
  toast: m => toast(m),
  setAdmin(v) { S.admin = !!v; save(); route(); },
  live: null, setLive: null,
  onLive(v) {
    const prev = this.live; this.live = v;
    const h = location.hash;
    if (!v && prev && !S.admin && h === '#clase-' + prev.seccion) { go(unlocked(prev.seccion) ? 'seccion-' + prev.seccion : 'inicio'); toast('La clase terminó. ¡Buen trabajo!'); return; }
    if (v && !S.admin && (!prev || prev.seccion !== v.seccion)) toast(`Empezó la clase en vivo: práctico de la sección ${v.seccion}.`);
    if (/^#(clase|seccion|evaluacion)-/.test(h) && !document.querySelector('#run.busy')) route(); else drawLive();
  },
  onSave: null, fetchTeam: null, requireLogin: false, authKnown: false, user: null, signIn: null,
  refresh: () => route()
};
function showGate(h) {
  renderTop();
  const C = window.Curso;
  if (!C.authKnown) { main.innerHTML = `<section class="page gate"><p class="lead loading"><span class="spin" aria-hidden="true"></span>Revisando tu sesión…</p></section>`; return; }
  const m = h.match(/\d/), s = m && sec(+m[0]);
  main.innerHTML = `<section class="page gate"><div class="gate-card">
    <h1>Inicia sesión para entrar${s ? ` a «${escH(s.title)}»` : ' al curso'}</h1>
    <p class="lead">Tu avance se guarda en tu cuenta de Google: puedes cerrar el navegador o cambiar de computador y sigues donde quedaste.</p>
    <div class="gate-act"><button class="btn" id="gateIn">Iniciar sesión con Google</button><a class="btn ghost" href="#inicio">Volver a la portada</a></div>
    <p class="small">Solo usamos tu nombre, tu correo y tu avance en el curso.</p></div></section>`;
  const b = $('#gateIn');
  b.onclick = async () => {
    b.disabled = true; b.innerHTML = '<span class="spin" aria-hidden="true"></span>Conectando…';
    const ok = await C.signIn?.();
    if (!ok) { toast('Necesitas iniciar sesión para entrar al curso y guardar tu progreso.'); go('inicio'); }
  };
}
function go(h) { if (location.hash === '#' + h) route(); else location.hash = h; }

function drawLive() {
  const bar = $('#liveBar'), L = window.Curso?.live, s = L && sec(L.seccion);
  if (!bar) return;
  bar.hidden = !s; document.documentElement.style.setProperty('--toph', document.querySelector('.top').offsetHeight + 'px');
  if (!s) return;
  const here = location.hash === '#clase-' + s.id;
  bar.innerHTML = `<div class="live-in"><span class="live-dot" aria-hidden="true"></span><span><b>Clase en vivo</b> · Práctico de la sección ${s.id}: ${escH(s.title)}</span>` +
    (S.admin ? `<button class="btn ghost sm" id="liveEnd">Terminar la clase</button>` : here ? '' : `<a class="btn sm" href="#clase-${s.id}">Ir al práctico</a>`) + '</div>';
  const e = $('#liveEnd', bar);
  if (e) e.onclick = async () => { e.disabled = true; try { await window.Curso.setLive(false, s.id); } catch (er) { toast('No se pudo terminar la clase: revisa las reglas de Firestore.'); e.disabled = false; } };
}
function renderTop() {
  const done = SECTIONS.filter(s => S.passed[s.id]).length;
  $('#topProg').innerHTML = `<span class="bar"><i style="width:${done / SECTIONS.length * 100}%"></i></span><span class="tp-l">${done} de ${SECTIONS.length} secciones aprobadas</span><span class="tp-s" aria-hidden="true">${done}/${SECTIONS.length}</span>`;
  $('#adminBadge').hidden = !S.admin;
  $('#adminBadge').textContent = window.Curso?.role === 'super' ? 'Super admin' : 'Administrador';
  drawLive();
  window.Curso?.onTop?.();
}

/* ---------- inicio ---------- */
function rowStatus(s) {
  if (S.passed[s.id]) return { cls: 'ok', ico: '✓', txt: `Aprobada con ${Math.round(S.best[s.id] * 100)}%` };
  if (!unlocked(s.id)) return { cls: 'lock', ico: '', txt: `Se abre al aprobar la sección ${s.id - 1}` };
  if (S.best[s.id] !== undefined) return { cls: 'fail', ico: '✕', txt: waitLeft(s.id) > 0 ? `Reprobada. Podrás reintentar en ${Math.ceil(waitLeft(s.id) / 60000)} min` : 'Reprobada. Ya puedes reintentar' };
  if (studyDone(s.id) && !S.admin) return { cls: 'run', ico: '', txt: 'Estudio listo. Falta la evaluación' };
  return { cls: 'run', ico: '', txt: S.seen[s.id] ? `Estudiando: lección ${S.seen[s.id] + 1} de ${s.lessons.length}` : 'Disponible' };
}
function nextSection() { return SECTIONS.find(s => unlocked(s.id) && !S.passed[s.id]) || null; }
/* ---------- material para la clase en vivo (solo administrador) ---------- */
function showClase(id) {
  const s = sec(id), c = CLASE[id];
  const L = window.Curso.live, guest = !S.admin;
  if (!s || !c || (guest && L?.seccion !== id)) { toast(L ? 'La clase en vivo es de otra sección.' : 'El práctico se abre cuando el administrador inicia la clase.'); return go(L ? 'clase-' + L.seccion : 'inicio'); }
  renderTop();
  main.innerHTML = sectionHead(s, 'c') + `<section class="clase">
    ${guest ? `<p class="lead">Práctico de la clase en vivo. Conversen las preguntas y resuelvan los ejercicios en el laboratorio; no cuentan para tu evaluación.</p>`
      : `<p class="lead">${c.intro} Las preguntas y ejercicios son distintos a los de la evaluación.</p>
    ${window.Curso.setLive ? `<div class="live-ctl"><div><b>${L?.seccion === id ? 'La clase en vivo está activa' : 'Clase en vivo'}</b><p>${L?.seccion === id ? 'Tu equipo ve esta pestaña ahora, sin las respuestas sugeridas ni las soluciones.' : L ? `Ahora está activa la sección ${L.seccion}. Al activar esta, el equipo cambia a esta sección.` : 'Actívala y cada persona con sesión iniciada verá este práctico al instante, sin respuestas ni soluciones.'}</p></div>
      <button class="btn ${L?.seccion === id ? 'ghost' : ''}" id="liveTog">${L?.seccion === id ? 'Terminar la clase' : 'Activar para todo el equipo'}</button></div>` : `<p class="small">Para activar la clase en vivo para todo el equipo, abre el curso desde el sitio publicado con tu cuenta de Google.</p>`}`}
    <h2>Preguntas para conversar</h2>
    <ol class="cl-q">${c.preguntas.map(p => `<li><p>${p.q}</p>${guest ? '' : `<details><summary>Respuesta sugerida</summary><p>${p.g}</p></details>`}</li>`).join('')}</ol>
    <h2>Ejercicios para resolver juntos</h2>
    <div class="cl-ex">${c.ejercicios.map((e, i) => `<article class="cl-card"><h3>${i + 1}. ${e.t}</h3>${e.task}
      ${e.app ? `<button class="btn" data-lab="${i}">Abrir en el laboratorio</button>` : guest ? '<p class="small">Resuélvanlo en la pizarra con el grupo.</p>' : `<details><summary>Ver propuesta</summary><pre><code class="${/^Feature|Scenario/m.test(e.sol) ? 'gk' : ''}">${escH(e.sol)}</code></pre></details>`}</article>`).join('')}</div>
    <div id="clLab"></div></section>`;
  const lt = $('#liveTog');
  if (lt) lt.onclick = async () => {
    lt.disabled = true; lt.innerHTML = '<span class="spin" aria-hidden="true"></span>Guardando…';
    try { await window.Curso.setLive(L?.seccion !== id, id); toast(L?.seccion === id ? 'Terminaste la clase en vivo.' : 'Clase en vivo activada: tu equipo ya ve este práctico.'); }
    catch (er) { console.warn(er); toast('No se pudo cambiar: pega la regla nueva de Firestore.'); showClase(id); }
  };
  $$('.cl-ex pre code.gk').forEach(cd => { cd.innerHTML = hlG(cd.textContent); cd.closest('pre').dataset.hl = 1; });
  highlightAll(main);
  $$('[data-lab]').forEach(b => b.onclick = () => {
    const e = c.ejercicios[+b.dataset.lab], slot = $('#clLab');
    $$('[data-lab]').forEach(x => x.textContent = 'Abrir en el laboratorio');
    b.textContent = 'Abierto abajo';
    slot.innerHTML = `<div class="quiz wide"><div class="qcard" id="clCard"></div></div>`;
    const q = { type: 'code', q: 'Laboratorio de la clase: ' + e.t, task: e.task, app: e.app, start: e.start, sol: e.sol, reqs: [{ t: 'El test pasa y verifica un resultado con expect', f: (r, H) => H.code(r, /\bexpect\(/) }], hint: S.admin ? 'La propuesta completa está en «Ver solución».' : 'Pregúntale al instructor o resuélvanlo en conjunto.' };
    rCode($('#clCard'), q, {}, {}, () => {});
    highlightAll(slot);
    slot.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

/* ---------- certificado (se imprime o guarda como PDF desde el navegador) ---------- */
function showCert() {
  renderTop();
  const all = SECTIONS.every(s => S.passed[s.id]);
  if (!all && !S.admin) { main.innerHTML = `<section class="page"><p class="crumb"><a href="#inicio">‹ Inicio</a></p><h1>Certificado</h1><p class="lead">El certificado se desbloquea al aprobar las ${SECTIONS.length} secciones. Llevas ${SECTIONS.filter(s => S.passed[s.id]).length}.</p></section>`; return; }
  const name0 = window.Curso.user?.name || S.certName || '';
  const date = new Date().toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' });
  main.innerHTML = `<section class="page"><p class="crumb noprint"><a href="#inicio">‹ Inicio</a></p>
    <div class="noprint certbar"><label for="certName">Nombre en el certificado</label><input id="certName" value="${escH(name0)}" placeholder="Tu nombre completo" autocomplete="name"><button class="btn" id="certPdf">Descargar PDF</button></div>
    <p class="noprint small">En la ventana de impresión elige «Guardar como PDF». Para que se vea igual, activa «Gráficos de fondo».</p>
    <article class="cert" id="cert">
      <div class="cert-top"><svg width="34" height="34" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="certG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5ef2c6"/><stop offset=".5" stop-color="#6aa8ff"/><stop offset="1" stop-color="#b48cff"/></linearGradient></defs><path d="M15 6c-5 0-6 2.5-6 6v6c0 3-1.5 5-5 6 3.5 1 5 3 5 6v6c0 3.5 1 6 6 6M33 6c5 0 6 2.5 6 6v6c0 3 1.5 5 5 6-3.5 1-5 3-5 6v6c0 3.5-1 6-6 6" fill="none" stroke="url(#certG)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M19.5 16.5v15l12-7.5z" fill="#e0a800" stroke="#e0a800" stroke-width="2.5" stroke-linejoin="round"/></svg><span>PlayLabQA <small>by Seba</small></span></div>
      <p class="cert-k">Certificado de aprobación</p>
      <h1 class="cert-name" id="certOut">${escH(name0) || 'Tu nombre'}</h1>
      <p class="cert-txt">aprobó el curso <b>Automatización de pruebas con Playwright y Cucumber.js</b>, escribiendo y ejecutando tests en las ${SECTIONS.length} secciones del programa.</p>
      <ol class="cert-list">${SECTIONS.map(s => `<li><span>${escH(s.title)}</span><b>${Math.round((S.best[s.id] ?? 1) * 100)}%</b></li>`).join('')}</ol>
      <div class="cert-foot"><div><span class="cert-line"></span>Sebastián Orrego<small>Instructor</small></div><div><b>${date}</b><small>Fecha de emisión</small></div></div>
      <p class="cert-by">© 2026 Creado por Sebastián Orrego y Claude :)</p>
    </article></section>`;
  const inp = $('#certName'), out = $('#certOut');
  inp.oninput = () => { out.textContent = inp.value.trim() || 'Tu nombre'; S.certName = inp.value.trim(); save(); };
  $('#certPdf').onclick = () => { if (!inp.value.trim()) { inp.focus(); toast('Escribe tu nombre antes de descargar.'); return; } const t = document.title; document.title = 'Certificado Playwright - ' + inp.value.trim(); print(); document.title = t; };
}

/* ---------- hoja de referencia ---------- */
function showRef() {
  renderTop();
  const box = (t, rows) => `<section class="ref-box"><h2>${t}</h2><dl>${rows.map(([c, d]) => `<dt><code>${escH(c)}</code></dt><dd>${d}</dd>`).join('')}</dl></section>`;
  main.innerHTML = `<section class="page ref"><p class="crumb noprint"><a href="#inicio">‹ Inicio</a></p>
    <div class="ref-head"><h1>Hoja de referencia</h1><button class="btn noprint" id="refPdf">Descargar PDF</button></div>
    <p class="lead">Lo esencial de Playwright y Cucumber.js en una página. Tenla a mano mientras automatizas.</p>
    <div class="ref-grid">
    ${box('Comandos', [
      ['npm init playwright@latest', 'Crea un proyecto con Playwright Test'],
      ['npx playwright test', 'Ejecuta todos los tests'],
      ['npx playwright test login.spec.ts --ui', 'Un archivo, en modo UI paso a paso'],
      ['npx playwright test --headed', 'Muestra el navegador mientras corre'],
      ['npx playwright codegen URL', 'Graba acciones y sugiere localizadores'],
      ['npx playwright show-report', 'Abre el reporte HTML'],
      ['npx cucumber-js', 'Ejecuta los .feature (nuestra estructura)']])}
    ${box('Localizadores (en este orden)', [
      ["page.getByRole('button', { name: 'Ingresar' })", 'Rol + nombre accesible. La primera opción'],
      ["page.getByLabel('Usuario')", 'Campos de formulario por su etiqueta'],
      ["page.getByPlaceholder('Buscar')", 'Cuando no hay etiqueta'],
      ["page.getByText('Total: $12.990')", 'Texto visible que no es botón ni enlace'],
      ["page.getByTestId('total')", 'Atributo data-testid acordado con desarrollo'],
      ["page.locator('#id')", 'CSS o XPath: último recurso'],
      ["…filter({ hasText: 'Mochila' })", 'Acota una lista por su texto'],
      ["{ exact: true }", 'Coincidencia exacta del nombre o texto']])}
    ${box('Acciones', [
      ["await page.goto('/login')", 'Abre una página'],
      ['await loc.click()', 'Clic'],
      ["await loc.fill('texto')", 'Escribe en un campo (reemplaza)'],
      ["await loc.press('Enter')", 'Presiona una tecla'],
      ['await loc.check()', 'Marca casilla o radio'],
      ["await loc.selectOption('Chile')", 'Elige en un select'],
      ['await loc.hover()', 'Pasa el mouse']])}
    ${box('Aserciones (siempre con await)', [
      ['await expect(loc).toBeVisible()', 'Se ve'],
      ['await expect(loc).toBeHidden()', 'No se ve o no existe'],
      ["await expect(loc).toHaveText('…')", 'Texto completo'],
      ["await expect(loc).toContainText('…')", 'Contiene el texto'],
      ['await expect(loc).toHaveCount(2)', 'Cantidad de elementos'],
      ["await expect(loc).toHaveValue('…')", 'Valor de un campo'],
      ['await expect(loc).toBeChecked()', 'Casilla marcada'],
      ['await expect(loc).toBeDisabled()', 'Botón deshabilitado'],
      ['await expect(page).toHaveURL(/inventario/)', 'URL actual'],
      ['expect(loc).not.toBeVisible()', '.not invierte cualquier aserción']])}
    ${box('Estructura de un test', [
      ["test('nombre', async ({ page }) => { … })", 'Un caso de prueba'],
      ["test.describe('grupo', () => { … })", 'Agrupa tests'],
      ['test.beforeEach(async ({ page }) => { … })', 'Corre antes de cada test'],
      ["await test.step('paso', async () => { … })", 'Nombra un paso en el reporte'],
      ['class LoginPage { constructor(page) { … } }', 'Page Object: localizadores + acciones, sin expect']])}
    ${box('Gherkin (.feature)', [
      ['Feature: Carro de compras', 'El archivo describe una funcionalidad'],
      ['Background:', 'Pasos que se repiten antes de cada escenario'],
      ['Scenario: Eliminar un producto', 'Un caso de prueba'],
      ['Given / When / Then / And', 'Precondición, acción, resultado, continuación'],
      ['Scenario Outline: … "<usuario>"', 'Escenario con datos variables'],
      ['Examples: | usuario | clave |', 'Tabla con los datos del esquema']])}
    ${box('Steps y World (Cucumber.js)', [
      ["When('agrego {string} al carro', async function (p) { … })", 'Step: function, nunca =>'],
      ['{string} {int} {float} {word}', 'Parámetros de Cucumber'],
      ['this.page / this.login', 'El World: un objeto nuevo por escenario'],
      ['Before(async function () { … })', 'Abre navegador, página y pages'],
      ['After(async function () { … })', 'Cierra el navegador'],
      ['setWorldConstructor(CustomWorld)', 'Registra tu World']])}
    ${box('Errores frecuentes', [
      ['strict mode violation', 'El localizador encontró varios: usa filter, exact o un rol más preciso'],
      ['Timeout esperando…', 'No apareció: revisa el texto, el rol o si falta una acción antes'],
      ['Falta await', 'La acción no se esperó: agrega await'],
      ['Undefined step', 'La frase del feature no coincide con ningún step'],
      ['this es undefined', 'Usaste => en un step: cámbialo por function'],
      ['waitForTimeout(3000)', 'Evítalo: usa aserciones web-first que esperan solas']])}
    </div><p class="cert-by">© 2026 Creado por Sebastián Orrego y Claude :)</p></section>`;
  $('#refPdf').onclick = () => { const t = document.title; document.title = 'Hoja de referencia Playwright y Cucumber'; print(); document.title = t; };
}

/* ---------- panel del equipo (solo la cuenta administradora puede leerlo) ---------- */
async function showTeam() {
  renderTop();
  main.innerHTML = `<section class="team"><p class="crumb"><a href="#inicio">‹ Inicio</a></p><h1>Avance del equipo</h1><p class="lead loading"><span class="spin" aria-hidden="true"></span>Cargando el avance del equipo…</p></section>`;
  let rows, admins = [];
  try { rows = await window.Curso.fetchTeam(); admins = (await window.Curso.fetchAdmins?.()) || []; }
  catch { main.querySelector('.lead').textContent = 'Este panel solo está disponible para la cuenta administradora, con la sesión iniciada.'; return; }
  rows.sort((a, b) => (b.resumen?.aprobadas?.length || 0) - (a.resumen?.aprobadas?.length || 0) || (b.actualizado || 0) - (a.actualizado || 0));
  const fmtD = d => d ? d.toLocaleString('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '–';
  const cell = (r, s) => {
    const ok = r.resumen?.aprobadas?.includes(s.id), best = r.resumen?.mejor?.[s.id];
    return `<td class="${ok ? 'ok' : best !== undefined ? 'try' : ''}" title="${escH(s.title)}">${ok ? '✓' : best !== undefined ? Math.round(best * 100) + '%' : ''}</td>`;
  };
  const sup = window.Curso.role === 'super';
  const role = r => r.super ? '<span class="role sup">Super admin</span>' : admins.includes((r.correo || '').toLowerCase()) ? '<span class="role">Admin</span>' : '';
  rows.forEach(r => { r.super = window.Curso.isSuperEmail?.(r.correo); });
  const roleBtn = (r, i) => !sup || r.super || !r.correo ? '' : `<button class="linkbtn" data-role="${i}">${admins.includes(r.correo.toLowerCase()) ? 'Quitar admin' : 'Hacer admin'}</button>`;
  main.querySelector('.team').innerHTML = `<p class="crumb"><a href="#inicio">‹ Inicio</a></p><h1>Avance del equipo</h1>
    <p class="lead">${rows.length} ${rows.length === 1 ? 'persona ha' : 'personas han'} iniciado sesión. ✓ es sección aprobada; el porcentaje es su mejor intento sin aprobar.</p>
    <div class="team-act"><button class="btn" id="teamCsv">Descargar Excel</button></div>
    <div class="tscroll"><table class="cmp tteam"><thead><tr><th>Persona</th>${SECTIONS.map(s => `<th title="${escH(s.title)}">S${s.id}</th>`).join('')}${sup ? '<th title="Tiempo con el curso abierto y en uso">Tiempo total</th><th>Últimos 7 días</th>' : ''}<th>Última actividad</th><th><span class="sr">Acciones</span></th></tr></thead>
    <tbody>${rows.map((r, i) => `<tr><th><b>${escH(r.nombre || 'Sin nombre')}</b>${role(r)}<small>${escH(r.correo || '')}</small></th>${SECTIONS.map(s => cell(r, s)).join('')}${sup ? `<td class="when" title="${SECTIONS.map(s => `S${s.id}: ${fmtT(r.resumen?.tiempo?.sec?.[s.id])}`).join(' · ')}">${fmtT(r.resumen?.tiempo?.total)}</td><td class="when">${fmtT(r.resumen?.tiempo?.semana)}</td>` : ''}<td class="when">${fmtD(r.actualizado)}</td><td class="acts"><button class="linkbtn" data-reset="${i}">Reiniciar</button>${roleBtn(r, i)}</td></tr>`).join('') || `<tr><td colspan="${SECTIONS.length + (sup ? 5 : 3)}">Todavía nadie ha iniciado sesión.</td></tr>`}</tbody></table></div>
    <h2 class="team-h2">Preguntas que más falla el equipo</h2>
    ${hardest(rows)}`;
  $('#teamCsv').onclick = () => teamCsv(rows, sup);
  if (sup) main.querySelector('.team-act').insertAdjacentHTML('beforeend', '<p class="small">Como super admin puedes dar o quitar el rol de administrador. Un admin ve todas las secciones, las soluciones, este panel y la clase en vivo, pero no puede cambiar roles.</p>');
  $$('[data-role]').forEach(b => b.onclick = async () => {
    const r = rows[+b.dataset.role], mail = r.correo.toLowerCase(), on = !admins.includes(mail);
    b.disabled = true; b.innerHTML = '<span class="spin" aria-hidden="true"></span>Guardando…';
    try { await window.Curso.setAdmins(on ? [...admins, mail] : admins.filter(x => x !== mail)); toast(on ? `${r.nombre || mail} ahora es administrador.` : `${r.nombre || mail} ya no es administrador.`); showTeam(); }
    catch (e) { console.warn(e); b.disabled = false; b.textContent = 'No se pudo: pega las reglas nuevas'; }
  });
  $$('[data-reset]').forEach(b => b.onclick = async () => {
    const r = rows[+b.dataset.reset];
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = `¿Borrar todo el progreso de ${r.nombre || r.correo}? Confirmar`; return; }
    b.disabled = true; b.textContent = 'Reiniciando…';
    try { await window.Curso.resetUser(r.id); toast(`Se reinició el progreso de ${r.nombre || r.correo}.`); showTeam(); }
    catch (e) { b.textContent = 'No se pudo: actualiza las reglas de Firestore'; console.warn(e); }
  });
}
function qLabel(key) {
  const [sid, idx] = key.split(':').map(Number), q = sec(sid)?.quiz[idx];
  if (!q) return null;
  return { sid, type: q.type === 'code' ? (q.final ? 'Desafío final' : 'Test de código') : 'Teoría', text: q.q.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() };
}
function hardest(rows) {
  const agg = {};
  for (const r of rows) for (const [k, v] of Object.entries(r.resumen?.fallas || {})) {
    const a = (agg[k] ||= { people: 0, failed: 0, n: 0, f: 0 });
    a.people++; a.n += v.n || 0; a.f += v.f || 0; if (v.f) a.failed++;
  }
  const list = Object.entries(agg).filter(([k, a]) => a.f && qLabel(k)).sort((x, y) => y[1].failed - x[1].failed || y[1].f - x[1].f).slice(0, 10);
  if (!list.length) return '<p class="lead">Todavía no hay respuestas suficientes.</p>';
  return `<div class="tscroll"><table class="cmp thard"><thead><tr><th>Pregunta</th><th>Sección</th><th>Personas que fallaron</th><th>Intentos fallidos</th></tr></thead><tbody>${list.map(([k, a]) => { const l = qLabel(k); return `<tr><td><small>${l.type}</small>${escH(l.text)}</td><td>S${l.sid}</td><td>${a.failed} de ${a.people}</td><td>${a.f} de ${a.n}</td></tr>`; }).join('')}</tbody></table></div>`;
}
function teamCsv(rows, sup) {
  const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const head = ['Nombre', 'Correo', ...SECTIONS.map(s => `S${s.id} ${s.title}`), 'Secciones aprobadas', ...(sup ? ['Minutos totales', 'Minutos últimos 7 días'] : []), 'Última actividad'];
  const body = rows.map(r => [r.nombre, r.correo, ...SECTIONS.map(s => r.resumen?.aprobadas?.includes(s.id) ? 'Aprobada' : r.resumen?.mejor?.[s.id] !== undefined ? Math.round(r.resumen.mejor[s.id] * 100) + '%' : ''), r.resumen?.aprobadas?.length || 0, ...(sup ? [Math.round((r.resumen?.tiempo?.total || 0) / 60), Math.round((r.resumen?.tiempo?.semana || 0) / 60)] : []), r.actualizado ? r.actualizado.toLocaleString('es-CL') : '']);
  const csv = '\ufeff' + [head, ...body].map(l => l.map(q).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `avance-equipo-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function showHome() {
  renderTop();
  const nx = nextSection();
  const all = SECTIONS.every(s => S.passed[s.id]);
  const cta = all ? `<a class="btn" href="#certificado">Descargar tu certificado</a> <a class="btn ghost" href="#evaluacion-${SECTIONS.length}">Repasar la última evaluación</a>`
    : `<a class="btn" href="#seccion-${nx.id}">${S.seen[nx.id] !== undefined || S.best[nx.id] !== undefined ? 'Continuar' : 'Empezar'}: ${nx.title}</a>`;
  const okN = SECTIONS.filter(s => S.passed[s.id]).length;
  main.innerHTML = `
  <section class="hero">
    <div class="hero-copy">
      <h1>Automatiza tus casos de prueba con Playwright</h1>
      <p class="lede">Un curso práctico para QA funcional. Seis secciones: estudias un tema, lo demuestras escribiendo tests que se ejecutan aquí mismo y terminas automatizando un flujo completo con Cucumber.</p>
      <div class="hero-act">${cta}</div>
      ${all ? '<p class="done-msg">Completaste el curso. Ya puedes automatizar un flujo real de punta a punta.</p>' : ''}
    </div>
    <div class="runner" role="list" aria-label="Secciones del curso">
      <div class="runner-head"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><code>npx playwright test curso/</code></div>
      ${SECTIONS.map(s => { const st = rowStatus(s); const open = unlocked(s.id);
        return `<a role="listitem" class="rrow ${st.cls}" ${open ? `href="#seccion-${s.id}"` : 'aria-disabled="true"'}>
          <span class="ri" aria-hidden="true">${st.ico}</span>
          <span class="rn">${s.id}</span>
          <span class="rt"><b>${s.title}</b><small>${s.blurb}</small></span>
          <span class="rs">${st.txt}</span></a>`; }).join('')}
      <div class="runner-foot"><span>${okN} aprobadas</span><span>${SECTIONS.length - okN} pendientes</span><span>Aprobación: todos los tests + 80% teoría</span></div>
    </div>
  </section>
  <section class="how">
    <h2>Cómo funciona</h2>
    <ol class="steps">
      <li><b>Estudia</b><span>Lecciones breves con ejemplos de código. Una idea por pantalla.</span></li>
      <li><b>Demuéstralo</b><span>Entre tres y cinco tests por sección que escribes tú y se ejecutan de verdad, más preguntas de teoría sorteadas.</span></li>
      <li><b>Avanza</b><span>Para abrir la sección siguiente necesitas todos los tests funcionando, incluido el desafío final, y 80% en teoría. Si repruebas, el nuevo intento trae otras preguntas de teoría.</span></li>
    </ol>
  </section>`;
}

/* ---------- estudio ---------- */
function sectionHead(s, tab) {
  const qOpen = studyDone(s.id);
  return `<div class="shead">
    <a href="#inicio" class="back">Inicio</a>
    <h1><span class="snum">Sección ${s.id}</span>${s.title}</h1>
    <nav class="tabs" aria-label="Partes de la sección">
      <a href="#seccion-${s.id}" class="${tab === 'e' ? 'on' : ''}" ${tab === 'e' ? 'aria-current="page"' : ''}>Estudio</a>
      <a ${qOpen ? `href="#evaluacion-${s.id}"` : 'aria-disabled="true" title="Termina las lecciones para abrir la evaluación"'} class="${tab === 'q' ? 'on' : ''} ${qOpen ? '' : 'off'}">Evaluación${S.passed[s.id] ? ` <em>${Math.round(S.best[s.id] * 100)}%</em>` : ''}</a>
      ${(S.admin || window.Curso?.live?.seccion === s.id) && typeof CLASE !== 'undefined' && CLASE[s.id] ? `<a href="#clase-${s.id}" class="adm-tab ${tab === 'c' ? 'on' : ''}" ${tab === 'c' ? 'aria-current="page"' : ''}>Para la clase</a>` : ''}
    </nav></div>`;
}
let lessonIdx = {};
function showStudy(id) {
  const s = sec(id);
  if (!s || !unlocked(id)) { toast('Esa sección se abre al aprobar la anterior.'); return go('inicio'); }
  renderTop();
  let i = lessonIdx[id] ?? Math.min(S.seen[id] ?? 0, s.lessons.length - 1);
  const draw = () => {
    lessonIdx[id] = i;
    S.seen[id] = Math.max(S.seen[id] ?? 0, i);
    if (i === s.lessons.length - 1) S.studied[id] = true;
    save();
    const L = s.lessons[i], last = i === s.lessons.length - 1;
    main.innerHTML = sectionHead(s, 'e') + `
    <div class="study">
      <ol class="lrail">${s.lessons.map((l, k) => `<li><button class="${k === i ? 'on' : ''} ${k <= (S.seen[id] ?? 0) ? 'seen' : ''}" data-l="${k}" ${k > (S.seen[id] ?? 0) + 1 && !S.admin ? 'disabled' : ''}>${l.t}</button></li>`).join('')}</ol>
      <article class="lesson">
        <p class="lcount">Lección ${i + 1} de ${s.lessons.length}</p>
        <h2>${L.t}</h2>
        ${L.body}
        <div class="lnav">
          ${i > 0 ? `<button class="btn ghost" data-go="-1">Anterior</button>` : '<span></span>'}
          ${last ? `<a class="btn" href="#evaluacion-${id}">Ir a la evaluación</a>` : `<button class="btn" data-go="1">Siguiente lección</button>`}
        </div>
      </article>
    </div>`;
    highlightAll(main);
    renderTop();
  };
  main.onclick = e => {
    const b = e.target.closest('[data-go],[data-l]'); if (!b) return;
    i = b.dataset.l !== undefined ? +b.dataset.l : i + +b.dataset.go;
    draw(); $('.lesson h2')?.focus?.(); window.scrollTo({ top: 0 });
  };
  draw();
}

/* ---------- evaluación ---------- */
function showQuiz(id) {
  const s = sec(id);
  if (!s || !unlocked(id)) { toast('Esa sección se abre al aprobar la anterior.'); return go('inicio'); }
  if (!studyDone(id)) { toast('Primero termina las lecciones de esta sección.'); return go('seccion-' + id); }
  renderTop();
  const a = attempt(id);
  main.onclick = null;
  if (a.done) return showResult(id);
  if (a.cur < 0) {
    const th = a.qs.filter(i => s.quiz[i].type !== 'code').length, co = a.qs.length - th;
    main.innerHTML = sectionHead(s, 'q') + `
    <div class="qintro">
      <h2>Evaluación: ${s.title}</h2>
      <p>${a.qs.length} preguntas en dos partes:</p>
      <ul class="qtypes">
        <li><b>${th}</b> preguntas de teoría sorteadas de un banco: alternativas, completar código, ordenar y encontrar errores. Cada intento trae preguntas distintas.</li>
        <li><b>${co}</b> tests que escribes y se ejecutan contra la app de práctica. El último es el desafío final de la sección.</li>
      </ul>
      <p>Para aprobar necesitas <b>todos los tests funcionando</b> y al menos <b>${Math.ceil(th * PASS)} de ${th}</b> en teoría.</p>
      <p class="small">La teoría se responde una sola vez y, si te equivocas, no verás la respuesta correcta: vuelve a las lecciones. Los tests los puedes ejecutar todas las veces que quieras.</p>
      <button class="btn" id="qstart">Comenzar</button>
    </div>`;
    $('#qstart').onclick = () => { a.cur = 0; save(); showQuiz(id); };
    return;
  }
  drawQuestion(id);
}

function drawQuestion(id) {
  const s = sec(id), a = attempt(id), qi = a.cur, q = s.quiz[a.qs[qi]];
  const ans = a.ans[qi] || (a.ans[qi] = {});
  const answered = a.qs.filter((_, k) => a.ans[k]?.done).length;
  main.innerHTML = sectionHead(s, 'q') + `
  <div class="quiz ${q.type === 'code' ? 'wide' : ''}">
    <div class="qbar">
      <ol class="qdots" aria-label="Preguntas">${a.qs.map((x, k) => { const r = a.ans[k]; const c = !r?.done ? '' : r.ok ? 'ok' : 'bad'; const qq = s.quiz[x];
        const sep = qq.type === 'code' && (k === 0 || s.quiz[a.qs[k - 1]].type !== 'code') ? ' sep' : '';
        return `<li class="${sep}"><button class="${c} ${k === qi ? 'on' : ''} ${qq.type === 'code' ? 'cd' : ''} ${qq.final ? 'fin' : ''}" data-q="${k}" aria-label="Pregunta ${k + 1}${qq.final ? ', desafío final' : qq.type === 'code' ? ', test' : ''}${r?.done ? (r.ok ? ', correcta' : ', incorrecta') : ''}">${qq.final ? '★' : k + 1}</button></li>`; }).join('')}</ol>
      <span class="qcount">${answered} de ${a.qs.length} respondidas</span>
    </div>
    <div class="qcard" id="qcard"></div>
    <div class="qnav">
      ${qi > 0 ? '<button class="btn ghost" data-nav="-1">Anterior</button>' : '<span></span>'}
      ${qi < a.qs.length - 1 ? '<button class="btn ghost" data-nav="1">Siguiente</button>' : `<button class="btn" id="finish">Terminar evaluación</button>`}
    </div>
  </div>`;
  const card = $('#qcard');
  const R = { mc: rMC, multi: rMC, blanks: rBlanks, order: rOrder, bug: rBug, code: rCode }[q.type];
  R(card, q, ans, a, () => { track(id, a.qs[qi], q, ans); save(); refreshDots(id); });
  highlightAll(card);
  main.onclick = e => {
    const d = e.target.closest('[data-q],[data-nav]'); if (!d) return;
    a.cur = d.dataset.q !== undefined ? +d.dataset.q : a.cur + +d.dataset.nav; save(); drawQuestion(id); window.scrollTo({ top: 0 });
  };
  const fin = $('#finish');
  if (fin) fin.onclick = () => {
    const pend = a.qs.filter((_, k) => !a.ans[k]?.done).length;
    if (pend && !fin.dataset.sure) { fin.dataset.sure = 1; fin.textContent = `Hay ${pend} sin responder. Terminar igual`; return; }
    finish(id);
  };
}
/* cuántas veces se respondió cada pregunta y cuántas fue incorrecta (para el panel del equipo) */
function track(id, idx, q, ans) {
  const st = ((S.stats ||= {})[id + ':' + idx] ||= { n: 0, f: 0 });
  if (q.type === 'code') { if ((ans.tries || 0) > (ans._tr || 0)) { ans._tr = ans.tries; st.n++; if (!ans.last) st.f++; } }
  else if (ans.done && !ans._tr) { ans._tr = 1; st.n++; if (!ans.ok) st.f++; }
}
function refreshDots(id) {
  const a = attempt(id);
  $$('.qdots button').forEach(b => { const r = a.ans[+b.dataset.q]; b.classList.toggle('ok', !!(r?.done && r.ok)); b.classList.toggle('bad', !!(r?.done && !r.ok)); });
  $('.qcount').textContent = `${a.qs.filter((_, k) => a.ans[k]?.done).length} de ${a.qs.length} respondidas`;
}
const reveal = ok => ok || S.admin;
function feedback(ok, why, extra = '') {
  const txt = reveal(ok) ? why : 'La respuesta correcta no se muestra. Vuelve a las lecciones de esta sección: ahí está todo lo que necesitas.';
  return `<div class="fb ${ok ? 'ok' : 'bad'}" role="status"><b>${ok ? 'Correcto' : 'Incorrecto'}</b>${extra}<p>${txt}</p>${!ok && S.admin ? '<p class="small">Estás viendo la explicación porque eres administrador.</p>' : ''}</div>`;
}
const qhead = (q, sub) => `${q.final ? '<p class="finchip">Desafío final de la sección</p>' : ''}<h2 class="qq">${q.q}</h2>${sub ? `<p class="qsub">${sub}</p>` : ''}`;

/* --- alternativas (una o varias) --- */
function rMC(card, q, ans, a, changed) {
  const multi = q.type === 'multi';
  const order = shuffle(q.opts.length, a.seed + q.opts.length * 7 + q.q.length);
  const sel = new Set(ans.sel || []);
  const draw = () => {
    const done = ans.done;
    const right = done && reveal(ans.ok) ? rightSet(q, q.opts.length) : new Set();
    card.innerHTML = qhead(q, multi ? 'Marca todas las que correspondan.' : 'Elige una alternativa.') +
      (q.code ? `<pre><code>${escH(q.code)}</code></pre>` : '') +
      `<div class="opts" role="${multi ? 'group' : 'radiogroup'}">${order.map(k => {
        const st = done ? (right.has(k) && reveal(ans.ok) ? 'right' : sel.has(k) && !right.has(k) && reveal(ans.ok) ? 'wrong' : sel.has(k) && !ans.ok ? 'wrong' : sel.has(k) ? 'right' : '') : '';
        return `<button class="opt ${sel.has(k) ? 'sel' : ''} ${st} ${multi ? 'box' : 'radio'}" role="${multi ? 'checkbox' : 'radio'}" aria-checked="${sel.has(k)}" data-k="${k}" ${done ? 'disabled' : ''}><span class="mk" aria-hidden="true"></span><span>${/^(page|await|expect)/.test(q.opts[k]) ? `<code>${escH(q.opts[k])}</code>` : q.opts[k]}</span></button>`; }).join('')}</div>` +
      (done ? feedback(ans.ok, q.why) : `<button class="btn" id="chk" ${sel.size ? '' : 'disabled'}>Comprobar</button>`);
    highlightAll(card);
    $$('.opt', card).forEach(b => b.onclick = () => { const k = +b.dataset.k; if (multi) sel.has(k) ? sel.delete(k) : sel.add(k); else { sel.clear(); sel.add(k); } draw(); });
    const c = $('#chk', card);
    if (c) c.onclick = () => {
      ans.sel = [...sel]; ans.done = true;
      ans.ok = isRight(q, sel);
      changed(); draw();
    };
  };
  draw();
}

/* --- respuestas guardadas como hash: no se leen a simple vista en el HTML --- */
function cyrb53(str) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507); h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507); h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
const ansCount = q => q.a !== undefined ? [].concat(q.a).length : +q.h.split(':')[1];
function isRight(q, sel) {
  const arr = [...sel].sort((x, y) => x - y);
  if (q.a !== undefined) { const r = [].concat(q.a); return arr.length === r.length && r.every(x => arr.includes(x)); }
  const [salt, n, h] = q.h.split(':');
  return arr.length === +n && cyrb53(salt + '|' + arr.join(',')) === h;
}
function rightSet(q, total) {
  if (q.a !== undefined) return new Set([].concat(q.a));
  if (q._right) return q._right;
  const n = ansCount(q), pick = [];
  const walk = from => { if (pick.length === n) return isRight(q, pick); for (let i = from; i < total; i++) { pick.push(i); if (walk(i + 1)) return true; pick.pop(); } return false; };
  walk(0);
  return (q._right = new Set(pick));
}

/* --- completar código --- */
const normB = s => String(s).trim().replace(/["`]/g, "'").replace(/\s+/g, '');
function rBlanks(card, q, ans, a, changed) {
  const parts = q.code.split(/\[\[(.+?)\]\]/);
  const keys = parts.filter((_, i) => i % 2).map(k => k.split('|'));
  const vals = ans.vals || keys.map(() => '');
  const draw = () => {
    const done = ans.done;
    let bi = 0;
    const html = parts.map((p, i) => {
      if (i % 2 === 0) return q.lang === 'gherkin' ? hlG(p) : hl(p);
      const k = bi++, ok = keys[k].some(x => normB(x) === normB(vals[k]));
      const w = Math.max(...keys[k].map(x => x.length), vals[k].length, 3) + 1;
      return `<input class="blank ${done ? (ans.ok ? 'right' : reveal(false) ? (ok ? 'right' : 'wrong') : 'wrong') : ''}" data-b="${k}" value="${escH(vals[k])}" style="width:${w}ch" aria-label="Espacio ${k + 1}" autocomplete="off" autocapitalize="off" spellcheck="false" ${done ? 'disabled' : ''}>${done && !ok && S.admin ? `<span class="fix">${escH(keys[k][0])}</span>` : ''}`;
    }).join('');
    card.innerHTML = qhead(q, 'Escribe en cada espacio. Las mayúsculas importan.') + `<pre class="blanks"><code data-hl="1">${html}</code></pre>` +
      (done ? feedback(ans.ok, q.why) : `<button class="btn" id="chk">Comprobar</button>`);
    $$('.blank', card).forEach(inp => {
      inp.oninput = () => { vals[+inp.dataset.b] = inp.value; inp.style.width = Math.max(inp.value.length + 1, parseInt(inp.style.width)) + 'ch'; ans.vals = vals; save(); };
      inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const n = $(`.blank[data-b="${+inp.dataset.b + 1}"]`, card); n ? n.focus() : $('#chk', card)?.focus(); } };
    });
    const c = $('#chk', card);
    if (c) c.onclick = () => {
      if (vals.some(v => !v.trim()) && !c.dataset.sure) { c.dataset.sure = 1; c.textContent = 'Hay espacios vacíos. Comprobar igual'; return; }
      ans.vals = vals; ans.done = true; ans.ok = keys.every((k, i) => k.some(x => normB(x) === normB(vals[i])));
      changed(); draw();
    };
  };
  draw();
}

/* --- ordenar --- */
function rOrder(card, q, ans, a, changed) {
  const fixed = new Set(q.fixed || []);
  const movable = q.items.map((_, i) => i).filter(i => !fixed.has(i));
  let cur = ans.cur;
  if (!cur) {
    const sh = shuffle(movable.length, a.seed + q.items.length * 13);
    let mv = sh.map(i => movable[i]);
    if (mv.every((v, i) => v === movable[i])) mv = mv.reverse();
    cur = q.items.map((_, i) => fixed.has(i) ? i : null);
    let p = 0; cur = cur.map(v => v === null ? mv[p++] : v);
  }
  const isCode = q.lang === 'gherkin' || /[;{}()]/.test(q.items.join(''));
  let dragFrom = null;
  const draw = () => {
    const done = ans.done;
    card.innerHTML = qhead(q, 'Arrastra las líneas o usa las flechas. Las líneas grises están fijas.') +
      `<ol class="order ${isCode ? 'code' : ''}">${cur.map((k, i) => {
        const fx = fixed.has(k), g = x => ((q.same || []).find(g => g.includes(x)) || [x])[0], st = done && !fx ? (ans.ok ? 'right' : S.admin ? (g(k) === g(i) ? 'right' : 'wrong') : 'wrong') : '';
        return `<li class="${fx ? 'fixed' : ''} ${st}" data-i="${i}" ${fx || done ? '' : 'draggable="true"'}>
          ${fx || done ? '<span class="grip"></span>' : `<span class="grip" aria-hidden="true">⋮⋮</span>`}
          <span class="otext">${isCode ? `<code>${q.lang === 'gherkin' ? hlG(q.items[k]) : hl(q.items[k])}</code>` : q.items[k]}</span>
          ${fx || done ? '' : `<span class="obtn"><button data-mv="-1" data-i="${i}" aria-label="Subir">↑</button><button data-mv="1" data-i="${i}" aria-label="Bajar">↓</button></span>`}</li>`; }).join('')}</ol>` +
      (done ? feedback(ans.ok, q.why) : `<button class="btn" id="chk">Comprobar</button>`);
    const swapTo = (i, j) => {
      if (j < 0 || j >= cur.length || fixed.has(cur[i])) return;
      while (fixed.has(cur[j])) { j += j > i ? 1 : -1; if (j < 0 || j >= cur.length) return; }
      const [x] = cur.splice(i, 1); cur.splice(j, 0, x); ans.cur = cur; save(); draw();
      $(`.order li[data-i="${j}"] button[data-mv="${j > i ? 1 : -1}"]`, card)?.focus();
    };
    $$('[data-mv]', card).forEach(b => b.onclick = () => swapTo(+b.dataset.i, +b.dataset.i + +b.dataset.mv));
    $$('.order li[draggable]', card).forEach(li => {
      li.ondragstart = e => { dragFrom = +li.dataset.i; li.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', ''); } catch {} };
      li.ondragend = () => li.classList.remove('drag');
    });
    $$('.order li', card).forEach(li => {
      li.ondragover = e => { e.preventDefault(); li.classList.add('over'); };
      li.ondragleave = () => li.classList.remove('over');
      li.ondrop = e => { e.preventDefault(); const to = +li.dataset.i; if (dragFrom !== null && !fixed.has(cur[to])) { const [x] = cur.splice(dragFrom, 1); cur.splice(to, 0, x); ans.cur = cur; save(); } dragFrom = null; draw(); };
    });
    const c = $('#chk', card);
    if (c) c.onclick = () => { ans.cur = cur; ans.done = true; const grp = k => { const g = (q.same || []).find(g => g.includes(k)); return g ? g[0] : k; }; ans.ok = cur.every((k, i) => grp(k) === grp(i)); changed(); draw(); };
  };
  draw();
}

/* --- encontrar el error --- */
function rBug(card, q, ans, a, changed) {
  const multi = q.multi || ansCount(q) > 1;
  const sel = new Set(ans.sel || []);
  const draw = () => {
    const done = ans.done, right = done && reveal(ans.ok) ? rightSet(q, q.lines.length) : new Set();
    card.innerHTML = qhead(q, multi ? 'Haz clic en cada línea con problemas.' : 'Haz clic en la línea con el error.') +
      `<div class="bug" role="group">${q.lines.map((l, i) => {
        const st = done ? (reveal(ans.ok) ? (right.has(i) ? 'right' : sel.has(i) ? 'wrong' : '') : sel.has(i) ? 'wrong' : '') : '';
        return `<button class="bline ${sel.has(i) ? 'sel' : ''} ${st}" data-i="${i}" aria-pressed="${sel.has(i)}" ${done ? 'disabled' : ''}><span class="ln">${i + 1}</span><code>${q.lang === 'gherkin' ? hlG(l) : hl(l)}</code></button>`; }).join('')}</div>` +
      (done ? feedback(ans.ok, q.why) : `<button class="btn" id="chk" ${sel.size ? '' : 'disabled'}>Comprobar</button>`);
    $$('.bline', card).forEach(b => b.onclick = () => { const i = +b.dataset.i; if (multi) sel.has(i) ? sel.delete(i) : sel.add(i); else { sel.clear(); sel.add(i); } draw(); });
    const c = $('#chk', card);
    if (c) c.onclick = () => { ans.sel = [...sel]; ans.done = true; ans.ok = isRight(q, sel); changed(); draw(); };
  };
  draw();
}

/* --- laboratorio de código --- */
function rCode(card, q, ans, a, changed) {
  const sid = location.hash.match(/\d/)[0], key = sid + '-' + q.q;
  const multi = !!q.files;
  const fkey = n => key + '::' + n;
  const files = multi ? q.files.map(f => ({ name: f.name, code: S.drafts[fkey(f.name)] ?? f.start })) : null;
  let fi = 0;
  const code0 = multi ? files[0].code : (S.drafts[key] ?? q.start);
  card.innerHTML = qhead(q) + `
  <div class="lab">
    <div class="lab-l">
      ${q.ctx ? `<div class="ctx"><b>Contexto</b><p>${q.ctx}</p></div>` : ''}
      <div class="task">${q.task}</div>
      <div class="editor">
        <div class="ed-bar">${multi ? `<div class="ed-tabs" role="tablist" aria-label="Archivos del proyecto">${q.files.map((f, i) => `<button role="tab" class="ed-tab ${i ? '' : 'on'}" aria-selected="${!i}" data-f="${i}" title="${f.dir ? f.dir + '/' : ''}${f.name}">${f.name}</button>`).join('')}</div>` : '<span>prueba.spec.js</span>'}<span class="ed-keys">Ctrl + Enter para ejecutar</span></div>
        <div class="ed-body"><div class="gutter" aria-hidden="true"></div><div class="ed-wrap"><pre class="ed-hl" aria-hidden="true"><code></code></pre><textarea class="ed-ta" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Editor de código del test"></textarea></div></div>
      </div>
      <div class="lab-act">
        <button class="btn" id="run">${multi ? 'Ejecutar cucumber-js' : 'Ejecutar test'}</button>
        <button class="btn ghost" id="hint"></button>
        <button class="btn ghost" id="reset">Restaurar código inicial</button>
        ${S.admin ? '<button class="btn ghost adm" id="sol">Ver solución (administrador)</button>' : ''}
      </div>
      <div class="hintbox" id="hintbox" hidden>${q.hint}</div>
    </div>
    <div class="lab-r">
      <div class="browser" id="brw"><div class="b-bar"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="b-url" id="burl">about:blank</span><select class="b-route" id="broute" aria-label="Página de la app" hidden>${Object.keys(APPS[q.app].routes).map(r => `<option value="${r}">${Engine.BASE.replace('https://', '')}${r}</option>`).join('')}</select><button type="button" class="b-btn" id="bexp" aria-pressed="false" title="Navega la app y haz clic en un elemento para ver su localizador">Explorar</button><button type="button" class="b-btn b-run" id="brun" hidden>Ejecutar</button><button type="button" class="b-btn" id="bbig" aria-pressed="false">Ampliar</button></div><div class="b-insp" id="binsp" hidden></div><div class="vp" id="vp"><div class="app-blank">El navegador se abrirá cuando ejecutes el test</div></div><div class="b-step" id="bstep" hidden></div></div>
      <div class="out">
        <div class="out-h"><b>Resultado</b><span id="ostat"></span></div>
        <ol class="steps-log" id="olog"><li class="muted">Ejecuta el test para ver cada paso aquí.</li></ol>
        <div class="reqs"><b>Requisitos</b><ul id="reqs">${q.reqs.map(r => `<li>${r.t}</li>`).join('')}</ul></div>
      </div>
    </div>
  </div>
  ${ans.done ? feedback(ans.ok, ans.ok ? 'El test pasa y cumple todos los requisitos.' : 'El último intento no cumplió todos los requisitos. Puedes seguir intentando.') : ''}`;
  const ta = $('.ed-ta', card), pre = $('.ed-hl code', card), gut = $('.gutter', card), wrap = $('.ed-wrap', card);
  const sync = () => {
    const isG = multi && files[fi].name.endsWith('.feature');
    pre.innerHTML = (isG ? hlG(ta.value) : hl(ta.value)) + '\n'; pre.dataset.hl = 1;
    gut.innerHTML = ta.value.split('\n').map((_, i) => `<span>${i + 1}</span>`).join('');
    if (multi) { files[fi].code = ta.value; S.drafts[fkey(files[fi].name)] = ta.value; } else S.drafts[key] = ta.value;
    save();
  };
  const openFile = i => {
    fi = i; ta.value = files[i].code; sync(); ta.scrollTop = 0; ta.onscroll();
    $$('.ed-tab', card).forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', k === i); });
    ta.setAttribute('aria-label', 'Editor del archivo ' + files[i].name);
  };
  ta.value = code0; sync();
  ta.oninput = sync;
  ta.onscroll = () => { $('.ed-hl', card).scrollTop = ta.scrollTop; $('.ed-hl', card).scrollLeft = ta.scrollLeft; gut.scrollTop = ta.scrollTop; };
  ta.onkeydown = e => {
    const v = ta.value, s0 = ta.selectionStart, s1 = ta.selectionEnd;
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); return run(); }
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); ta.setRangeText('  ', s0, s1, 'end'); return sync(); }
    if (e.key === 'Enter' && multi && files[fi].name.endsWith('.feature')) {
      const ls = v.lastIndexOf('\n', s0 - 1) + 1, ln = v.slice(ls, s0), ind = ln.match(/^\s*/)[0];
      const extra = /:\s*$/.test(ln) ? '  ' : '';
      e.preventDefault(); ta.setRangeText('\n' + ind + extra, s0, s1, 'end'); return sync();
    }
    if (e.key === 'Enter') {
      const ls = v.lastIndexOf('\n', s0 - 1) + 1, ind = v.slice(ls, s0).match(/^\s*/)[0];
      const extra = /[{(\[]\s*$/.test(v.slice(ls, s0)) ? '  ' : '';
      e.preventDefault(); ta.setRangeText('\n' + ind + extra, s0, s1, 'end'); return sync();
    }
    const pairs = { '(': ')', '{': '}', '[': ']' };
    if (pairs[e.key] && s0 === s1) { e.preventDefault(); ta.setRangeText(e.key + pairs[e.key], s0, s1, 'start'); ta.selectionStart = ta.selectionEnd = s0 + 1; return sync(); }
    if (/^[)\]}]$/.test(e.key) && v[s0] === e.key && s0 === s1) { e.preventDefault(); ta.selectionStart = ta.selectionEnd = s0 + 1; }
  };
  if (multi) $$('.ed-tab', card).forEach(b => b.onclick = () => openFile(+b.dataset.f));
  const HINT_AFTER = 2;
  const drawHint = () => {
    const b = $('#hint', card), left = HINT_AFTER - (ans.fails || 0);
    const open = S.admin || left <= 0 || ans.ok;
    b.disabled = !open;
    b.textContent = open ? ($('#hintbox', card).hidden ? 'Ver pista' : 'Ocultar pista') : `Pista disponible tras ${left} ${left === 1 ? 'intento fallido más' : 'intentos fallidos'}`;
  };
  $('#hint', card).onclick = () => { const h = $('#hintbox', card); h.hidden = !h.hidden; drawHint(); };
  drawHint();
  $('#reset', card).onclick = e => {
    const b = e.currentTarget;
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Se borrará tu código. Confirmar'; return; }
    if (multi) { files.forEach(f => { f.code = q.files.find(x => x.name === f.name).start; S.drafts[fkey(f.name)] = f.code; }); openFile(fi); }
    else { ta.value = q.start; sync(); }
    b.dataset.sure = ''; b.textContent = 'Restaurar código inicial';
  };
  if ($('#sol', card)) $('#sol', card).onclick = () => {
    if (multi) { files.forEach(f => { f.code = q.files.find(x => x.name === f.name).sol; S.drafts[fkey(f.name)] = f.code; }); openFile(fi); }
    else { ta.value = q.sol; sync(); }
  };

  const olog = $('#olog', card), ostat = $('#ostat', card), vp = $('#vp', card), burl = $('#burl', card);
  const ico = { pending: '', running: '', ok: '✓', fail: '✕', lost: '!' };
  const ui = {
    step(e) {
      const li = document.createElement('li'); e._li = li; ui.update(e);
      olog.appendChild(li); olog.scrollTop = olog.scrollHeight;
    },
    update(e) {
      if (!e._li) return;
      const bs = $('#bstep', brw); bs.textContent = e.desc; bs.className = 'b-step st-' + e.status; bs.hidden = !big;
      e._li.className = 'st-' + e.status + (e.type === 'gstep' ? ' gst' : multi ? ' sub' : '');
      e._li.innerHTML = `<span class="si">${ico[e.status] || ''}</span><code>${escH(e.desc)}</code>${e.waited >= 300 ? `<small>esperó ${(e.waited / 1000).toFixed(1)} s</small>` : ''}${e.error ? `<pre class="err">${escH(e.error)}</pre>` : ''}${e.status === 'lost' ? '<pre class="err">Sin await: esta acción no se esperó</pre>' : ''}`;
    },
    url(u) { burl.textContent = u; },
    testStart(t) { const li = document.createElement('li'); li.className = 'tst'; li.textContent = t; olog.appendChild(li); },
    testEnd(tr) {
      if (!tr.ok && tr.error && !tr.entries.some(e => e.status === 'fail')) { const li = document.createElement('li'); li.className = 'st-fail'; li.innerHTML = `<span class="si">✕</span><pre class="err">${escH(tr.error)}</pre>`; olog.appendChild(li); }
    }
  };
  /* --- navegador: ampliar y explorar --- */
  const brw = $('#brw', card), bbig = $('#bbig', card), bexp = $('#bexp', card), broute = $('#broute', card), binsp = $('#binsp', card);
  let big = false, exploring = false, host = null, hov = null, picked = null, ph = null, shade = null;
  const setBig = on => {
    big = on; brw.classList.toggle('big', on); document.body.classList.toggle('b-open', on);
    bbig.textContent = on ? 'Reducir' : 'Ampliar'; bbig.setAttribute('aria-pressed', on);
    $('#brun', brw).hidden = !on; $('#bstep', brw).hidden = !on || !$('#bstep', brw).textContent;
    // se mueve al body para que ningún contenedor animado limite la vista ampliada
    if (on) {
      ph = document.createComment('browser'); brw.before(ph);
      shade = document.createElement('div'); shade.className = 'b-shade'; shade.onclick = () => setBig(false);
      document.body.append(shade, brw); bbig.focus();
    } else if (ph) { ph.replaceWith(brw); shade?.remove(); ph = shade = null; }
  };
  bbig.onclick = () => setBig(!big);
  $('#brun', brw).onclick = () => run();
  const onEsc = e => { if (e.key === 'Escape' && big) setBig(false); };
  window.addEventListener('hashchange', () => { if (big) setBig(false); });
  document.addEventListener('keydown', onEsc);
  const clearMarks = () => $$('.pw-hover,.pw-pick', vp).forEach(x => x.classList.remove('pw-hover', 'pw-pick'));
  const showPick = el => {
    picked = el; clearMarks(); el.classList.add('pw-pick');
    const sug = Engine.suggest(el, vp);
    const actionable = /^(BUTTON|A)$/.test(el.tagName) || el.type === 'checkbox' || el.type === 'radio' || el.type === 'submit';
    binsp.hidden = false;
    binsp.innerHTML = sug.length ? `<ul>${sug.map((x, i) => `<li><code>${escH(x.code)}</code><span class="${x.count === 1 ? 'one' : 'many'}">${x.count === 1 ? 'único' : x.count + ' coincidencias'}</span><button type="button" class="b-btn" data-copy="${i}">Copiar</button></li>`).join('')}</ul>`
      : '<p>Este elemento no tiene un localizador recomendado. Prueba con su contenedor o con un elemento cercano.</p>';
    binsp.insertAdjacentHTML('beforeend', `<div class="b-insp-act">${actionable ? '<button type="button" class="b-btn" id="bact">Hacer clic en el elemento</button>' : ''}<span>${/^(INPUT|TEXTAREA)$/.test(el.tagName) && !/checkbox|radio|submit/.test(el.type) ? 'Puedes escribir en el campo.' : 'Haz clic en otro elemento para ver su localizador.'}</span></div>`);
    $$('[data-copy]', binsp).forEach(b => b.onclick = async () => {
      const t = sug[+b.dataset.copy].code;
      try { await navigator.clipboard.writeText(t); b.textContent = 'Copiado'; }
      catch { const r = document.createRange(); r.selectNodeContents(b.previousElementSibling.previousElementSibling); getSelection().removeAllRanges(); getSelection().addRange(r); b.textContent = 'Seleccionado'; }
      setTimeout(() => b.textContent = 'Copiar', 1400);
    });
    const ba = $('#bact', binsp);
    if (ba) ba.onclick = () => { host.click(picked); binsp.hidden = true; clearMarks(); };
  };
  const setExplore = on => {
    exploring = on; vp.classList.toggle('exploring', on); bexp.setAttribute('aria-pressed', on);
    bexp.textContent = on ? 'Salir de explorar' : 'Explorar';
    broute.hidden = !on; burl.hidden = on; binsp.hidden = true; clearMarks();
    if (on) {
      const cur = (burl.textContent.match(/^https?:\/\/[^/]+(\/[^?#]*)/) || [])[1];
      host = Engine.explore(APPS[q.app], vp, u => { burl.textContent = u; const p = u.replace(Engine.BASE, ''); if (broute.querySelector(`option[value="${p}"]`)) broute.value = p; }, cur);
    } else host = null;
  };
  bexp.onclick = () => { if (!busy) setExplore(!exploring); };
  broute.onchange = () => { host?.go(broute.value); binsp.hidden = true; };
  vp.addEventListener('mouseover', e => { if (!exploring || e.target === vp) return; const t = Engine.pickTarget(e.target, vp); if (hov !== t) { hov?.classList.remove('pw-hover'); hov = t; if (t !== picked) t.classList.add('pw-hover'); } });
  vp.addEventListener('mouseleave', () => { hov?.classList.remove('pw-hover'); hov = null; });
  vp.addEventListener('click', e => {
    if (!exploring) return;
    if (e.target.closest('a,button,label') || e.target.type === 'checkbox' || e.target.type === 'radio') e.preventDefault();
    if (e.target === vp) return;
    showPick(Engine.pickTarget(e.target, vp));
  });
  vp.addEventListener('input', e => { if (exploring) host?.input(e.target); });
  vp.addEventListener('change', e => { if (exploring) host?.change(e.target); });
  vp.addEventListener('keydown', e => { if (exploring && e.key === 'Enter') { e.preventDefault(); host?.press(e.target, 'Enter'); } });
  vp.addEventListener('submit', e => e.preventDefault(), true);

  let busy = false;
  async function run() {
    if (busy) return; busy = true;
    if (exploring) setExplore(false);
    bexp.disabled = true; $('#brun', brw).disabled = true;
    const btn = $('#run', card); btn.disabled = true; btn.classList.add('busy'); btn.innerHTML = '<span class="spin" aria-hidden="true"></span>Ejecutando…';
    olog.innerHTML = ''; ostat.textContent = ''; ostat.className = '';
    $$('#reqs li', card).forEach(li => li.className = '');
    let res;
    try { res = multi ? await Engine.executeBdd(files.map(f => ({ name: f.name, code: f.code })), APPS[q.app], vp, ui, { delay: 170 })
                      : await Engine.execute(ta.value, APPS[q.app], vp, ui, { delay: 170 }); }
    catch (e) { res = { code: ta.value, tests: [], error: e.message }; }
    if (res.error) { const li = document.createElement('li'); li.className = 'st-fail'; li.innerHTML = `<span class="si">✕</span><pre class="err">${escH(res.error)}</pre>`; olog.appendChild(li); }
    const passed = Engine.H.allOk(res);
    let allReq = passed;
    $$('#reqs li', card).forEach((li, i) => {
      let ok = false; try { ok = passed && !!q.reqs[i].f(res, Engine.H, q); } catch { ok = false; }
      li.className = ok ? 'ok' : 'bad'; if (!ok) allReq = false;
    });
    const nT = res.tests.length, nOk = res.tests.filter(t => t.ok).length;
    const unit = multi ? ['escenario', 'escenarios'] : ['test', 'tests'];
    ostat.textContent = res.error ? 'No se pudo ejecutar' : `${nOk} de ${nT} ${nT === 1 ? unit[0] : unit[1]} pasaron`;
    ostat.className = passed ? 'ok' : 'bad';
    if (!passed) $$('#reqs li', card).forEach(li => li.className = 'wait');
    const box = $('.reqs', card);
    box.querySelector('.rmsg')?.remove();
    box.insertAdjacentHTML('beforeend', allReq ? '<p class="rmsg ok">Todo en orden: el test pasa y cumple los requisitos.</p>'
      : passed ? '<p class="rmsg bad">El test pasa, pero no cumple todos los requisitos de la tarea.</p>'
      : '<p class="rmsg bad">Primero haz que el test pase. Lee el error en rojo: dice qué esperaba Playwright y qué encontró.</p>');
    ans.done = true; ans.ok = ans.ok || allReq; ans.tries = (ans.tries || 0) + 1; ans.last = allReq;
    if (!allReq) ans.fails = (ans.fails || 0) + 1;
    const hadHint = !$('#hint', card).disabled; drawHint();
    if (!hadHint && !$('#hint', card).disabled) toast('Se desbloqueó la pista de este ejercicio.');
    changed();
    btn.disabled = false; btn.classList.remove('busy'); btn.textContent = multi ? 'Ejecutar cucumber-js' : 'Ejecutar test'; busy = false; bexp.disabled = false; $('#brun', brw).disabled = false;
  }
  $('#run', card).onclick = run;
}

/* ---------- resultado ---------- */
let waitTimer = null;
function finish(id) {
  const a = attempt(id), r = score(id);
  a.done = true;
  S.best[id] = Math.max(S.best[id] ?? 0, r.pct);
  if (r.pass) S.passed[id] = true;
  save(); showResult(id, true);
}
function showResult(id, fresh) {
  const s = sec(id), a = attempt(id), r = score(id), ok = r.pass, pct = Math.round(r.pct * 100);
  const nx = sec(id + 1);
  const why = [];
  if (r.co < r.coN) why.push(`te faltan ${r.coN - r.co} de ${r.coN} tests por hacer funcionar`);
  if (r.th < r.need) why.push(`en teoría tuviste ${r.th} de ${r.thN} y necesitas ${r.need}`);
  main.innerHTML = sectionHead(s, 'q') + `
  <div class="result ${ok ? 'ok' : 'bad'}">
    <div class="rscore"><span class="big">${pct}%</span><span>Tests: ${r.co} de ${r.coN}</span><span>Teoría: ${r.th} de ${r.thN}</span></div>
    <div class="rtext">
      <h2>${ok ? (nx ? `Aprobaste. Se abrió «${nx.title}»` : 'Aprobaste la última sección') : 'Todavía no apruebas esta sección'}</h2>
      <p>${ok ? (nx ? 'Tu progreso quedó guardado en este navegador.' : 'Terminaste el curso completo. Ahora practica automatizando un caso real de tu trabajo.') : `Para aprobar necesitas todos los tests funcionando y ${r.need} de ${r.thN} en teoría: ${why.join(' y ')}. Repasa las lecciones; el próximo intento traerá otras preguntas de teoría y tus tests quedan guardados, aunque hay que volver a ejecutarlos.`}</p>
      <div class="ract">
        ${ok && nx ? `<a class="btn" href="#seccion-${nx.id}">Ir a la sección ${nx.id}</a>` : ''}
        ${ok && SECTIONS.every(x => S.passed[x.id]) ? '<a class="btn" href="#certificado">Descargar tu certificado</a>' : ''}
        ${!ok ? `<a class="btn ghost" href="#seccion-${id}">Repasar lecciones</a>` : ''}
        <button class="btn ${ok ? 'ghost' : ''}" id="retry">Repetir evaluación</button>
      </div>
      <p class="small" id="waitMsg" hidden></p>
    </div>
  </div>
  <ol class="rlist">${a.qs.map((qi, k) => { const q = s.quiz[qi], good = a.ans[k]?.ok; return `<li class="${good ? 'ok' : 'bad'}"><span class="si">${good ? '✓' : '✕'}</span>${q.final ? 'Desafío final: ' : q.type === 'code' ? 'Test: ' : ''}${q.q.replace(/<[^>]+>/g, '')}</li>`; }).join('')}</ol>`;
  const btn = $('#retry'), msg = $('#waitMsg');
  clearInterval(waitTimer);
  const tick = () => {
    const left = waitLeft(id);
    if (!document.body.contains(btn)) return clearInterval(waitTimer);
    btn.disabled = left > 0;
    msg.hidden = left <= 0;
    if (left > 0) { const m = Math.floor(left / 60000), sgs = Math.floor(left / 1000) % 60; msg.textContent = `Podrás reintentar en ${m}:${String(sgs).padStart(2, '0')}. Mientras tanto, repasa las lecciones.`; }
    else clearInterval(waitTimer);
  };
  tick(); waitTimer = setInterval(tick, 1000);
  btn.onclick = () => {
    if (waitLeft(id) > 0) return;
    S.att[id] = newAttempt(id); S.att[id].cur = 0;
    save(); showQuiz(id);
  };
  renderTop();
  if (fresh && ok) $('.result').classList.add('pop');
}

/* ---------- acceso administrador ---------- */
function fnv(s) { let h = 0x811c9dc5; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16); }
const dlg = $('#adm');
$('#admOpen').onclick = () => {
  $('#admIn').hidden = S.admin; $('#admOut').hidden = !S.admin; $('#admErr').hidden = true; $('#admPass').value = '';
  dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', '');
  if (!S.admin) $('#admPass').focus();
};
$('#admClose').onclick = () => dlg.close();
$('#admForm').onsubmit = e => {
  e.preventDefault();
  if (fnv($('#admPass').value.trim()) === ADMIN_HASH) { S.admin = true; save(); dlg.close(); toast('Modo administrador activo: todas las secciones abiertas.'); route(); }
  else { $('#admErr').hidden = false; }
};
$('#admExit').onclick = () => { S.admin = false; save(); dlg.close(); toast('Saliste del modo administrador.'); go('inicio'); route(); };
$('#admReset').onclick = e => {
  const b = e.currentTarget;
  if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Se borrará todo el progreso. Confirmar'; return; }
  const adm = S.admin; S = blank(); S.admin = adm; lessonIdx = {}; save(); dlg.close(); b.dataset.sure = ''; b.textContent = 'Borrar progreso de este navegador'; go('inicio'); route();
};

/* ---------- modo claro / oscuro ---------- */
const SUN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const MOON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
function paintMode() {
  const light = document.documentElement.dataset.mode === 'light';
  $('#modeBtn').innerHTML = light ? MOON + '<span class="ml">Modo oscuro</span>' : SUN + '<span class="ml">Modo claro</span>';
  $('#modeBtn').setAttribute('aria-label', light ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro');
}
$('#modeBtn').onclick = () => {
  const m = document.documentElement.dataset.mode === 'light' ? 'dark' : 'light';
  document.documentElement.dataset.mode = m;
  try { localStorage.setItem('pw-curso-qa.tema', m); } catch {}
  paintMode();
};
paintMode();

/* tiempo de estudio: cuenta solo con la pestaña visible y actividad reciente */
{
  let last = Date.now(), tick = 0;
  ['pointerdown', 'keydown', 'scroll', 'mousemove', 'touchstart'].forEach(ev => addEventListener(ev, () => { last = Date.now(); }, { passive: true }));
  setInterval(() => {
    if (document.visibilityState !== 'visible' || Date.now() - last > 120000) return;
    const T = (S.time ||= { total: 0, sec: {}, days: {} }), m = location.hash.match(/^#(?:seccion|evaluacion|clase)-(\d)$/), day = new Date().toISOString().slice(0, 10);
    T.total += 15; if (m) T.sec[m[1]] = (T.sec[m[1]] || 0) + 15; T.days[day] = (T.days[day] || 0) + 15;
    const keep = Object.keys(T.days).sort().slice(-30); for (const d of Object.keys(T.days)) if (!keep.includes(d)) delete T.days[d];
    if (++tick % 4 === 0) save();
  }, 15000);
}
const fmtT = sec => { sec = Math.round(sec || 0); if (sec < 60) return sec ? '<1 min' : '–'; const h = Math.floor(sec / 3600), m = Math.round(sec % 3600 / 60); return h ? `${h} h ${m} min` : `${m} min`; };

/* menú de opciones: hoja de referencia y reiniciar mi avance */
{
  const ob = $('#optBtn'), ol = $('#optList'), rb = $('#resetMine'), rn = $('#resetNote');
  const shut = () => { ol.hidden = true; ob.setAttribute('aria-expanded', 'false'); rb.classList.remove('sure'); rb.textContent = 'Reiniciar mi avance'; rn.hidden = true; };
  ob.onclick = e => { e.stopPropagation(); if (ol.hidden) { ol.hidden = false; ob.setAttribute('aria-expanded', 'true'); ol.querySelector('a,button').focus(); } else shut(); };
  ol.onclick = e => e.stopPropagation();
  ol.querySelector('a').onclick = shut;
  document.addEventListener('click', () => { if (!ol.hidden) shut(); });
  ol.addEventListener('keydown', e => { if (e.key === 'Escape') { shut(); ob.focus(); } });
  rb.onclick = () => {
    if (!rb.classList.contains('sure')) { rb.classList.add('sure'); rb.textContent = 'Sí, borrar todo mi avance'; rn.hidden = false; return; }
    window.Curso.replace({ owner: S.owner, admin: S.admin, resetSeen: S.resetSeen });
    save();
    shut(); go('inicio'); toast('Listo: tu avance se reinició. Empiezas desde la sección 1.');
  };
}

/* ---------- arranque ---------- */
const start = d => { load(d); route(); };
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? null);
}
