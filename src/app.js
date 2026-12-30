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
const blank = () => ({ seen: {}, studied: {}, best: {}, passed: {}, att: {}, drafts: {}, dt: {}, admin: false });
let S = blank(), lastRaw = null, lab = null;
const sec = id => { const s = SECTIONS.find(s => s.id === id); return s && Lang.view(s); };
/* lenguaje del código: TypeScript por defecto; se guarda con el avance */
function setLang(l) {
  S.lang = l === 'js' ? 'js' : 'ts'; S.langT = stamp(S.langT); Lang.set(S.lang); save(); redrawLang(); toast(`Código en ${Lang.name()}.`);
}
/* vuelve a dibujar la página sin mover el scroll ni perder el foco del selector */
function redrawLang() {
  const y = scrollY, foco = main.contains(document.activeElement) && document.activeElement.closest('[data-lang]');
  route(); scrollTo({ top: y, behavior: 'instant' });
  if (foco) $(`[data-lang="${Lang.get()}"]`, main)?.focus({ preventScroll: true });
}
const chosen = s => s.lang === 'js' ? 'js' : 'ts';
const langSwitch = () => `<div class="langsw" role="group" aria-label="Lenguaje del código">${['ts', 'js'].map(l => `<button type="button" data-lang="${l}" aria-pressed="${Lang.get() === l}" title="Ver el código en ${l === 'ts' ? 'TypeScript' : 'JavaScript'}">${l === 'ts' ? 'TS' : 'JS'}</button>`).join('')}</div>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (b && (b.dataset.lang !== Lang.get() || b.dataset.lang !== chosen(S))) setLang(b.dataset.lang); });
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v, max = Number.MAX_SAFE_INTEGER) => typeof v === 'number' && v > 0 ? Math.min(v, max) : 0;
const pairs = v => isObj(v) ? Object.entries(v).filter(([k]) => k !== '__proto__') : [];
const T_MAX = 2000 * 3600, DAY = 86400;   // topes de tiempo de estudio, en segundos: 2.000 horas en total y 24 en un día
const cleanDays = o => Object.fromEntries(pairs(o).filter(([d, v]) => /^\d{4}-\d\d-\d\d$/.test(d) && num(v)).map(([d, v]) => [d, num(v, DAY)]));
// los días del tiempo de estudio van en hora de Chile: lo estudiado a las 22:00 cuenta para ese mismo día
const dayCL = (t = Date.now()) => { try { return new Date(t).toLocaleDateString('en-CA', { timeZone: 'America/Santiago' }); } catch { return new Date(t).toISOString().slice(0, 10); } };
const ints = v => Array.isArray(v) && v.every(Number.isInteger);

/* Todo lo que llega de fuera (localStorage o la nube) pasa por aquí: lo que no tiene la forma esperada se descarta. */
function cleanAttempt(id, a) {
  const quiz = sec(id).quiz;
  if (!isObj(a) || !ints(a.qs) || !a.qs.length || new Set(a.qs).size !== a.qs.length || !a.qs.every(i => quiz[i])) return null;
  const ans = {};
  for (const [k, v] of pairs(a.ans)) {
    const q = quiz[a.qs[k]]; if (!q || !isObj(v)) continue;
    const r = ans[k] = { ...v };
    if (!ints(r.sel)) delete r.sel;
    if (!(q.type === 'blanks' && Array.isArray(r.vals) && r.vals.length === q.code.split(/\[\[(.+?)\]\]/).length >> 1 && r.vals.every(t => typeof t === 'string'))) delete r.vals;
    if (!(q.type === 'order' && ints(r.cur) && r.cur.length === q.items.length && new Set(r.cur).size === r.cur.length && r.cur.every(i => q.items[i] !== undefined))) delete r.cur;
    for (const f of ['tries', 'fails', '_tr', 'u']) if (f in r) r[f] = num(r[f]);
    for (const f of ['done', 'ok', 'last']) if (f in r) r[f] = !!r[f];
  }
  return { seed: num(a.seed) || 1, qs: [...a.qs], ans, cur: Number.isInteger(a.cur) && a.cur >= -1 && a.cur < a.qs.length ? a.cur : -1, done: !!a.done, n: num(a.n), u: num(a.u) };
}
function cleanState(o) {
  const s = blank(); if (!isObj(o)) return s;
  const at = (m, k) => isObj(o[m]) ? o[m][k] : undefined;
  for (const x of SECTIONS) {
    const id = x.id, b = at('best', id), v = at('seen', id);
    if (at('passed', id) === true) s.passed[id] = true;
    if (at('studied', id) === true) s.studied[id] = true;
    if (typeof b === 'number' && b >= 0) s.best[id] = Math.min(b, 1);
    if (Number.isInteger(v) && v >= 0) s.seen[id] = Math.min(v, x.lessons.length - 1);
    for (const k of [id, 'a' + id]) { const a = cleanAttempt(id, at('att', k)); if (a) s.att[k] = a; }
  }
  for (const [k, v] of pairs(o.drafts)) if (typeof v === 'string') { s.drafts[k] = v; const t = num(at('dt', k)); if (t) s.dt[k] = t; }
  for (const [k, v] of pairs(o.stats)) if (isObj(v)) (s.stats ||= {})[k] = { n: num(v.n), f: Math.min(num(v.f), num(v.n)) };
  for (const x of AVANZADO) if (at('adv', x.id) === true) (s.adv ||= {})[x.id] = true;   // temas avanzados terminados
  if (typeof o.certName === 'string') { s.certName = o.certName; s.certT = num(o.certT); }
  if (isObj(o.time)) { // tiempo de estudio en segundos: total, por sección y por día
    const t = s.time = { total: num(o.time.total, T_MAX), sec: {}, days: cleanDays(o.time.days) };
    for (const x of SECTIONS) { const v = num(isObj(o.time.sec) && o.time.sec[x.id], T_MAX); if (v) t.sec[x.id] = v; }
  }
  if (typeof o.owner === 'string' && o.owner) s.owner = o.owner;
  if (num(o.resetSeen)) s.resetSeen = num(o.resetSeen);
  if (o.lang === 'ts' || o.lang === 'js') { s.lang = o.lang; if (num(o.langT)) s.langT = num(o.langT); }
  s.admin = o.admin === true;
  if (s.admin && o.clave === true) s.clave = true;   // entró con la clave local, no por el rol de su cuenta
  return s;
}

/* ---------- unir dos copias del progreso (esta pestaña con otra, o este equipo con la nube) ----------
   Nada aprobado, estudiado o respondido se pierde. En borradores e intentos gana lo más reciente:
   dt = fecha de cada borrador, u = fecha del intento o respuesta, n = número de reintento (si empata, gana el intento con más respuestas).
   Un documento antiguo sin fechas cuenta como fecha 0. En empate manda la segunda copia (la guardada). */
const stamp = prev => Math.max(Date.now(), (prev || 0) + 1);
const touch = (a, ans) => { ans.u = stamp(ans.u); a.u = stamp(a.u); };
const sameAtt = (a, b) => a.seed === b.seed && a.qs.join() === b.qs.join();
const doneN = a => Object.values(a.ans).filter(r => r.done).length;
function mergeAns(a, b) {
  if (!a || !b) return { ...(a || b) };
  const o = { ...(!!a.done !== !!b.done ? (a.done ? a : b) : (a.u || 0) > (b.u || 0) ? a : b) };
  if (a.tries || b.tries) { // tests de código: lo logrado en cualquiera de las dos copias se conserva
    o.ok = !!(a.ok || b.ok);
    for (const f of ['tries', 'fails', '_tr']) if (a[f] || b[f]) o[f] = Math.max(a[f] || 0, b[f] || 0);
  }
  if (a.u || b.u) o.u = Math.max(a.u || 0, b.u || 0);
  return o;
}
function mergeAtt(a, b) {
  if (!a || !b) return a || b;
  if (!sameAtt(a, b)) {
    const tie = (a.n || 0) === (b.n || 0), w = ((a.n || 0) - (b.n || 0) || doneN(a) - doneN(b) || (a.u || 0) - (b.u || 0)) > 0 ? a : b, l = w === a ? b : a;
    if (!tie) return w;
    // el mismo reintento se empezó en dos equipos: queda el más respondido y recibe los tests hechos en el otro (están en todos los intentos)
    const ans = { ...w.ans };
    for (const [k, r] of Object.entries(l.ans)) { const i = w.qs.indexOf(l.qs[k]); if (r.tries && i >= 0) ans[i] = mergeAns(ans[i], r); }
    return { ...w, ans };
  }
  const top = (b.u || 0) > (a.u || 0) || a.cur < 0 ? b : a, ans = {};
  for (const k of new Set([...Object.keys(a.ans), ...Object.keys(b.ans)])) ans[k] = mergeAns(a.ans[k], b.ans[k]);
  return { ...top, ans, done: !!(a.done || b.done), n: Math.max(a.n || 0, b.n || 0), u: Math.max(a.u || 0, b.u || 0) };
}
function mergeState(mine, saved) {
  const a = cleanState(mine), b = cleanState(saved), ra = a.resetSeen || 0, rb = b.resetSeen || 0;
  let o = b;
  if (ra > rb) o = a;   // hubo un reinicio posterior: lo anterior a él no vuelve
  else if (ra === rb) {
    for (const k of ['passed', 'studied']) Object.assign(o[k], a[k]);
    for (const k of ['best', 'seen']) for (const [id, v] of Object.entries(a[k])) o[k][id] = Math.max(o[k][id] ?? 0, v);
    for (const [k, v] of Object.entries(a.drafts)) if (!(k in o.drafts) || (a.dt[k] || 0) > (o.dt[k] || 0)) { o.drafts[k] = v; if (a.dt[k]) o.dt[k] = a.dt[k]; }
    for (const [k, v] of Object.entries(a.att)) o.att[k] = mergeAtt(v, o.att[k]);
    for (const [k, v] of Object.entries(a.stats || {})) { const c = (o.stats ||= {})[k]; o.stats[k] = c ? { n: Math.max(c.n, v.n), f: Math.max(c.f, v.f) } : v; }
    if (a.adv) o.adv = { ...o.adv, ...a.adv };
    if (a.time) { const t = (o.time ||= { total: 0, sec: {}, days: {} }); t.total = Math.max(t.total, a.time.total);
      for (const k of ['sec', 'days']) for (const [id, v] of Object.entries(a.time[k])) t[k][id] = Math.max(t[k][id] || 0, v); }
    if (a.certName !== undefined && (o.certName === undefined || a.certT > o.certT)) { o.certName = a.certName; o.certT = a.certT; }
  }
  if (a.lang && (!o.lang || (a.langT || 0) > (o.langT || 0))) { o.lang = a.lang; o.langT = a.langT; }   // lenguaje: gana el elegido más reciente
  for (const k of ['admin', 'clave', 'owner']) if (a[k]) o[k] = a[k]; else delete o[k];   // propios de esta pestaña
  o.admin = a.admin;
  return o;
}

/* qué parte del progreso se ve en la pantalla actual: si cambia desde fuera, hay que redibujar */
function viewKey() {
  const h = location.hash.slice(1), m = h.match(/^(evaluacion|seccion)-(\d)$/);
  if (m) {
    const a = m[1] === 'evaluacion' && S.att[ak(+m[2])], q = a && a.cur >= 0 && sec(+m[2]).quiz[a.qs[a.cur]], r = q && q.type !== 'code' && a.ans[a.cur];
    return JSON.stringify([unlocked(+m[2]), a && [a.seed, a.n, a.done], r && [!!r.done, r.vals, r.cur]]);
  }
  if (/^avanzado/.test(h)) return JSON.stringify([advOpen(), h === 'avanzado' && S.adv]);
  if (h === 'certificado') return String(SECTIONS.every(s => S.passed[s.id]));
  return /^(equipo|referencia|clase-\d)$/.test(h) ? '' : JSON.stringify([S.passed, S.best, S.seen, S.studied]);
}
/* deja `next` como estado actual sin romper lo que está en pantalla. Devuelve true si llegó un reinicio */
function adopt(next) {
  const before = viewKey(), reset = (next.resetSeen || 0) !== (S.resetSeen || 0), h = location.hash.slice(1);
  if (!reset) for (const [k, x] of Object.entries(next.att)) {
    const m = S.att[k]; if (!m || !sameAtt(m, x)) continue;
    for (const [i, r] of Object.entries(x.ans)) m.ans[i] = m.ans[i] ? Object.assign(m.ans[i], r) : r;
    const cur = h === 'evaluacion-' + String(k).replace('a', '') && m.cur >= 0 ? m.cur : x.cur;   // no cambia de pregunta a quien está respondiendo
    next.att[k] = Object.assign(m, { done: x.done, n: x.n, u: x.u, cur });
  }
  const other = chosen(next) !== chosen(S);
  S = next; if (reset) lessonIdx = {};
  const redraw = reset || viewKey() !== before;
  setTimeout(() => { if (redraw) return route();
    if (chosen(S) !== Lang.get()) { // se eligió otro lenguaje en otra pestaña o equipo: a quien está respondiendo o escribiendo código no se le cambia la pantalla
      if (lab || /^evaluacion-/.test(h) && $('#qcard')) { if (other) toast(`En otra pestaña o equipo elegiste ${chosen(S) === 'ts' ? 'TypeScript' : 'JavaScript'}. Aquí se aplicará cuando salgas de esta página.`); }
      else if (/^(certificado|equipo)$/.test(h)) Lang.set(S.lang);   // no muestran código
      else return redrawLang();
    }
    renderTop(); drawTabs(); if ($('.qcount')) refreshDots(+h.slice(-1)); lab?.refresh(); });
  return reset;
}
/* otra pestaña del mismo navegador pudo guardar algo desde la última vez */
function pull() {
  let raw, T; try { raw = localStorage.getItem(KEY); } catch { return; }
  if (!raw || raw === lastRaw) return;
  lastRaw = raw; try { T = cleanState(JSON.parse(raw)); } catch { return; }
  // en la otra pestaña se cerró sesión o entró otra persona: esta deja de tener los datos anteriores
  if (T.owner !== S.owner) { S = T; lessonIdx = {}; setTimeout(route); return; }
  adopt(mergeState(S, T));
}
function store() { try { const raw = JSON.stringify(S); localStorage.setItem(KEY, raw); lastRaw = raw; } catch {} }
addEventListener('storage', e => { if (e.key === KEY) pull(); });
function load(d) {
  if (d && d.S) S = cleanState(d.S);
  else try { const raw = localStorage.getItem(KEY); if (raw) { lastRaw = raw; S = cleanState(JSON.parse(raw)); } } catch {}
}
/* now: algo importante (una respuesta, un test, una sección): se sube a la nube enseguida y no con la pausa normal */
function save(now) { pull(); store(); window.Curso?.onSave?.(now === true); }
window.claude?.hot?.snapshot?.(() => ({ S }));

const unlocked = id => S.admin || id === 1 || !!S.passed[id - 1];
const advOpen = () => S.admin || SECTIONS.every(s => S.passed[s.id]);   // Avanzado se abre al aprobar todo el curso
const advN = o => AVANZADO.filter(t => o.adv?.[t.id]).length;
const studyDone = id => S.admin || !!S.studied[id];

/* ---------- resaltado de código ---------- */
const KW = new Set(['readonly', 'type', 'interface', 'extends', 'private', 'await', 'async', 'const', 'let', 'var', 'new', 'class', 'return', 'import', 'from', 'export', 'default', 'this', 'function', 'if', 'else', 'for', 'of', 'true', 'false', 'null', 'undefined', 'constructor']);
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
/* botón de copiar en los bloques de código y en los comandos (npx …, npm …) de lecciones, clase y hoja de referencia */
const COPY_ICO = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>';
const OK_ICO = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>';
function copyBtn(get, label) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'cpb'; b.innerHTML = COPY_ICO; b.title = label; b.setAttribute('aria-label', label);
  b.onclick = async e => {
    e.preventDefault(); e.stopPropagation();
    const t = get();
    try { await navigator.clipboard.writeText(t); }
    catch { const x = document.createElement('textarea'); x.value = t; x.style.position = 'fixed'; x.style.opacity = '0'; document.body.appendChild(x); x.select(); document.execCommand('copy'); x.remove(); }
    b.innerHTML = OK_ICO; b.classList.add('done'); toast('Copiado.');
    clearTimeout(b.t); b.t = setTimeout(() => { b.innerHTML = COPY_ICO; b.classList.remove('done'); }, 1600);
  };
  return b;
}
function addCopy(root) {
  $$('pre', root).forEach(pre => {
    if (pre.dataset.cp || pre.closest('.ed-wrap,.bug,.order,.blanks,.cpw')) return;
    pre.dataset.cp = 1;
    const w = document.createElement('div'); w.className = 'cpw'; pre.before(w); w.appendChild(pre);
    w.appendChild(copyBtn(() => pre.textContent.replace(/\n$/, ''), pre.classList.contains('tree') ? 'Copiar estructura' : 'Copiar código'));
  });
  $$('code', root).forEach(c => {
    if (c.dataset.cp || c.closest('pre') || !/^\s*(npx|npm|node|git)\s/.test(c.textContent)) return;
    c.dataset.cp = 1; c.after(copyBtn(() => c.textContent.trim(), 'Copiar comando'));
    c.nextSibling.classList.add('inl');
  });
}
const BICO = {home:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/></svg>',back:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',fwd:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>',reload:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>',hand:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3l14 7-6 2-2 6z"/></svg>',close:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',pick:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>',expand:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>',shrink:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14h6v6M20 10h-6V4M10 14l-7 7M14 10l7-7"/></svg>',play:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>',stop:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor"/></svg>'};
const escH = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- utilidades ---------- */
function shuffle(n, seed) {
  const a = [...Array(n).keys()];
  let x = seed || 1;
  for (let i = n - 1; i > 0; i--) { x = (x * 9301 + 49297) % 233280; const j = Math.floor(x / 233280 * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/* ---------- ayudas emergentes (tooltips) propias, en vez de las del navegador ----------
   El texto de title pasa a data-tip y a aria-label. Dentro de las apps de práctica no se toca nada: getByTitle() depende de title. */
(() => {
  let tip = null, cur = null, t = 0;
  const hide = () => { clearTimeout(t); cur = null; tip?.classList.remove('on'); };
  const show = el => {
    if (!tip) { tip = document.createElement('div'); tip.className = 'ttip'; tip.setAttribute('role', 'tooltip'); document.body.append(tip); }
    tip.textContent = el.dataset.tip; tip.classList.remove('below'); tip.classList.add('on');
    const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    let top = r.top - h - 8; if (top < 6) { top = r.bottom + 8; tip.classList.add('below'); }
    const left = Math.min(Math.max(6, r.left + r.width / 2 - w / 2), innerWidth - w - 6);
    tip.style.top = top + 'px'; tip.style.left = left + 'px';
    tip.style.setProperty('--ax', (r.left + r.width / 2 - left) + 'px');
  };
  const find = e => {
    const el = e.target.closest?.('[title],[data-tip]');
    if (!el || el.closest('.vp')) return null;
    if (el.hasAttribute('title')) { el.dataset.tip = el.title; if (!el.hasAttribute('aria-label') && !el.textContent.trim()) el.setAttribute('aria-label', el.title); el.removeAttribute('title'); }
    return el.dataset.tip ? el : null;
  };
  document.addEventListener('mouseover', e => { const el = find(e); if (el === cur) return; hide(); if (!el) return; cur = el; t = setTimeout(() => cur === el && el.isConnected && show(el), 350); });
  document.addEventListener('focusin', e => { const el = find(e); hide(); if (el && el.matches(':focus-visible')) { cur = el; show(el); } });
  ['mousedown', 'focusout', 'scroll', 'keydown'].forEach(k => document.addEventListener(k, hide, true));
})();

function toast(msg, ms = 3200) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, ms);
}
/* el modo administrador tiene sus propios intentos y borradores: los de la vista de alumno no se tocan */
const ak = id => S.admin ? 'a' + id : id;
const theoryN = (id, a) => a.qs.filter(i => sec(id).quiz[i].type !== 'code').length;
function newAttempt(id, prev) {
  const quiz = sec(id).quiz, seed = (Date.now() % 100000) + 1;
  const theory = quiz.map((q, i) => i).filter(i => quiz[i].type !== 'code');
  const code = quiz.map((q, i) => i).filter(i => quiz[i].type === 'code');
  const pick = S.admin ? theory : shuffle(theory.length, seed).slice(0, sec(id).draw || DRAW).map(k => theory[k]).sort((x, y) => x - y);
  return { seed, qs: [...pick, ...code], ans: {}, cur: -1, done: false, n: prev ? (prev.n || 0) + 1 : 0, u: prev ? stamp(prev.u) : 0 };
}
function attempt(id) {
  const k = ak(id), a = S.att[k];
  if (!a || !a.qs) S.att[k] = newAttempt(id);
  // antes, el intento creado como administrador (con el banco completo) quedaba en la vista de alumno: se cambia por uno normal
  else if (!S.admin && theoryN(id, a) > (sec(id).draw || DRAW)) S.att[k] = newAttempt(id, a);
  return S.att[k];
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
  Lang.set(S.lang);
  const h = location.hash.slice(1) || 'inicio';
  let m;
  const C = window.Curso;
  closeLab();
  setTitle(h);
  // en el sitio publicado, el curso exige iniciar sesión con Google; la portada y la hoja de referencia quedan libres
  if (/^(seccion|evaluacion|clase)-\d$|^certificado$|^equipo$|^avanzado/.test(h) && (C.connecting || C.requireLogin && (!C.user || C.loading))) return showGate(h);
  if ((m = h.match(/^seccion-(\d)$/))) return showStudy(+m[1]);
  if ((m = h.match(/^evaluacion-(\d)$/))) return showQuiz(+m[1]);
  if ((m = h.match(/^clase-(\d)$/))) return showClase(+m[1]);
  if (h === 'avanzado') return showAdvHome();
  if ((m = h.match(/^avanzado-([a-z]+?)(-practica)?$/))) return showAdv(m[1], !!m[2]);
  if (h === 'equipo') return showTeam();
  if (h === 'certificado') return showCert();
  if (h === 'referencia') return showRef();
  showHome();
}
const TITLE = document.title;
function setTitle(h) {
  const m = h.match(/^(seccion|evaluacion|clase)-(\d)$/), s = m && sec(+m[2]);
  const av = /^avanzado/.test(h) && AVANZADO.find(x => x.id === h.split('-')[1]);
  const t = av ? av.title + ' · Avanzado' : s ? `${{ seccion: 'Estudio', evaluacion: 'Evaluación', clase: 'Clase' }[m[1]]} · ${s.id}. ${s.title.replace(/<[^>]+>/g, '')}` : { certificado: 'Certificado', referencia: 'Hoja de referencia', equipo: 'Avance del equipo', avanzado: 'Avanzado' }[h];
  document.title = t ? t + ' · PlayLabQA' : TITLE;
}
/* deja el foco en un título para que el teclado y los lectores de pantalla sigan desde ahí */
function focusOn(el) { if (el) { el.tabIndex = -1; el.focus({ preventScroll: true }); } }
addEventListener('hashchange', () => { clOpen = null; route(); window.scrollTo(0, 0); if (!main.contains(document.activeElement)) focusOn($('h1', main)); });
window.Curso = {
  get S() { return S; },
  replace(next) { S = cleanState(next); lessonIdx = {}; store(); route(); },
  mergeState, cleanState, pull,
  /* suma al estado actual una copia guardada en otra parte. Devuelve true si esa copia trae un reinicio */
  absorb(o) { const reset = adopt(mergeState(S, o)); store(); return reset; },
  toast: (m, ms) => toast(m, ms),
  setAdmin(v) { S.admin = !!v; delete S.clave; save(); route(); },
  live: null, setLive: null,
  onLive(v) {
    v = v && sec(+v.seccion) ? { seccion: +v.seccion } : null;
    const prev = this.live; this.live = v;
    const h = location.hash, here = +(h.match(/^#clase-(\d)$/) || [])[1];
    if (this.loading) return drawLive();
    if (!v && prev && !S.admin && here === prev.seccion) { go(unlocked(prev.seccion) ? 'seccion-' + prev.seccion : 'inicio'); toast('La clase terminó. ¡Buen trabajo!'); return; }
    if (v && !S.admin && (!prev || prev.seccion !== v.seccion)) toast(`Empezó la clase en vivo: práctico de la sección ${v.seccion}.`);
    if (here && v && !S.admin && here !== v.seccion) return route();
    // no se redibuja la página: alguien puede estar respondiendo o escribiendo código
    drawLive(); drawTabs(); if (here && S.admin) drawLiveCtl(here);
  },
  // connecting: todavía no se sabe si hay sesión. loading: hay sesión y falta leer su progreso y su rol
  connecting: /(^|\.)github\.io$|^curso-playwright\.(web\.app|firebaseapp\.com)$|^localhost$|^127\.0\.0\.1$/.test(location.hostname),
  loading: false,
  onSave: null, fetchTeam: null, requireLogin: false, authKnown: false, user: null, signIn: null,
  refresh: () => route()
};
function showGate(h) {
  renderTop();
  const C = window.Curso;
  if (C.connecting || C.loading || !C.authKnown) { main.innerHTML = `<section class="page gate"><p class="lead loading"><span class="spin" aria-hidden="true"></span>Revisando tu sesión…</p></section>`; return; }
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
    if (!ok && C.blocked) { b.disabled = false; b.textContent = 'Iniciar sesión con Google'; }   // el aviso de qué hacer ya está en pantalla
    else if (!ok) { toast('Necesitas iniciar sesión para entrar al curso y guardar tu progreso.'); go('inicio'); }
    else if (C.user && !C.loading) route();   // ya entró: abre la sección aunque la conexión haya tardado
  };
}
function go(h) { if (location.hash === '#' + h) route(); else location.hash = h; }

function drawLive() {
  const bar = $('#liveBar'), L = window.Curso?.live, s = L && sec(L.seccion);
  if (!bar) return;
  bar.hidden = !s; document.documentElement.style.setProperty('--toph', document.querySelector('.top').offsetHeight + 'px');
  if (!s) return;
  const here = location.hash === '#clase-' + s.id;
  bar.innerHTML = `<div class="live-in"><span class="live-dot" aria-hidden="true"></span><span><b>Clase en vivo</b> · Práctico de la sección ${s.id}<span class="live-t">: ${escH(s.title)}</span></span>` +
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
function drawLiveCtl(id) {
  const box = $('.live-ctl'); if (!box) return;
  const L = window.Curso.live, on = L?.seccion === id;
  box.innerHTML = `<div><b>${on ? 'La clase en vivo está activa' : 'Clase en vivo'}</b><p>${on ? 'Tu equipo ve esta pestaña ahora, sin las respuestas sugeridas ni las soluciones.' : L ? `Ahora está activa la sección ${L.seccion}. Al activar esta, el equipo cambia a esta sección.` : 'Actívala y cada persona con sesión iniciada verá este práctico al instante, sin respuestas ni soluciones.'}</p></div>
      <button class="btn ${on ? 'ghost' : ''}" id="liveTog">${on ? 'Terminar la clase' : 'Activar para todo el equipo'}</button>`;
  const lt = $('#liveTog', box);
  lt.onclick = async () => {
    lt.disabled = true; lt.innerHTML = '<span class="spin" aria-hidden="true"></span>Guardando…';
    try { await window.Curso.setLive(!on, id); toast(on ? 'Terminaste la clase en vivo.' : 'Clase en vivo activada: tu equipo ya ve este práctico.'); }
    catch (er) { console.warn(er); toast('No se pudo cambiar: pega la regla nueva de Firestore.'); drawLiveCtl(id); }
  };
}
let clAt = {}, clOpen = null;   // paso del laboratorio guiado por sección y ejercicio abierto: redibujar la página (otro lenguaje, un guardado) no los pierde
function showClase(id) {
  const s = sec(id), c = CLASE[id] && Lang.view(CLASE[id]);
  const L = window.Curso.live, guest = !S.admin;
  if (!s || !c || (guest && L?.seccion !== id)) { toast(L ? 'La clase en vivo es de otra sección.' : 'El práctico se abre cuando el administrador inicia la clase.'); return go(L ? 'clase-' + L.seccion : 'inicio'); }
  renderTop();
  main.innerHTML = sectionHead(s, 'c') + `<section class="clase">
    ${guest ? `<p class="lead">Clase en vivo: un resumen del módulo, un laboratorio guiado paso a paso, un repaso general y dos laboratorios para hacer por tu cuenta. No cuentan para tu evaluación. Después de la clase sigue con «Estudio» y luego la «Evaluación».</p>`
      : `<p class="lead">${c.intro} Orden sugerido: el resumen del módulo, el laboratorio guiado (lo explicas paso a paso mientras lo ejecutan), el repaso y luego los dos laboratorios, que cada persona hace sola apoyándose en Estudio. Después cada persona estudia sola y hace la evaluación. Las preguntas y ejercicios son distintos a los de la evaluación.</p>
    ${window.Curso.setLive ? `<div class="live-ctl"></div>` : `<p class="small">Para activar la clase en vivo para todo el equipo, abre el curso desde el sitio publicado con tu cuenta de Google.</p>`}`}
    <h2>De qué trata este módulo</h2>
    <div class="cl-res"><p>${c.resumen}</p>
      <p class="cl-sub">Al terminar podrán:</p><ul class="cl-keys">${c.claves.map(k => `<li>${k}</li>`).join('')}</ul>
      <p class="cl-sub">Lecciones del módulo (las ven después en «Estudio»):</p><ol class="cl-less">${s.lessons.map(l => `<li>${l.t}</li>`).join('')}</ol></div>
    ${c.guiado ? `<div class="cl-temah"><div><h2>Laboratorio guiado</h2><p class="cl-tit">${c.guiado.titulo}</p></div><button type="button" class="btn ghost sm" id="clPres">Presentar en pantalla completa</button></div>
    <p class="small cl-cast">Lo hacemos juntos en la clase. Cada paso explica un tema del módulo y deja el código listo en el editor: lean la explicación, ejecuten y miren qué hace el navegador. Pueden cambiar el código para probar; «Restaurar código inicial» lo devuelve al del paso.</p>
    ${c.guiado.ctx ? `<div class="ctx gd-ctx"><b>Contexto</b><p>${c.guiado.ctx}</p></div>` : ''}
    <ol class="gd-steps">${c.guiado.pasos.map((st, i) => `<li><button type="button" data-gd="${i}">${st.t}</button></li>`).join('')}</ol>
    <div class="quiz wide gd-lab"><div class="qcard" id="gdCard"></div></div>
    <div class="gd-move"><button type="button" class="btn ghost" id="gdPrev">Paso anterior</button><button type="button" class="btn" id="gdNext">Siguiente paso</button></div>` : ''}
    <h2>Repaso general</h2>
    <ol class="cl-q">${c.preguntas.map(p => `<li><p>${p.q}</p>${guest ? '' : `<details><summary>Respuesta sugerida</summary><p>${p.g}</p></details>`}</li>`).join('')}</ol>
    <h2>${c.guiado ? 'Laboratorios para hacer solos' : 'Laboratorio en conjunto'}</h2>
    ${c.guiado ? `<p class="small cl-cast">Ahora cada persona resuelve estos dos por su cuenta. Si te trabas, repasa las lecciones en <a href="#seccion-${s.id}">Estudio</a>.</p>` : ''}
    <div class="cl-ex">${c.ejercicios.map((e, i) => `<article class="cl-card"><h3>${i + 1}. ${e.t}</h3>${e.task}
      ${e.app ? `<button class="btn" data-lab="${i}">Abrir en el laboratorio</button>` : guest ? '<p class="small">Resuélvanlo en la pizarra con el grupo.</p>' : `<details><summary>Ver propuesta</summary><pre><code class="${/^Feature|Scenario/m.test(e.sol) ? 'gk' : ''}">${escH(e.sol)}</code></pre></details>`}</article>`).join('')}</div>
    <div id="clLab"></div></section>`;
  drawLiveCtl(id);
  let gi = 0;
  const clShut = () => { clOpen = null; $('#clLab').innerHTML = ''; $$('[data-lab]').forEach(x => x.textContent = 'Abrir en el laboratorio'); };
  const gdDraw = i => {
    const g = c.guiado; if (!g) return;
    clShut();   // un solo laboratorio a la vez
    gi = clAt[id] = Math.max(0, Math.min(i, g.pasos.length - 1));
    const st = g.pasos[gi], card = $('#gdCard');
    const q = { type: 'code', q: `Paso ${gi + 1}. ${st.t}`, task: `<p class="gd-k">Paso ${gi + 1} de ${g.pasos.length}</p>${st.b}${gdNew(g.pasos, gi)}`, app: g.app, _raw: st._raw,
      reqs: [{ t: 'El código de este paso se ejecuta y el test pasa', f: () => true }], hint: 'Si cambiaste algo y dejó de funcionar, usa «Restaurar código inicial» para volver al código del paso.' };
    if (st.files) q.files = st.files.map(f => ({ ...f, sol: f.start })); else Object.assign(q, { start: st.start, sol: st.start });
    rCode(card, q, {}, {}, () => {});
    highlightAll(card);
    $$('[data-gd]').forEach((b, k) => { b.classList.toggle('on', k === gi); b.setAttribute('aria-current', k === gi ? 'step' : 'false'); });
    $('#gdPrev').disabled = !gi; $('#gdNext').textContent = gi === g.pasos.length - 1 ? 'Ir a los laboratorios' : 'Siguiente paso';
  };
  if (c.guiado) {
    const open = clOpen; gdDraw(clAt[id] || 0); clOpen = open;
    $$('[data-gd]').forEach(b => b.onclick = () => { gdDraw(+b.dataset.gd); $('.gd-steps').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    $('#gdPrev').onclick = () => { gdDraw(gi - 1); $('.gd-steps').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    $('#gdNext').onclick = () => { if (gi === c.guiado.pasos.length - 1) return $('.cl-ex').scrollIntoView({ behavior: 'smooth' }); gdDraw(gi + 1); $('.gd-steps').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  }
  const pres = $('#clPres');
  if (pres) pres.onclick = () => present(s, c);
  $$('.cl-ex pre code.gk').forEach(cd => { cd.innerHTML = hlG(cd.textContent); cd.closest('pre').dataset.hl = 1; });
  highlightAll(main); addCopy(main);
  const openEx = (b, go = true) => {
    const e = c.ejercicios[+b.dataset.lab], slot = $('#clLab');
    const gd = $('#gdCard'); if (gd) { gd.innerHTML = `<p class="small">El laboratorio guiado se cerró para abrir el ejercicio. <button type="button" class="linkbtn" id="gdBack">Volver al paso ${gi + 1}</button></p>`; $('#gdBack').onclick = () => gdDraw(gi); }
    clOpen = +b.dataset.lab;
    $$('[data-lab]').forEach(x => x.textContent = 'Abrir en el laboratorio');
    b.textContent = 'Abierto abajo';
    slot.innerHTML = `<div class="quiz wide"><div class="qcard" id="clCard"></div></div>`;
    const q = { type: 'code', q: 'Laboratorio de la clase: ' + e.t, task: e.task, app: e.app, start: e.start, sol: e.sol, _raw: e._raw, reqs: [{ t: 'El test pasa y verifica un resultado con expect', f: (r, H) => H.code(r, /\bexpect\(/) }], hint: S.admin ? 'La propuesta completa está en «Ver solución».' : 'Pregúntale al instructor o resuélvanlo en conjunto.' };
    rCode($('#clCard'), q, {}, {}, () => {});
    highlightAll(slot);
    if (go) slot.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  $$('[data-lab]').forEach(b => { b.onclick = () => openEx(b); if (clOpen === +b.dataset.lab) openEx(b, false); });
}

/* las líneas que agrega un paso del laboratorio guiado respecto del anterior */
function gdNew(pasos, i) {
  const txt = st => st.files ? st.files[0].start : st.start;
  if (!i) return `<p class="gd-newh">El código de partida</p><pre><code class="${pasos[0].files ? 'gherkin gk' : ''}">${escH(txt(pasos[0]))}</code></pre>`;
  if (pasos[i].starter || pasos[i].nuevoG) return `<p class="gd-newh">Lo nuevo en este paso</p><pre><code class="${pasos[i].nuevoG ? 'gherkin gk' : ''}">${pasos[i].nuevoG ? escH(pasos[i].nuevoG) : escH(pasos[i].starter)}</code></pre>`;
  // diferencia por líneas (subsecuencia común más larga): las líneas del paso que no estaban, en su orden
  const A = txt(pasos[i - 1]).split('\n').map(l => l.trim()), B = txt(pasos[i]).split('\n'), Bt = B.map(l => l.trim());
  const L = Array.from({ length: A.length + 1 }, () => new Array(B.length + 1).fill(0));
  for (let x = A.length - 1; x >= 0; x--) for (let y = B.length - 1; y >= 0; y--) L[x][y] = A[x] === Bt[y] ? L[x + 1][y + 1] + 1 : Math.max(L[x + 1][y], L[x][y + 1]);
  const added = []; let x = 0, y = 0;
  while (y < B.length) { if (x < A.length && A[x] === Bt[y]) { x++; y++; } else if (x < A.length && L[x + 1][y] >= L[x][y + 1]) x++; else { added.push(B[y]); y++; } }
  while (added.length && !added[0].trim()) added.shift();
  for (let k = added.length - 1; k >= 0 && (!added[k].trim() || /^[})\]]+[;)]*$/.test(added[k].trim())); k--) added.pop();
  if (!added.some(l => l.trim())) return '<p class="gd-same">En este paso no cambia el código: es para leerlo y entenderlo.</p>';
  const pad = Math.min(...added.filter(l => l.trim()).map(l => l.match(/^\s*/)[0].length));
  return `<p class="gd-newh">Lo nuevo en este paso</p><pre><code class="${pasos[i].files ? 'gherkin gk' : ''}">${escH(added.map(l => l.slice(pad)).join('\n'))}</code></pre>`;
}
/* modo presentación de la clase: una parte por pantalla, con flechas del teclado */
function present(s, c) {
  const slides = [`<p class="pr-k">Sección ${s.id}</p><h2>${s.title}</h2><p>${c.resumen}</p><ul>${c.claves.map(k => `<li>${k}</li>`).join('')}</ul>`,
    ...(c.guiado.ctx ? [`<p class="pr-k">Laboratorio guiado</p><h2>${c.guiado.titulo}</h2><p>${c.guiado.ctx}</p>`] : []),
    ...c.guiado.pasos.map((st, i) => `<p class="pr-k">Laboratorio guiado · paso ${i + 1} de ${c.guiado.pasos.length}</p><h2>${st.t}</h2>${st.b}${gdNew(c.guiado.pasos, i)}`),
    `<p class="pr-k">Para cerrar</p><h2>Repaso general</h2><ol>${c.preguntas.map(p => `<li>${p.q}</li>`).join('')}</ol><p class="small">Después, cada persona hace los dos laboratorios por su cuenta.</p>`];
  const box = document.createElement('div'); box.className = 'pres'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Presentación de la clase');
  box.innerHTML = `<div class="pr-body" tabindex="-1"></div><div class="pr-bar"><button type="button" class="btn ghost sm" data-p="-1">Anterior</button><span class="pr-n"></span><button type="button" class="btn sm" data-p="1">Siguiente</button><button type="button" class="btn ghost sm pr-x">Salir</button></div>`;
  document.body.append(box); document.body.classList.add('presenting');
  let i = 0; const body = $('.pr-body', box);
  const draw = () => { body.innerHTML = slides[i]; highlightAll(body); body.scrollTop = 0; $('.pr-n', box).textContent = `${i + 1} / ${slides.length}`; $('[data-p="-1"]', box).disabled = !i; $('[data-p="1"]', box).textContent = i === slides.length - 1 ? 'Ir a los laboratorios' : 'Siguiente'; body.focus({ preventScroll: true }); };
  const close = () => {
    if (!box.isConnected) return;
    document.removeEventListener('keydown', key); document.removeEventListener('fullscreenchange', full); removeEventListener('hashchange', close);
    box.remove(); document.body.classList.remove('presenting');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    $('#clPres')?.focus({ preventScroll: true });
  };
  let wasFull = false;   // Escape en pantalla completa lo atiende el navegador: al salir de ella también termina la presentación
  const full = () => { if (document.fullscreenElement === box) wasFull = true; else if (wasFull) close(); };
  const move = d => { if (i + d >= slides.length) { close(); $('.cl-ex')?.scrollIntoView({ behavior: 'smooth' }); return; } i = Math.max(0, i + d); draw(); };
  const key = e => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight' || e.key === 'PageDown') move(1); else if (e.key === 'ArrowLeft' || e.key === 'PageUp') move(-1); };
  box.onclick = e => { const b = e.target.closest('[data-p]'); if (b) move(+b.dataset.p); else if (e.target.closest('.pr-x')) close(); };
  document.addEventListener('keydown', key); document.addEventListener('fullscreenchange', full); addEventListener('hashchange', close);
  box.requestFullscreen?.().catch(() => {});
  draw();
}

/* ---------- certificado (se imprime o guarda como PDF desde el navegador) ---------- */
function showCert() {
  renderTop();
  const all = SECTIONS.every(s => S.passed[s.id]);
  if (all) { const k = 'pw-curso-qa.cert-fiesta.' + (S.owner || 'local'); try { if (!localStorage.getItem(k)) { localStorage.setItem(k, '1'); setTimeout(() => celebrate(true), 300); } } catch {} }
  if (!all && !S.admin) { main.innerHTML = `<section class="page"><p class="crumb"><a href="#inicio">‹ Inicio</a></p><h1>Certificado</h1><p class="lead">El certificado se desbloquea al aprobar las ${SECTIONS.length} secciones. Llevas ${SECTIONS.filter(s => S.passed[s.id]).length}.</p></section>`; return; }
  const name0 = S.certName || window.Curso.user?.name || '';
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
  inp.oninput = () => { out.textContent = inp.value.trim() || 'Tu nombre'; S.certName = inp.value.trim(); S.certT = stamp(S.certT); save(); };
  $('#certPdf').onclick = () => { if (!inp.value.trim()) { inp.focus(); toast('Escribe tu nombre antes de descargar.'); return; } const t = document.title; document.title = 'Certificado Playwright - ' + inp.value.trim(); print(); document.title = t; };
}

/* ---------- hoja de referencia ---------- */
/* términos del curso en palabras simples, con la sección y lección donde se explican */
const GLOSARIO = [
  ['Aserción', 'Verificación del resultado esperado. Si no se cumple, el test falla. Se escribe con <code>expect</code>.', 3, 'Aserciones web-first'],
  ['async / await', '<code>await</code> hace que el test espere a que termine cada paso antes de seguir. Solo funciona dentro de una función <code>async</code>.', 1, 'async y await'],
  ['Agente de prueba', 'Asistente de IA de Playwright que planifica (planner), escribe (generator) o repara (healer) tests.', 5, 'Agentes de prueba de Playwright'],
  ['baseURL', 'Dirección base del ambiente en la configuración. Permite escribir <code>page.goto(\'/login\')</code>.', 4, 'playwright.config.ts'],
  ['BDD / Gherkin', 'Forma de escribir los casos en lenguaje natural con Given, When y Then, en archivos .feature.', 6, 'BDD y Gherkin'],
  ['Codegen', 'Herramienta que graba lo que haces en el navegador y escribe el código.', 1, 'Codegen: grabar para aprender'],
  ['data-testid', 'Atributo que agrega desarrollo para que el test encuentre un elemento sin depender del diseño.', 2, 'El orden de preferencia'],
  ['Espera automática', 'Playwright espera solo a que el elemento esté listo antes de actuar. Por eso casi nunca hacen falta pausas.', 3, 'Playwright espera por ti'],
  ['Feature / Scenario', 'Archivo .feature con una funcionalidad y sus escenarios, que son los casos de prueba.', 6, 'BDD y Gherkin'],
  ['Fixture', 'Algo que Playwright prepara y entrega a cada test, como <code>page</code>.', 6, 'Otras formas de organizarlo'],
  ['Headless', 'El navegador corre sin ventana visible. Es la forma por defecto y la más rápida.', 1, 'Instalar y ejecutar'],
  ['Hook', 'Código que corre antes o después de cada test o escenario: <code>beforeEach</code>, <code>Before</code>, <code>After</code>.', 4, 'Agrupar con describe y hooks'],
  ['Localizador', 'La forma de encontrar un elemento en la página, por ejemplo <code>getByRole</code>.', 2, 'Describe el elemento como lo ve un usuario'],
  ['MCP', 'Protocolo que permite a un asistente de IA controlar un navegador real con Playwright.', 5, 'Playwright MCP: la IA usa el navegador'],
  ['Modo estricto', 'Si un localizador encuentra más de un elemento al actuar, Playwright falla en vez de adivinar.', 2, 'Modo estricto'],
  ['Page Object', 'Clase que reúne los localizadores y acciones de una pantalla, para no repetirlos en cada test.', 4, 'Page Object Model'],
  ['Prompt', 'Las instrucciones que le das a una IA. Mientras más contexto y reglas, mejor el resultado.', 5, 'Un buen prompt para generar tests'],
  ['Rol accesible', 'El tipo de elemento según la accesibilidad: button, link, textbox, checkbox, heading…', 2, 'Describe el elemento como lo ve un usuario'],
  ['Step definition', 'Código que ejecuta una línea del feature. Se conecta con ella por el texto.', 6, 'Step definitions'],
  ['storageState', 'Archivo con la sesión guardada, para no iniciar sesión en cada test.', 4, 'Tests independientes y datos'],
  ['Tag', 'Etiqueta como <code>@smoke</code> para elegir qué tests o escenarios correr.', 6, 'Cómo se organiza nuestro proyecto'],
  ['Test intermitente (flaky)', 'Test que a veces pasa y a veces falla sin cambios en la app. Suele deberse a esperas mal hechas o datos compartidos.', 4, 'Tests independientes y datos'],
  ['Traza (trace)', 'Grabación de una ejecución con capturas, red y consola de cada paso. Se abre en el Trace Viewer.', 4, 'Depurar un test que falla'],
  ['Web-first', 'Aserción que reintenta hasta que se cumple o se acaba el tiempo, como <code>toBeVisible()</code>.', 3, 'Aserciones web-first'],
  ['World', 'Objeto nuevo en cada escenario de Cucumber donde viven el navegador, la página y las pages.', 6, 'World y hooks']
];
function showRef() {
  renderTop();
  const ts = Lang.isTS(), self = ts ? 'this: CustomWorld' : '';
  const box = (t, rows) => `<section class="ref-box"><h2>${t}</h2><dl>${rows.map(([c, d]) => `<dt><code>${escH(c)}</code></dt><dd>${d}</dd>`).join('')}</dl></section>`;
  main.innerHTML = `<section class="page ref"><p class="crumb noprint"><a href="#inicio">‹ Inicio</a></p>
    <div class="ref-head"><h1>Hoja de referencia</h1><button class="btn noprint" id="refPdf">Descargar PDF</button></div>
    <p class="lead">Lo esencial de Playwright y Cucumber.js en una página. Tenla a mano mientras automatizas.</p>
    <div class="ref-grid">
    ${box('Comandos', [
      ['npm init playwright@latest', 'Crea un proyecto con Playwright Test'],
      ['npx playwright test', 'Ejecuta todos los tests'],
      [`npx playwright test ${Lang.label('login.spec.js')} --ui`, 'Un archivo, en modo UI paso a paso'],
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
      ['await expect(loc).not.toBeVisible()', '.not invierte cualquier aserción']])}
    ${box('Estructura de un test', [
      ["test('nombre', async ({ page }) => { … })", 'Un caso de prueba'],
      ["test.describe('grupo', () => { … })", 'Agrupa tests'],
      ['test.beforeEach(async ({ page }) => { … })', 'Corre antes de cada test'],
      ["await test.step('paso', async () => { … })", 'Nombra un paso en el reporte'],
      [`class LoginPage { constructor(page${ts ? ': Page' : ''}) { … } }`, 'Page Object: localizadores + acciones, sin expect']])}
    ${box('Gherkin (.feature)', [
      ['Feature: Carro de compras', 'El archivo describe una funcionalidad'],
      ['Background:', 'Pasos que se repiten antes de cada escenario'],
      ['Scenario: Eliminar un producto', 'Un caso de prueba'],
      ['Given / When / Then / And', 'Precondición, acción, resultado, continuación'],
      ['Scenario Outline: … "<usuario>"', 'Escenario con datos variables'],
      ['Examples: | usuario | clave |', 'Tabla con los datos del esquema']])}
    ${box('Steps y World (Cucumber.js)', [
      [`When('agrego {string} al carro', async function (${ts ? 'this: CustomWorld, p: string' : 'p'}) { … })`, 'Step: function, nunca =>'],
      ['{string} {int} {float} {word}', 'Parámetros de Cucumber'],
      ['this.page / this.login', 'El World: un objeto nuevo por escenario'],
      [`Before(async function (${self}) { … })`, 'Abre navegador, página y pages'],
      [`After(async function (${self}) { … })`, 'Cierra el navegador'],
      ['setWorldConstructor(CustomWorld)', 'Registra tu World']])}
    ${box('Errores frecuentes', [
      ['strict mode violation', 'El localizador encontró varios: usa filter, exact o un rol más preciso'],
      ['Timeout esperando…', 'No apareció: revisa el texto, el rol o si falta una acción antes'],
      ['Falta await', 'La acción no se esperó: agrega await'],
      ['Undefined step', 'La frase del feature no coincide con ningún step'],
      ['this es undefined', 'Usaste => en un step: cámbialo por function'],
      ['waitForTimeout(3000)', 'Evítalo: usa aserciones web-first que esperan solas']])}
    </div>
    <section class="ref-box gloss"><h2>Glosario</h2><dl>${Lang.prose(GLOSARIO.map(([t, d, sid, l]) => `<dt>${t}</dt><dd>${d} <a class="noprint" href="#seccion-${sid}">S${sid} · ${l}</a></dd>`).join(''))}</dl></section>
    <p class="cert-by">© 2026 Creado por Sebastián Orrego y Claude :)</p></section>`;
  addCopy(main);
  $('#refPdf').onclick = () => { const t = document.title; document.title = 'Hoja de referencia Playwright y Cucumber'; print(); document.title = t; };
}

/* ---------- panel del equipo (solo la cuenta administradora puede leerlo) ---------- */
/* Cada fila la escribe el propio alumno: puede traer cualquier cosa. Aquí queda con tipos conocidos o vacía. */
function teamRow(d) {
  const r = { id: String(d.id), nombre: '', correo: '', aprobadas: [], mejor: {}, intentos: {}, fallas: {}, tiempo: { total: 0, semana: 0, sec: {} }, actualizado: null };
  try {
    const txt = v => typeof v === 'string' ? v.trim().slice(0, 200) : '', x = isObj(d.resumen) ? d.resumen : {};
    r.nombre = txt(d.nombre); r.correo = txt(d.correo).toLowerCase();
    if (d.actualizado instanceof Date && d.actualizado <= Date.now() + 864e5) r.actualizado = d.actualizado;   // una fecha del futuro es falsa
    r.aprobadas = SECTIONS.map(s => s.id).filter(id => Array.isArray(x.aprobadas) && x.aprobadas.includes(id));
    for (const s of SECTIONS) { const b = isObj(x.mejor) ? x.mejor[s.id] : undefined; if (typeof b === 'number' && b >= 0) r.mejor[s.id] = Math.min(b, 1); }
    for (const s of SECTIONS) { const n = isObj(x.intentos) ? x.intentos[s.id] : undefined; if (Number.isInteger(n) && n > 0) r.intentos[s.id] = Math.min(n, 999); }
    for (const [k, v] of pairs(x.fallas)) if (isObj(v) && qLabel(k)) { const n = Math.floor(num(v.n, 9999)); r.fallas[k] = { n, f: Math.min(Math.floor(num(v.f)), n) }; }
    if (isObj(x.tiempo)) {
      const t = x.tiempo, day = n => dayCL(Date.now() - n * 864e5), from = day(6), to = day(0);
      r.tiempo.total = num(t.total, T_MAX); for (const s of SECTIONS) r.tiempo.sec[s.id] = isObj(t.sec) ? num(t.sec[s.id], T_MAX) : 0;
      // los últimos 7 días se suman al abrir el panel. Un resumen antiguo trae solo la suma hecha al guardar: vale si se guardó hace menos de 7 días
      r.tiempo.semana = isObj(t.dias) ? Object.entries(cleanDays(t.dias)).reduce((n, [d, v]) => d >= from && d <= to ? n + v : n, 0)
        : r.actualizado && Date.now() - r.actualizado < 7 * 864e5 ? num(t.semana, 7 * DAY) : 0;
    }
  } catch (e) { console.warn(e); }
  return r;
}
/* ---------- grupos del equipo ---------- */
const GCOL = ['#2563eb', '#16a34a', '#dc2626', '#9333ea', '#ea580c', '#0891b2', '#db2777', '#ca8a04'];
let teamG = '';   // filtro del panel: '' todos, '-' sin grupo, o el id de un grupo
// el documento lo escribe el super admin, pero aquí queda con tipos conocidos igual
function cleanGroups(g) {
  const lista = [], ids = new Set();
  for (const x of Array.isArray(g?.lista) ? g.lista : []) {
    if (!isObj(x) || typeof x.id !== 'string' || !/^[a-z0-9]{1,16}$/.test(x.id) || ids.has(x.id)) continue;
    const nombre = typeof x.nombre === 'string' ? x.nombre.trim().slice(0, 40) : '';
    if (!nombre) continue;
    ids.add(x.id); lista.push({ id: x.id, nombre, color: /^#[0-9a-f]{6}$/i.test(x.color) ? x.color.toLowerCase() : GCOL[0] });
    if (lista.length >= 30) break;
  }
  const miembros = {};
  for (const [k, v] of pairs(g?.miembros)) if (typeof v === 'string' && ids.has(v) && k.length <= 128) miembros[k] = v;
  return { lista, miembros };
}
// texto blanco u oscuro según qué tan claro sea el color del grupo
const gInk = c => { const n = parseInt(c.slice(1), 16), l = (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; return l > 0.62 ? '#111' : '#fff'; };
const gChip = (g, extra = '') => g ? `<span class="gchip"${extra} style="--g:${g.color};--gi:${gInk(g.color)}">${escH(g.nombre)}</span>` : '';

// known: roles y grupos ya leídos. Filtrar o volver del detalle no los pide otra vez al servidor
async function showTeam(rows, modo, known) {
  const C = window.Curso, frame = html => `<p class="crumb"><a href="#inicio">‹ Inicio</a></p><h1>Avance del equipo</h1>${html}`;
  renderTop();
  let admins = known?.admins || [];
  if (!rows || rows === true) {
    main.innerHTML = `<section class="team">${frame('<p class="lead loading"><span class="spin" aria-hidden="true"></span>Cargando el avance del equipo…</p>')}</section>`;
    const at = main.firstElementChild;
    try { const t = await C.fetchTeam(rows === true); rows = t.rows.map(teamRow); modo = t.modo; }
    catch (e) {
      if (!at.isConnected) return;
      const deny = !C.fetchTeam || e.code === 'permission-denied';
      at.querySelector('.lead').textContent = deny ? 'Este panel solo está disponible para la cuenta administradora, con la sesión iniciada.' : 'No se pudo cargar el avance del equipo. Revisa tu conexión y vuelve a entrar.';
      if (deny) C.checkRole?.();
      return;
    }
    if (!at.isConnected) return;
  }
  const at = main.firstElementChild;
  let groups = known?.groups || { lista: [], miembros: {} }, gErr = known?.gErr || '';
  if (!known) {
    const [a, g] = await Promise.allSettled([C.fetchAdmins?.(), C.fetchGroups?.()]);
    if (a.status === 'fulfilled') admins = a.value || []; else console.warn(a.reason);
    if (g.status === 'fulfilled') groups = cleanGroups(g.value); else { console.warn(g.reason); gErr = g.reason?.code || 'error'; }
  }
  if (!at.isConnected) return;
  known = { admins, groups, gErr };
  rows.sort((a, b) => b.aprobadas.length - a.aprobadas.length || (b.actualizado || 0) - (a.actualizado || 0));
  const gOf = r => groups.lista.find(g => g.id === groups.miembros[r.id]);
  rows.forEach(r => { r.grupo = gOf(r) || null; });
  if (teamG && teamG !== '-' && !groups.lista.some(g => g.id === teamG)) teamG = '';
  const view = rows.filter(r => !teamG || (teamG === '-' ? !r.grupo : r.grupo?.id === teamG));
  // con grupos, la tabla va agrupada: primero cada grupo en su orden y al final quienes no tienen
  if (groups.lista.length) { const gi = r => r.grupo ? groups.lista.indexOf(r.grupo) : groups.lista.length; view.sort((a, b) => gi(a) - gi(b)); }
  const fmtD = d => d ? d.toLocaleString('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '–';
  const cell = (r, s) => {
    const ok = r.aprobadas.includes(s.id), best = r.mejor[s.id];
    return `<td class="${ok ? 'ok' : best !== undefined ? 'try' : ''}" title="${escH(s.title)}">${ok ? '✓' : best !== undefined ? Math.round(best * 100) + '%' : ''}</td>`;
  };
  const sup = C.role === 'super', me = C.user || {}, mine = (me.email || '').toLowerCase();
  // el correo de una fila lo escribe su dueño: si es el tuyo pero la cuenta no, o si se repite, no se le cree
  const fake = r => r.correo && r.correo === mine && r.id !== me.uid;
  const twice = r => r.correo && rows.some(x => x !== r && x.correo === r.correo && !fake(x));
  const isSup = r => !!C.isSuperEmail?.(r.correo);
  const role = r => fake(r) ? '<span class="role warn">Correo falso</span>' : r.id !== me.uid && twice(r) ? '<span class="role warn">Correo repetido</span>'
    : isSup(r) ? '<span class="role sup">Super admin</span>' : admins.includes(r.correo) ? '<span class="role">Admin</span>' : '';
  const roleBtn = (r, i) => !sup || !r.correo || fake(r) || isSup(r) ? '' : `<button class="linkbtn" data-role="${i}">${admins.includes(r.correo) ? 'Quitar admin' : 'Hacer admin'}</button>`;
  const n = f => rows.filter(f).length, none = n(r => !r.grupo);
  const fchip = (id, label, count, color) => `<button type="button" class="gchip gf" data-gf="${id}" aria-pressed="${teamG === id}" style="--g:${color};--gi:${color.startsWith('#') ? gInk(color) : 'var(--sea)'}">${label}<b>${count}</b></button>`;
  const cols = SECTIONS.length + (sup ? 5 : 3);
  const gHead = (r, i) => !groups.lista.length || (i && view[i - 1].grupo === r.grupo) ? '' : (c => `<tr class="ghead"><th colspan="${cols}">${r.grupo ? gChip(r.grupo, ' data-solid') : '<span class="gchip gnone">Sin grupo</span>'}<small>${c} ${c === 1 ? 'persona' : 'personas'}</small></th></tr>`)(view.filter(x => x.grupo === r.grupo).length);
  const groupBar = () => groups.lista.length ? `<div class="gbar" role="group" aria-label="Filtrar por grupo">${fchip('', 'Todos', rows.length, 'var(--mut)')}${groups.lista.map(g => fchip(g.id, escH(g.nombre), n(r => r.grupo?.id === g.id), g.color)).join('')}${none ? fchip('-', 'Sin grupo', none, 'var(--dim)') : ''}</div>` : '';
  const gSel = (r, i) => !sup || !groups.lista.length ? '' : `<select class="gsel" data-gs="${i}" aria-label="Grupo de ${escH(r.nombre || r.correo || 'esta persona')}"><option value="">Sin grupo</option>${groups.lista.map(g => `<option value="${g.id}"${r.grupo?.id === g.id ? ' selected' : ''}>${escH(g.nombre)}</option>`).join('')}</select>`;
  const nextCol = GCOL.find(c => !groups.lista.some(g => g.color === c)) || GCOL[groups.lista.length % GCOL.length];
  const groupAdmin = () => `<h2 class="team-h2">Grupos</h2>
    <p class="small">Crea grupos con el nombre y color que quieras y asígnalos a cada persona con el selector de su fila. Luego filtra la tabla tocando un grupo arriba. Solo tú puedes crearlos y asignarlos; los admins los ven.</p>
    ${!gErr ? '' : `<p class="small warnbox">No se pudieron leer los grupos. ${gErr === 'permission-denied' ? 'Pega en Firestore las reglas nuevas del README (bloque «config/grupos»).' : 'Revisa tu conexión y vuelve a abrir esta página.'}</p>`}
    <datalist id="gpal">${GCOL.map(c => `<option value="${c}">`).join('')}</datalist>
    <ul class="glist">${groups.lista.map(g => `<li data-gid="${g.id}"><input type="color" list="gpal" value="${g.color}" aria-label="Color de ${escH(g.nombre)}"><input type="text" maxlength="40" value="${escH(g.nombre)}" aria-label="Nombre del grupo"><span class="gcount">${n(r => r.grupo?.id === g.id)} ${n(r => r.grupo?.id === g.id) === 1 ? 'persona' : 'personas'}</span><button type="button" class="linkbtn" data-gsave>Guardar</button><button type="button" class="linkbtn" data-gdel>Borrar</button></li>`).join('')}
    <li class="gnew"><input type="color" list="gpal" value="${nextCol}" aria-label="Color del grupo nuevo"><input type="text" maxlength="40" placeholder="Nombre del grupo nuevo, por ejemplo Grupo 1" aria-label="Nombre del grupo nuevo"><button type="button" class="btn sm" data-gadd>Crear grupo</button></li></ul>`;
  at.innerHTML = frame(`
    <p class="lead">${rows.length} ${rows.length === 1 ? 'persona ha' : 'personas han'} iniciado sesión${teamG ? `; ves ${view.length}` : ''}. ✓ es sección aprobada; el porcentaje es su mejor intento sin aprobar.</p>
    ${modo === 'reglas' ? '<p class="small warnbox">El panel cargó el progreso completo de todos, que es más lento. Para que cargue rápido, pega en Firestore las reglas nuevas del README (bloque «resumen»).</p>' : ''}
    <div class="team-act"><button class="btn" id="teamCsv">Descargar Excel</button><button class="btn ghost" id="teamRe" title="Vuelve a leer el progreso completo de todos y actualiza la tabla. Úsalo si una fila parece desactualizada.">Rehacer resúmenes</button></div>
    ${groupBar()}
    <p class="small">Haz clic en el nombre de una persona para ver su avance detallado: lecciones, intentos, respuestas y su código.</p>
    <div class="tscroll"><table class="cmp tteam"><thead><tr><th>Persona</th>${SECTIONS.map(s => `<th title="${escH(s.title)}">S${s.id}</th>`).join('')}${sup ? '<th title="Tiempo con el curso abierto y en uso">Tiempo total</th><th>Últimos 7 días</th>' : ''}<th>Última actividad</th><th><span class="sr">Acciones</span></th></tr></thead>
    <tbody>${view.map((r, i) => `${gHead(r, i)}<tr><th><button class="linkbtn who" data-who="${i}">${escH(r.nombre || 'Sin nombre')}</button>${role(r)}<small>${escH(r.correo || '')}</small></th>${SECTIONS.map(s => cell(r, s)).join('')}${sup ? `<td class="when" title="${SECTIONS.map(s => `S${s.id}: ${fmtT(r.tiempo.sec[s.id])}`).join(' · ')}">${fmtT(r.tiempo.total)}</td><td class="when">${fmtT(r.tiempo.semana)}</td>` : ''}<td class="when">${fmtD(r.actualizado)}</td><td class="acts"><button class="linkbtn" data-reset="${i}">Reiniciar</button>${roleBtn(r, i)}${gSel(r, i)}</td></tr>`).join('') || `<tr><td colspan="${SECTIONS.length + (sup ? 5 : 3)}">${rows.length ? 'Nadie en este grupo.' : 'Todavía nadie ha iniciado sesión.'}</td></tr>`}</tbody></table></div>
    ${sup ? groupAdmin() : ''}
    ${sup ? `<h2 class="team-h2">Administradores</h2>${admins.length ? `<ul class="adm-list">${admins.map((m, i) => `<li><span>${escH(m)}${rows.some(r => r.correo === m) ? '' : ' <small>no aparece en la tabla</small>'}</span><button class="linkbtn" data-unrole="${i}">Quitar admin</button></li>`).join('')}</ul>` : '<p class="small">Además de ti, nadie tiene el rol de administrador.</p>'}` : ''}
    <h2 class="team-h2">Cómo avanza el equipo por sección</h2>
    ${secStats(view, sup)}
    <h2 class="team-h2">Preguntas y ejercicios que más falla el equipo</h2>
    ${hardest(view)}`);
  $('#teamRe').onclick = () => showTeam(true);
  $$('[data-who]').forEach(b => b.onclick = () => showStudent(view[+b.dataset.who], () => showTeam(rows, modo, known)));
  $('#teamCsv').onclick = () => teamCsv(view, sup);
  if (sup) at.querySelector('.team-act').insertAdjacentHTML('beforeend', '<p class="small">Como super admin puedes dar o quitar el rol de administrador. El rol se da al correo que ves en la fila. Un admin ve todas las secciones, las soluciones, este panel y la clase en vivo, pero no puede cambiar roles.</p>');
  const setRole = async (b, mail, on) => {
    if (on && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = `¿Hacer admin a ${mail}? Confirmar`; return; }
    b.disabled = true; b.innerHTML = '<span class="spin" aria-hidden="true"></span>Guardando…';
    try { await C.setAdminRole(mail, on); toast(on ? `${mail} ahora es administrador.` : `${mail} ya no es administrador.`); if (at.isConnected) showTeam(rows, modo); }
    catch (e) { console.warn(e); b.disabled = false; b.textContent = 'No se pudo: pega las reglas nuevas'; }
  };
  $$('[data-role]').forEach(b => b.onclick = () => { const m = view[+b.dataset.role].correo; setRole(b, m, !admins.includes(m)); });
  $$('[data-unrole]').forEach(b => b.onclick = () => setRole(b, admins[+b.dataset.unrole], false));
  $$('[data-reset]').forEach(b => b.onclick = async () => {
    const r = view[+b.dataset.reset], who = r.nombre || r.correo || 'esta persona';
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = `¿Borrar todo el progreso de ${who}? Confirmar`; return; }
    b.disabled = true; b.textContent = 'Reiniciando…';
    try { await C.resetUser(r.id); toast(`Se reinició el progreso de ${who}.`); Object.assign(r, { aprobadas: [], mejor: {}, intentos: {}, fallas: {}, tiempo: { total: 0, semana: 0, sec: {} }, actualizado: new Date() }); if (at.isConnected) showTeam(rows, modo, known); }
    catch (e) { b.textContent = 'No se pudo: actualiza las reglas de Firestore'; console.warn(e); }
  });
  $$('[data-gf]').forEach(b => b.onclick = () => { teamG = b.dataset.gf; showTeam(rows, modo, known); });
  const saveG = async (change, done, b) => {
    if (b) { b.disabled = true; b.innerHTML = '<span class="spin" aria-hidden="true"></span>Guardando…'; }
    try { const g = await C.saveGroups(g => { const c = cleanGroups(g); change(c); return cleanGroups(c); }); if (done) toast(done); if (at.isConnected) showTeam(rows, modo, { admins, groups: cleanGroups(g) }); }
    catch (e) {
      console.warn(e); if (at.isConnected) showTeam(rows, modo, known);
      toast('No se pudo guardar el grupo. ' + (e.code === 'permission-denied' ? 'Revisa que pegaste las reglas nuevas del README (bloque «config/grupos»).' : 'Revisa tu conexión e inténtalo otra vez.'), 9000);
    }
  };
  const taken = (nombre, id) => groups.lista.some(g => g.id !== id && g.nombre.toLowerCase() === nombre.toLowerCase()) && (toast(`Ya hay un grupo llamado «${nombre}».`), true);
  $$('[data-gs]').forEach(s => s.onchange = () => {
    const r = view[+s.dataset.gs], v = s.value; s.disabled = true;
    saveG(g => { if (v) g.miembros[r.id] = v; else delete g.miembros[r.id]; }, null);
  });
  $$('.glist [data-gsave]').forEach(b => b.onclick = () => {
    const li = b.closest('li'), id = li.dataset.gid, nombre = li.querySelector('[type=text]').value.trim(), color = li.querySelector('[type=color]').value;
    if (!nombre) { toast('El grupo necesita un nombre.'); return; }
    if (taken(nombre, id)) return;
    saveG(g => { const x = g.lista.find(x => x.id === id); if (x) Object.assign(x, { nombre, color }); }, `Grupo «${nombre}» guardado.`, b);
  });
  $$('.glist [data-gdel]').forEach(b => b.onclick = () => {
    const li = b.closest('li'), id = li.dataset.gid, nombre = groups.lista.find(g => g.id === id)?.nombre || '';
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = `¿Borrar «${nombre}»? Las personas quedan sin grupo. Confirmar`; return; }
    saveG(g => { g.lista = g.lista.filter(x => x.id !== id); for (const [k, v] of Object.entries(g.miembros)) if (v === id) delete g.miembros[k]; }, `Grupo «${nombre}» borrado.`, b);
  });
  const addB = at.querySelector('[data-gadd]');
  if (addB) {
    const li = addB.closest('li'), name = li.querySelector('[type=text]');
    const add = () => {
      const nombre = name.value.trim(), color = li.querySelector('[type=color]').value;
      if (!nombre) { toast('Escribe el nombre del grupo.'); name.focus(); return; }
      if (taken(nombre)) { name.focus(); return; }
      if (groups.lista.length >= 30) { toast('Puedes tener hasta 30 grupos.'); return; }
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      saveG(g => { g.lista.push({ id, nombre, color }); }, `Grupo «${nombre}» creado. Asígnalo con el selector de cada fila.`, addB);
    };
    addB.onclick = add; name.onkeydown = e => { if (e.key === 'Enter') add(); };
  }
}
/* por sección: cuántos aprobaron, en cuántos intentos y cuánto tiempo de estudio les tomó (promedio de quienes aprobaron) */
function secStats(rows, sup) {
  if (!rows.length) return '<p class="lead">Todavía no hay datos.</p>';
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const line = s => {
    const ok = rows.filter(r => r.aprobadas.includes(s.id)), started = rows.filter(r => r.aprobadas.includes(s.id) || r.mejor[s.id] !== undefined || r.tiempo.sec[s.id]);
    const tries = avg(ok.map(r => r.intentos[s.id]).filter(Boolean)), time = avg(ok.map(r => r.tiempo.sec[s.id]).filter(Boolean));
    const stuck = started.length - ok.length;
    return `<tr><th>S${s.id}. ${escH(s.title)}</th><td>${ok.length} de ${rows.length}</td><td>${stuck || '–'}</td><td>${tries ? (Math.round(tries * 10) / 10).toString().replace('.', ',') : '–'}</td>${sup ? `<td>${time ? fmtT(time) : '–'}</td>` : ''}</tr>`;
  };
  return `<div class="tscroll"><table class="cmp tstat"><thead><tr><th>Sección</th><th>Aprobaron</th><th title="Empezaron la sección y aún no la aprueban">En curso</th><th title="Promedio de intentos de evaluación de quienes aprobaron">Intentos para aprobar</th>${sup ? '<th title="Tiempo de estudio promedio en la sección de quienes aprobaron">Tiempo promedio</th>' : ''}</tr></thead><tbody>${SECTIONS.map(line).join('')}</tbody></table></div>`;
}
/* avance detallado de una persona: se lee su progreso completo solo al abrirlo */
async function showStudent(r, back) {
  const C = window.Curso;
  main.innerHTML = `<section class="team stu"><p class="crumb"><button class="linkbtn" id="stuBack">‹ Volver al equipo</button></p><h1>${escH(r.nombre || 'Sin nombre')}</h1><p class="lead">${escH(r.correo)} ${gChip(r.grupo)}</p><p class="lead loading"><span class="spin" aria-hidden="true"></span>Cargando su avance…</p></section>`;
  const at = main.firstElementChild; $('#stuBack').onclick = back; scrollTo(0, 0);
  let o;
  try { o = await C.fetchStudent(r.id); } catch (e) { console.warn(e); }
  if (!at.isConnected) return;
  if (!o) { at.querySelector('.loading').textContent = 'No se pudo cargar el avance de esta persona. Revisa tu conexión e inténtalo otra vez.'; return; }
  const sup = C.role === 'super', pct = x => Math.round(x * 100) + '%';
  const fmtD = d => d ? d.toLocaleString('es-CL', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : 'sin registro';
  const codeOf = (sid, q) => {   // sus borradores de esa pregunta, en TypeScript y JavaScript
    const base = sid + '-' + q.q, out = [];
    for (const [k, v] of Object.entries(o.drafts || {})) {
      const m = k.startsWith(base) && k.slice(base.length).match(/^(@ts)?(?:::(.+))?$/); if (!m) continue;
      out.push({ lang: m[1] ? 'TypeScript' : 'JavaScript', file: m[2] || '', code: v });
    }
    return out;
  };
  const qRow = (sid, q, a) => {
    const st = !a ? ['pend', 'Sin responder'] : a.ok ? ['ok', 'Correcta'] : a.done ? ['bad', 'Incorrecta'] : ['pend', 'Sin enviar'];
    const tipo = q.type === 'code' ? (q.final ? 'Desafío final' : 'Test de código') : 'Teoría';
    const tries = a?.tries ? ` · ${a.tries} ${a.tries === 1 ? 'intento' : 'intentos'}${a.fails ? `, ${a.fails} ${a.fails === 1 ? 'fallido' : 'fallidos'}` : ''}` : '';
    const code = q.type === 'code' ? codeOf(sid, q) : [];
    return `<li class="stu-q ${st[0]}"><span class="stu-st">${st[1]}</span><div><small>${tipo}${tries}</small><p>${escH(q.q.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim())}</p>
      ${code.length ? `<details><summary>Ver su código</summary>${code.map(c => `<p class="small">${c.lang}${c.file ? ' · ' + escH(c.file) : ''}</p><pre><code>${escH(c.code)}</code></pre>`).join('')}</details>` : ''}</div></li>`;
  };
  const card = s => {
    const id = s.id, ok = !!o.passed[id], best = o.best[id], seen = o.seen[id], att = o.att?.[id], t = o.time?.sec?.[id];
    const state = ok ? ['ok', 'Aprobada'] : seen !== undefined || best !== undefined || t ? ['try', 'En curso'] : ['', 'Sin empezar'];
    const answered = att ? Object.values(att.ans).filter(a => a.done).length : 0, good = att ? Object.values(att.ans).filter(a => a.ok).length : 0;
    return `<article class="stu-sec"><header><h2>S${id}. ${escH(s.title)}</h2><span class="stu-badge ${state[0]}">${state[1]}</span></header>
      <ul class="stu-facts"><li><b>${seen !== undefined ? seen + 1 : 0} de ${s.lessons.length}</b> lecciones vistas${o.studied[id] ? ' · estudio completo' : ''}</li>
      <li>${att ? `<b>${(att.n || 0) + 1}</b> ${att.n ? 'intentos' : 'intento'} de evaluación` : best !== undefined ? 'Evaluación' : 'Sin intentos de evaluación'}${best !== undefined ? ` · mejor nota <b>${pct(best)}</b>` : ''}</li>
      ${att ? `<li>Intento actual: <b>${answered} de ${att.qs.length}</b> respondidas, <b>${good}</b> correctas${att.done ? ' (terminado)' : ''}</li>` : ''}
      ${sup ? `<li>Tiempo de estudio: <b>${fmtT(t)}</b></li>` : ''}</ul>
      ${att ? `<details class="stu-att"><summary>Ver preguntas del intento actual</summary><ol>${att.qs.map((qi, k) => qRow(id, sec(id).quiz[qi], att.ans[k])).join('')}</ol></details>` : ''}</article>`;
  };
  at.querySelector('.loading').outerHTML = `<p class="stu-sum">${Object.keys(o.passed).length} de ${SECTIONS.length} secciones aprobadas · avanzado: ${advN(o)} de ${AVANZADO.length} temas · última actividad: ${fmtD(r.actualizado)}${sup ? ` · tiempo total: ${fmtT(o.time?.total)}` : ''}</p>${SECTIONS.map(card).join('')}`;
  addCopy(at);
}
/* ---------- pistas: el error más común en palabras simples, y cómo cumplir cada requisito ---------- */
function explainError(m) {
  if (!m) return '';
  const L = [
    [/Falta await/i, 'A una línea le falta <code>await</code> adelante. Toda acción (<code>click</code>, <code>fill</code>…) y todo <code>expect</code> sobre la página lo necesitan.'],
    [/función flecha/i, 'Ese step usa una función flecha (<code>=></code>) y ahí <code>this</code> no existe. Escríbelo con <code>async function () { … }</code>.'],
    [/^ZodError|\nZodError/m, 'La respuesta no calza con tu contrato. El error dice qué campo y qué tipo llegó: revisa si el contrato está mal escrito o si la API cambió.'],
    [/ECONNREFUSED/i, 'Nadie responde en esa dirección. Revisa la URL y el puerto que pide la tarea.'],
    [/toHaveLength/, 'La lista no tiene la cantidad que esperas. Si el dato tarda en llegar, como un correo, envuelve la búsqueda en <code>await expect(async () => { … }).toPass()</code>.'],
    [/reading '(ID|0)'/, 'La búsqueda llegó vacía: todavía no hay nada que leer. Espera el dato con <code>await expect(async () => { … }).toPass()</code>.'],
    [/strict mode violation|coincide con \d+ elementos|encontró \d+ elementos/i, 'Tu localizador encuentra <b>más de un elemento</b>. Hazlo más específico: agrega <code>exact: true</code>, filtra el contenedor con <code>.filter({ hasText: … })</code> o busca dentro de una fila o tarjeta.'],
    [/Error de sintaxis/i, 'El código no se puede leer. Revisa la línea que indica el error: suele faltar un paréntesis, una llave, una coma o unas comillas.'],
    [/Error en el \.feature|El \.feature no tiene/i, 'El archivo <code>.feature</code> no se puede leer. Debe partir con <code>Feature:</code>, seguir con un <code>Scenario:</code> y cada paso empieza con <code>Given</code>, <code>When</code>, <code>Then</code> o <code>And</code>, con mayúscula.'],
    [/Paso (sin definir|ambiguo)/i, 'Una línea del feature no tiene un step que coincida, o coincide con dos. El texto del feature y el del step deben ser iguales, con <code>{string}</code> o <code>{int}</code> donde va el dato.'],
    [/is not a function/i, 'Llamas a un método que no existe. Revisa cómo está escrito (mayúsculas incluidas) y, si es de una page, que la clase lo tenga con ese nombre.'],
    [/no es un &lt;select>|no es un <select>|es un <select>|no se puede usar fill/i, 'Esa acción no sirve para ese elemento. <code>fill</code> es para campos de texto, <code>selectOption</code> para listas desplegables y <code>check</code> para casillas.'],
    [/ReferenceError|is not defined|no está definid/i, 'Usas un nombre que no existe. Revisa que esté bien escrito (mayúsculas incluidas) y que lo hayas importado o declarado.'],
    [/URL esperada|toHaveURL/i, 'La página no está donde esperabas. Revisa que el paso anterior (por ejemplo, el clic en «Ingresar») haya funcionado, y que la ruta de <code>toHaveURL</code> sea la correcta.'],
    [/(Texto|Cantidad|Valor|Título) (esperad|recibid)|Esperado:|Recibido:/i, 'El elemento está, pero la página muestra algo distinto a lo que verifica tu <code>expect</code>. Compara el valor esperado con el recibido: a veces es un espacio, una tilde o un número distinto.'],
    [/el elemento (está|existe|sigue|no es visible)/i, 'El elemento está en la página, pero no en el estado que esperas (visible, habilitado, marcado). Revisa si falta un paso antes o si la verificación debía ser la contraria.'],
    [/Timeout|Timed out|esperando/i, 'Playwright esperó y <b>no encontró</b> lo que buscabas. Revisa el texto exacto del localizador (mayúsculas, tildes) con la mira del navegador, y que estés en la página correcta.'],
    [/No se encontró ningún test/i, 'Tu código necesita un <code>test(\'nombre\', async ({ page }) => { … })</code> que envuelva los pasos.'],
    [/undefined/i, 'Usas algo que todavía no existe. Revisa que lo hayas creado antes (por ejemplo, la page en el hook <code>Before</code>) y que el nombre sea el mismo.']
  ];
  const hit = L.find(([re]) => re.test(m));
  return hit ? hit[1] : '';
}
function reqTip(t) {
  const x = t.replace(/<[^>]+>/g, '');
  const L = [
    [/toHaveURL/, 'Agrega al final <code>await expect(page).toHaveURL(/ruta/)</code> con la ruta que pide la tarea.'],
    [/toHaveCount/, 'Usa <code>await expect(localizador).toHaveCount(n)</code> sobre el localizador que encuentra todos los elementos.'],
    [/toHaveValue/, 'Verifica lo escrito en el campo con <code>await expect(campo).toHaveValue(\'…\')</code>.'],
    [/toBeChecked/, 'Verifica la casilla con <code>await expect(casilla).toBeChecked()</code>.'],
    [/toBeDisabled|toBeEnabled/, 'Usa <code>toBeDisabled()</code> o <code>toBeEnabled()</code> sobre el botón.'],
    [/toContainText|toHaveText/, 'Verifica el texto con <code>toHaveText(\'…\')</code> (texto completo) o <code>toContainText(\'…\')</code> (una parte).'],
    [/toBeVisible|[Vv]erifica.*(mensaje|título|se ve)/, 'Agrega <code>await expect(page.getByText(\'…\')).toBeVisible()</code> o una aserción sobre el elemento que debe aparecer.'],
    [/\.not\b|no se ve|ya no/, 'Para verificar que algo desaparece usa <code>.not</code>: <code>await expect(elemento).not.toBeVisible()</code>.'],
    [/filter|hasText|solo de ese/, 'Ubica primero el contenedor correcto con <code>.filter({ hasText: \'…\' })</code> y busca el botón dentro de él.'],
    [/getByRole/, 'Usa <code>page.getByRole(\'button\', { name: \'…\' })</code> (o el rol que corresponda) en vez de otro localizador.'],
    [/getByLabel/, 'Para campos con etiqueta usa <code>page.getByLabel(\'…\')</code>.'],
    [/getByTestId|data-testid/, 'Usa <code>page.getByTestId(\'…\')</code> con el valor del atributo <code>data-testid</code>.'],
    [/beforeEach/, 'Mueve los pasos repetidos a <code>test.beforeEach(async ({ page }) => { … })</code>.'],
    [/describe/, 'Agrupa los tests dentro de <code>test.describe(\'…\', () => { … })</code>.'],
    [/Page Object|clase|class/, 'Crea la clase con un <code>constructor(page)</code> que guarde los localizadores, y úsala en el test con <code>new</code>.'],
    [/Scenario|Feature|Given|When|Then|step/i, 'Revisa que cada línea del feature tenga un step con el mismo texto, y que el step llame a la page.'],
    [/await/, 'Revisa que cada acción y cada <code>expect</code> tengan <code>await</code>.'],
    [/[Aa]bre|goto/, 'Empieza con <code>await page.goto(\'/ruta\')</code> en la página que pide la tarea.']
  ];
  const hit = L.find(([re]) => re.test(x));
  return hit ? hit[1] : 'Relee este requisito: tu test pasa, pero todavía no hace exactamente esto.';
}
function qLabel(key) {
  const [, sid, idx] = (key.match(/^(\d+):(\d+)$/) || []).map(Number), q = sec(sid)?.quiz[idx];
  if (!q) return null;
  return { sid, type: q.type === 'code' ? (q.final ? 'Desafío final' : 'Test de código') : 'Teoría', text: q.q.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() };
}
function hardest(rows) {
  const agg = {};
  for (const r of rows) for (const [k, v] of Object.entries(r.fallas)) {
    const a = (agg[k] ||= { people: 0, failed: 0, n: 0, f: 0 });
    a.people++; a.n += v.n; a.f += v.f; if (v.f) a.failed++;
  }
  const list = Object.entries(agg).filter(([k, a]) => a.f && qLabel(k)).sort((x, y) => y[1].failed - x[1].failed || y[1].f - x[1].f).slice(0, 10);
  if (!list.length) return '<p class="lead">Todavía no hay respuestas suficientes.</p>';
  return `<div class="tscroll"><table class="cmp thard"><thead><tr><th>Pregunta</th><th>Sección</th><th>Personas que fallaron</th><th>Intentos fallidos</th></tr></thead><tbody>${list.map(([k, a]) => { const l = qLabel(k); return `<tr><td><small>${l.type}</small>${escH(l.text)}</td><td>S${l.sid}</td><td>${a.failed} de ${a.people}</td><td>${a.f} de ${a.n}</td></tr>`; }).join('')}</tbody></table></div>`;
}
function teamCsv(rows, sup) {
  // un texto que empieza como fórmula se ejecutaría al abrir el archivo en Excel: el apóstrofo lo deja como texto
  const q = v => `"${String(v ?? '').replace(/^(?=\s*[=+\-@\t\r])/, "'").replace(/"/g, '""')}"`;
  const head = ['Nombre', 'Correo', 'Grupo', ...SECTIONS.map(s => `S${s.id} ${s.title}`), 'Secciones aprobadas', ...(sup ? ['Minutos totales', 'Minutos últimos 7 días'] : []), 'Última actividad'];
  const body = rows.map(r => [r.nombre, r.correo, r.grupo?.nombre || '', ...SECTIONS.map(s => r.aprobadas.includes(s.id) ? 'Aprobada' : r.mejor[s.id] !== undefined ? Math.round(r.mejor[s.id] * 100) + '%' : ''), r.aprobadas.length, ...(sup ? [Math.round(r.tiempo.total / 60), Math.round(r.tiempo.semana / 60)] : []), r.actualizado ? r.actualizado.toLocaleString('es-CL') : '']);
  const csv = '\ufeff' + [head, ...body].map(l => l.map(q).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `avance-equipo-${dayCL()}.csv`;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function showHome() {
  renderTop();
  const nx = nextSection();
  const all = SECTIONS.every(s => S.passed[s.id]);
  const cta = all ? `<a class="btn" href="#certificado">Descargar tu certificado</a> <a class="btn ghost" href="#avanzado">Seguir con Avanzado</a>`
    : `<a class="btn" href="#seccion-${nx.id}">${S.seen[nx.id] !== undefined || S.best[nx.id] !== undefined ? 'Continuar' : 'Empezar'}: ${nx.title}</a>`;
  const okN = SECTIONS.filter(s => S.passed[s.id]).length;
  main.innerHTML = `
  <section class="hero">
    <div class="hero-copy">
      <h1>Automatiza tus casos de prueba con Playwright</h1>
      <p class="lede">Un curso práctico para QA funcional. Seis secciones: estudias un tema, lo demuestras escribiendo tests que se ejecutan aquí mismo y terminas automatizando un flujo completo con Cucumber.</p>
      <div class="hero-act">${cta}</div>
      <div class="langline"><span>El código del curso está en <b>${Lang.name()}</b>${Lang.isTS() ? ', como en nuestro equipo' : ''}.</span>${langSwitch()}</div>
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
  <section class="adv-home ${advOpen() ? '' : 'lock'}">
    <div><h2>Avanzado</h2><p>${advOpen() ? 'Para seguir después del curso: correos, APIs, backend simulado, velocidad, IA y revisión visual.' : 'Correos, APIs, backend simulado, velocidad, IA y revisión visual. Se abre al aprobar las seis secciones.'}</p></div>
    ${advOpen() ? `<a class="btn ghost" href="#avanzado">${advN(S) ? `Continuar: ${advN(S)} de ${AVANZADO.length} temas` : `Ver los ${AVANZADO.length} temas`}</a>` : ''}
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
  return `<div class="shead">
    <a href="#inicio" class="back">Inicio</a>
    <h1><span class="snum">Sección ${s.id}</span>${s.title}</h1>
    <div class="trow"><nav class="tabs" aria-label="Partes de la sección" data-s="${s.id}" data-tab="${tab}">${tabsHtml(s, tab)}</nav>${langSwitch()}</div></div>`;
}
function drawTabs() { const n = $('.tabs[data-s]', main); if (n) n.innerHTML = tabsHtml(sec(+n.dataset.s), n.dataset.tab); }
function tabsHtml(s, tab) {
  const qOpen = studyDone(s.id);
  return `
      ${(S.admin || window.Curso?.live?.seccion === s.id) && typeof CLASE !== 'undefined' && CLASE[s.id] ? `<a href="#clase-${s.id}" class="adm-tab ${tab === 'c' ? 'on' : ''}" ${tab === 'c' ? 'aria-current="page"' : ''}>Clase</a>` : ''}
      <a href="#seccion-${s.id}" class="${tab === 'e' ? 'on' : ''}" ${tab === 'e' ? 'aria-current="page"' : ''}>Estudio</a>
      <a ${qOpen ? `href="#evaluacion-${s.id}"` : 'aria-disabled="true" title="Termina las lecciones para abrir la evaluación"'} class="${tab === 'q' ? 'on' : ''} ${qOpen ? '' : 'off'}">Evaluación${S.passed[s.id] ? ` <em>${Math.round(S.best[s.id] * 100)}%</em>` : ''}</a>`;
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
        ${L.body}${L.plus || ''}
        ${L.err ? `<aside class="lerr"><b>Error común</b><p>${L.err}</p></aside>` : ''}${L.more ? `<details class="lmore"><summary>Saber más</summary><div>${L.more}</div></details>` : ''}
        <div class="lnav">
          ${i > 0 ? `<button class="btn ghost" data-go="-1">Anterior</button>` : '<span></span>'}
          ${last ? `<a class="btn" href="#evaluacion-${id}">Ir a la evaluación</a>` : `<button class="btn" data-go="1">Siguiente lección</button>`}
        </div>
      </article>
    </div>`;
    highlightAll(main); addCopy(main);
    renderTop();
  };
  main.onclick = e => {
    const b = e.target.closest('[data-go],[data-l]'); if (!b) return;
    i = b.dataset.l !== undefined ? +b.dataset.l : i + +b.dataset.go;
    draw(); focusOn($('.lesson h2')); window.scrollTo({ top: 0 });
  };
  draw();
}

/* ---------- avanzado: temas sueltos para quien terminó el curso. Sin evaluación y en cualquier orden ---------- */
const advShut = () => { if (advOpen()) return false; toast('Avanzado se abre al aprobar las seis secciones.'); go('inicio'); return true; };
const advDone = id => { if (S.adv?.[id]) return; (S.adv ||= {})[id] = true; save(true); };
function showAdvHome() {
  if (advShut()) return;
  renderTop(); main.onclick = null;
  main.innerHTML = `<div class="shead"><a href="#inicio" class="back">Inicio</a><h1>Avanzado</h1></div>
    <section class="adv"><p class="lead">Ya sabes automatizar un flujo completo. Aquí están las herramientas que vienen después. Elige el tema que te sirva hoy: no hay orden ni evaluación.</p>
    <div class="cl-ex adv-grid">${AVANZADO.map(t => `<a class="cl-card adv-card" href="#avanzado-${t.id}"><h2>${t.title}</h2><p>${t.blurb}</p>
      <span class="adv-meta">${t.lessons.length} lecciones · ${t.lab ? 'laboratorio aquí mismo' : 'práctica en tu PC'}${S.adv?.[t.id] ? '<b class="adv-ok">✓ Terminado</b>' : ''}</span></a>`).join('')}</div></section>`;
}
let advIdx = {};
function showAdv(id, practica) {
  const raw = AVANZADO.find(x => x.id === id), t = raw && Lang.view(raw);
  if (advShut()) return;
  if (!t) return go('avanzado');
  renderTop(); main.onclick = null;
  const tab = (on, h, txt) => `<a href="#${h}" class="${on ? 'on' : ''}" ${on ? 'aria-current="page"' : ''}>${txt}</a>`;
  const head = () => `<div class="shead"><a href="#avanzado" class="back">Avanzado</a><h1>${t.title}</h1>
    <div class="trow"><nav class="tabs" aria-label="Partes del tema">${tab(!practica, 'avanzado-' + id, 'Estudio')}${tab(practica, `avanzado-${id}-practica`, t.lab ? 'Laboratorio' : 'Práctica')}</nav>${langSwitch()}</div></div>`;
  const nx = AVANZADO.find(x => !S.adv?.[x.id] && x.id !== id);
  const after = `<a class="btn ghost" href="#avanzado">Ver todos los temas</a>${nx ? ` <a class="btn" href="#avanzado-${nx.id}">Siguiente tema: ${nx.title}</a>` : ''}`;
  if (practica && t.lab) {
    main.innerHTML = head() + `<div class="quiz wide"><div class="qcard" id="qcard"></div><div class="lnav" id="advNext" ${S.adv?.[id] ? '' : 'hidden'}>${after}</div></div>`;
    const ans = {};
    rCode($('#qcard'), t.lab, ans, {}, () => { if (ans.ok) { const first = !S.adv?.[id]; advDone(id); $('#advNext').hidden = false; if (first) celebrate(); } });
    highlightAll(main); addCopy(main);
    return;
  }
  if (practica) {
    const ok = !!S.adv?.[id];
    main.innerHTML = head() + `<article class="lesson adv-pc"><p class="lead">${t.pc.intro}</p><div class="practica"><h2>Hazlo en tu PC</h2>
      <ol class="pasos">${t.pc.pasos.map(p => `<li><label><input type="checkbox" ${ok ? 'checked' : ''}> ${p}</label></li>`).join('')}</ol></div>
      <div class="lnav">${ok ? after : '<span></span><button class="btn" id="advFin">Marcar como terminado</button>'}</div></article>`;
    if (!ok) $('#advFin').onclick = () => { advDone(id); celebrate(); showAdv(id, true); focusOn($('.lnav')); };
    highlightAll(main); addCopy(main);
    return;
  }
  let i = advIdx[id] ?? 0;
  const draw = () => {
    advIdx[id] = i;
    const L = t.lessons[i], last = i === t.lessons.length - 1;
    main.innerHTML = head() + `<div class="study">
      <ol class="lrail">${t.lessons.map((l, k) => `<li><button class="${k === i ? 'on' : 'seen'}" data-l="${k}">${l.t}</button></li>`).join('')}</ol>
      <article class="lesson"><p class="lcount">Lección ${i + 1} de ${t.lessons.length}</p><h2>${L.t}</h2>${L.body}
        ${L.err ? `<aside class="lerr"><b>Error común</b><p>${L.err}</p></aside>` : ''}${L.more ? `<details class="lmore"><summary>Saber más</summary><div>${L.more}</div></details>` : ''}
        <div class="lnav">${i ? '<button class="btn ghost" data-go="-1">Anterior</button>' : '<span></span>'}
          ${last ? `<a class="btn" href="#avanzado-${id}-practica">${t.lab ? 'Ir al laboratorio' : 'Ir a la práctica'}</a>` : '<button class="btn" data-go="1">Siguiente lección</button>'}</div>
      </article></div>`;
    highlightAll(main); addCopy(main);
  };
  main.onclick = e => {
    const b = e.target.closest('[data-go],[data-l]'); if (!b) return;
    i = b.dataset.l !== undefined ? +b.dataset.l : i + +b.dataset.go;
    draw(); focusOn($('.lesson h2')); scrollTo({ top: 0 });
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
    $('#qstart').onclick = () => { const x = attempt(id); x.cur = 0; save(); showQuiz(id); focusOn($('.qq')); };
    return;
  }
  drawQuestion(id);
}

function drawQuestion(id) {
  closeLab();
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
  R(card, q, ans, a, () => { touch(a, ans); track(id, a.qs[qi], q, ans); save(true); refreshDots(id); });
  highlightAll(card);
  main.onclick = e => {
    const d = e.target.closest('[data-q],[data-nav]'); if (!d) return;
    a.cur = d.dataset.q !== undefined ? +d.dataset.q : a.cur + +d.dataset.nav; save(); drawQuestion(id); focusOn($('.qq')); window.scrollTo({ top: 0 });
  };
  const fin = $('#finish');
  if (fin) fin.onclick = () => {
    if (lab?.busy) { toast('Espera a que termine el test, o detenlo, antes de terminar la evaluación.'); return; }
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
  const a = attempt(id), n = $('.qcount'); if (!n) return;
  $$('.qdots button').forEach(b => { const r = a.ans[+b.dataset.q]; b.classList.toggle('ok', !!(r?.done && r.ok)); b.classList.toggle('bad', !!(r?.done && !r.ok)); });
  n.textContent = `${a.qs.filter((_, k) => a.ans[k]?.done).length} de ${a.qs.length} respondidas`;
}
const reveal = ok => ok || S.admin;
/* al comprobar, el botón desaparece: el foco pasa a la corrección */
const showFb = card => focusOn($('.fb', card));
function feedback(ok, why, extra = '') {
  const txt = reveal(ok) ? why : 'La respuesta correcta no se muestra. Vuelve a las lecciones de esta sección: ahí está todo lo que necesitas.';
  return `<div class="fb ${ok ? 'ok' : 'bad'}" role="status"><b>${ok ? 'Correcto' : 'Incorrecto'}</b>${extra}<p>${txt}</p>${!ok && S.admin ? '<p class="small">Estás viendo la explicación porque eres administrador.</p>' : ''}</div>`;
}
const qhead = (q, sub) => `${q.final ? '<p class="finchip">Desafío final de la sección</p>' : ''}<h2 class="qq" id="qq">${q.q}</h2>${sub ? `<p class="qsub">${sub}</p>` : ''}`;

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
      `<div class="opts" role="${multi ? 'group' : 'radiogroup'}" aria-labelledby="qq">${order.map((k, n) => {
        const st = done ? (right.has(k) && reveal(ans.ok) ? 'right' : sel.has(k) && !right.has(k) && reveal(ans.ok) ? 'wrong' : sel.has(k) && !ans.ok ? 'wrong' : sel.has(k) ? 'right' : '') : '';
        return `<button class="opt ${sel.has(k) ? 'sel' : ''} ${st} ${multi ? 'box' : 'radio'}" role="${multi ? 'checkbox' : 'radio'}" aria-checked="${sel.has(k)}" ${multi || (sel.size ? sel.has(k) : !n) ? '' : 'tabindex="-1"'} data-k="${k}" ${done ? 'disabled' : ''}><span class="mk" aria-hidden="true"></span><span>${/^(page|await|expect)/.test(q.opts[k]) ? `<code>${escH(q.opts[k])}</code>` : q.opts[k]}</span></button>`; }).join('')}</div>` +
      (done ? feedback(ans.ok, q.why) : `<button class="btn" id="chk" ${sel.size ? '' : 'disabled'}>Comprobar</button>`);
    highlightAll(card);
    $$('.opt', card).forEach((b, i, all) => {
      b.onclick = () => { const k = +b.dataset.k; if (multi) sel.has(k) ? sel.delete(k) : sel.add(k); else { sel.clear(); sel.add(k); } ans.sel = [...sel]; touch(a, ans); save(); draw(); $(`.opt[data-k="${k}"]`, card)?.focus({ preventScroll: true }); };
      if (!multi) b.onkeydown = e => { // flechas entre alternativas, como en cualquier grupo de opciones
        const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (d) { e.preventDefault(); all[(i + d + all.length) % all.length].click(); }
      };
    });
    const c = $('#chk', card);
    if (c) c.onclick = () => {
      ans.sel = [...sel]; ans.done = true;
      ans.ok = isRight(q, sel);
      changed(); draw(); showFb(card);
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
      inp.oninput = () => { vals[+inp.dataset.b] = inp.value; inp.style.width = Math.max(inp.value.length + 1, parseInt(inp.style.width)) + 'ch'; ans.vals = vals; touch(a, ans); save(); };
      inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const n = $(`.blank[data-b="${+inp.dataset.b + 1}"]`, card); n ? n.focus() : $('#chk', card)?.focus(); } };
    });
    const c = $('#chk', card);
    if (c) c.onclick = () => {
      if (vals.some(v => !v.trim()) && !c.dataset.sure) { c.dataset.sure = 1; c.textContent = 'Hay espacios vacíos. Comprobar igual'; return; }
      ans.vals = vals; ans.done = true; ans.ok = keys.every((k, i) => k.some(x => normB(x) === normB(vals[i])));
      changed(); draw(); showFb(card);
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
          ${fx || done ? '' : `<span class="obtn"><button data-mv="-1" data-i="${i}" aria-label="Subir línea ${i + 1}">↑</button><button data-mv="1" data-i="${i}" aria-label="Bajar línea ${i + 1}">↓</button></span>`}</li>`; }).join('')}</ol>` +
      (done ? feedback(ans.ok, q.why) : `<button class="btn" id="chk">Comprobar</button>`);
    const swapTo = (i, j) => {
      if (j < 0 || j >= cur.length || fixed.has(cur[i])) return;
      while (fixed.has(cur[j])) { j += j > i ? 1 : -1; if (j < 0 || j >= cur.length) return; }
      const [x] = cur.splice(i, 1); cur.splice(j, 0, x); ans.cur = cur; touch(a, ans); save(); draw();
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
      li.ondrop = e => { e.preventDefault(); const to = +li.dataset.i; if (dragFrom !== null && !fixed.has(cur[to])) { const [x] = cur.splice(dragFrom, 1); cur.splice(to, 0, x); ans.cur = cur; touch(a, ans); save(); } dragFrom = null; draw(); };
    });
    const c = $('#chk', card);
    if (c) c.onclick = () => { ans.cur = cur; ans.done = true; const grp = k => { const g = (q.same || []).find(g => g.includes(k)); return g ? g[0] : k; }; ans.ok = cur.every((k, i) => grp(k) === grp(i)); changed(); draw(); showFb(card); };
  };
  draw();
}

/* --- encontrar el error --- */
function rBug(card, q, ans, a, changed) {
  const multi = q.multi || ansCount(q) > 1;
  // en TypeScript pueden aparecer líneas nuevas (tipos): las respuestas se guardan con la numeración original
  // y una línea nueva, como -(posición + 2)
  const M = q._map, toOld = i => !M ? i : M[i] >= 0 ? M[i] : -i - 2, toNew = i => !M ? i : i < -1 ? (M[-i - 2] === -1 ? -i - 2 : -1) : M.indexOf(i), nOrig = M ? M.filter(x => x >= 0).length : q.lines.length;
  const sel = new Set((ans.sel || []).map(toNew).filter(i => i >= 0));
  const draw = () => {
    const done = ans.done, right = done && reveal(ans.ok) ? new Set([...rightSet(q, nOrig)].map(toNew)) : new Set();
    card.innerHTML = qhead(q, multi ? 'Haz clic en cada línea con problemas.' : 'Haz clic en la línea con el error.') +
      `<div class="bug" role="group" aria-labelledby="qq">${q.lines.map((l, i) => {
        const st = done ? (reveal(ans.ok) ? (right.has(i) ? 'right' : sel.has(i) ? 'wrong' : '') : sel.has(i) ? 'wrong' : '') : '';
        return `<button class="bline ${sel.has(i) ? 'sel' : ''} ${st}" data-i="${i}" aria-pressed="${sel.has(i)}" ${done ? 'disabled' : ''}><span class="ln">${i + 1}</span><code>${q.lang === 'gherkin' ? hlG(l) : hl(l)}</code></button>`; }).join('')}</div>` +
      (done ? feedback(ans.ok, q.why) : `<button class="btn" id="chk" ${sel.size ? '' : 'disabled'}>Comprobar</button>`);
    $$('.bline', card).forEach(b => b.onclick = () => { const i = +b.dataset.i; if (multi) sel.has(i) ? sel.delete(i) : sel.add(i); else { sel.clear(); sel.add(i); } ans.sel = [...sel].map(toOld); touch(a, ans); save(); draw(); $(`.bline[data-i="${i}"]`, card)?.focus({ preventScroll: true }); });
    const c = $('#chk', card);
    if (c) c.onclick = () => { ans.sel = [...sel].map(toOld); ans.done = true; ans.ok = ans.sel.every(x => x >= 0) && isRight(q, ans.sel); changed(); draw(); showFb(card); };
  };
  draw();
}

/* --- laboratorio de código --- */
const closeLab = () => lab?.close();
function rCode(card, q, ans, a, changed) {
  closeLab();
  const sid = location.hash.match(/\d/)?.[0] ?? 'av', base = sid + '-' + q.q, key = base + (Lang.isTS() ? '@ts' : '');
  const multi = !!q.files;
  const fkey = n => key + '::' + n;
  // en modo administrador se edita una copia propia: el borrador de la vista de alumno queda igual
  const adm = S.admin, draft = (k, start) => (adm ? S.drafts['a|' + k] : undefined) ?? S.drafts[k] ?? start;
  const setDraft = (k, start, v) => { // abrir un ejercicio sin tocarlo no cuenta como cambio
    if (draft(k, start) === v) return;
    const d = adm ? 'a|' + k : k; S.drafts[d] = v; (S.dt ||= {})[d] = stamp(S.dt[d]); save();
  };
  const files = multi ? q.files.map(f => ({ name: f.name, start: f.start, code: draft(fkey(f.name), f.start) })) : null;
  // código escrito en el otro lenguaje, cuando en este todavía no hay nada propio
  const otherName = Lang.isTS() ? 'JavaScript' : 'TypeScript', otherKey = base + (Lang.isTS() ? '' : '@ts');
  const changed1 = (k, start) => Engine.norm(draft(k, start)) !== Engine.norm(start);
  const onlyOther = () => multi ? !q.files.some(f => changed1(fkey(f.name), f.start)) && q.files.some((f, i) => changed1(otherKey + '::' + f.name, Lang.otherStart(q, i)))
    : !changed1(key, q.start) && changed1(otherKey, Lang.otherStart(q));
  const drawOther = () => { $('#otherdraft', card).hidden = !onlyOther(); };
  let fi = 0;
  const code0 = multi ? files[0].code : draft(key, q.start);
  card.innerHTML = qhead(q) + `
  <div class="lab-intro">
      ${q.ctx ? `<div class="ctx"><b>Contexto</b><p>${q.ctx}</p></div>` : ''}
      <div class="task">${q.task}${multi && q.final && Lang.isTS() ? '<p class="small tsnote">En TypeScript, cada page que guardes en <code>this</code> se declara también como campo de <code>CustomWorld</code>, por ejemplo <code>login!: LoginPage;</code>. El simulador no revisa los tipos, pero tu proyecto sí.</p>' : ''}</div>
      <div class="otherdraft" id="otherdraft" hidden><span>Tienes código guardado en ${otherName} para este ejercicio.</span><button type="button" class="btn ghost sm">Ver mi código en ${otherName}</button></div>
  </div>
  <div class="lab">
    <div class="lab-l">
      <div class="editor">
        <div class="ed-bar">${multi ? `<div class="ed-tabs" role="tablist" aria-label="Archivos del proyecto">${q.files.map((f, i) => `<button role="tab" class="ed-tab ${i ? '' : 'on'}" aria-selected="${!i}" data-f="${i}" title="${f.dir ? f.dir + '/' : ''}${f.label || f.name}">${f.label || f.name}</button>`).join('')}</div>` : `<span>${Lang.label('prueba.spec.js')}</span>`}</div>
        <div class="ed-body"><div class="gutter" aria-hidden="true"></div><div class="ed-wrap"><pre class="ed-hl" aria-hidden="true"><code></code></pre><textarea class="ed-ta" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Editor de código del test" aria-describedby="edTip"></textarea></div></div>
      </div>
      <div class="lab-below">
      <p class="ed-tip" id="edTip">Ctrl + Enter ejecuta. Para salir del editor con el teclado: Esc y luego Tab.</p>
      <div class="lab-act">
        <button class="btn" id="run">${multi ? 'Ejecutar cucumber-js' : 'Ejecutar test'}</button>
        <button class="btn ghost" id="stop" hidden>Detener</button>
        <button class="btn ghost" id="hint"></button>
        <button class="btn ghost" id="reset">Restaurar código inicial</button>
        ${S.admin ? '<button class="btn ghost adm" id="sol">Ver solución (administrador)</button>' : ''}
      </div>
      <div class="hintbox" id="hintbox" hidden>${q.hint}</div>
      </div>
    </div>
    <div class="lab-r">
      <div class="browser" id="brw"><div class="b-bar"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="b-nav"><button type="button" class="b-ico" id="bback" disabled>${BICO.back}</button><button type="button" class="b-ico" id="bfwd" disabled>${BICO.fwd}</button><button type="button" class="b-ico" id="brel" disabled>${BICO.reload}</button></span><span class="b-url" id="burl">about:blank</span><select class="b-route" id="broute" aria-label="Página de la app" hidden>${Object.keys(APPS[q.app].routes).map(r => `<option value="${r}">${Engine.BASE.replace('https://', '')}${r}</option>`).join('')}</select><button type="button" class="b-ico" id="bexp">${BICO.hand}</button><button type="button" class="b-ico" id="bpick" aria-pressed="false" hidden>${BICO.pick}</button><button type="button" class="b-ico b-run" id="brun" hidden>${BICO.play}</button><button type="button" class="b-ico" id="bbig" aria-pressed="false">${BICO.expand}</button></div><div class="b-insp" id="binsp" hidden></div><div class="vp" id="vp"><div class="app-blank">El navegador se abrirá cuando ejecutes el test.<br><button type="button" class="b-btn b-try" data-try>Probar la app mientras tanto</button></div></div><div class="b-step" id="bstep" hidden></div></div>
      <div class="out">
        <div class="out-h"><b>Resultado</b><span id="ostat"></span></div>
        <ol class="steps-log" id="olog"><li class="muted">Ejecuta el test para ver cada paso aquí.</li></ol>
        <div class="reqs"><b>Requisitos</b><ul id="reqs">${q.reqs.map(r => `<li><span>${r.t}</span><small class="rtip" hidden>${reqTip(r.t)}</small></li>`).join('')}</ul></div>
      </div>
    </div>
  </div>
  ${ans.done ? feedback(ans.ok, ans.ok ? 'El test pasa y cumple todos los requisitos.' : 'El último intento no cumplió todos los requisitos. Puedes seguir intentando.') : ''}`;
  const ta = $('.ed-ta', card), pre = $('.ed-hl code', card), gut = $('.gutter', card), wrap = $('.ed-wrap', card);
  const paint = () => {
    const isG = multi && files[fi].name.endsWith('.feature');
    pre.innerHTML = (isG ? hlG(ta.value) : hl(ta.value)) + '\n'; pre.dataset.hl = 1;
    gut.innerHTML = ta.value.split('\n').map((_, i) => `<span>${i + 1}</span>`).join('');
  };
  const sync = () => {
    paint();
    if (multi) { const f = files[fi]; f.code = ta.value; setDraft(fkey(f.name), f.start, f.code); } else setDraft(key, q.start, ta.value);
  };
  const openFile = i => {
    fi = i; ta.value = files[i].code; paint(); ta.scrollTop = 0; ta.onscroll();
    $$('.ed-tab', card).forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', k === i); });
    ta.setAttribute('aria-label', 'Editor del archivo ' + (q.files[i].label || files[i].name));
  };
  ta.value = code0; paint(); drawOther();
  $('#otherdraft button', card).onclick = () => { setLang(Lang.isTS() ? 'js' : 'ts'); $('.ed-ta', main)?.focus({ preventScroll: true }); };
  ta.oninput = sync;
  let freeTab = false;   // Esc suelta el siguiente Tab para poder salir del editor
  ta.onblur = () => { freeTab = false; };
  ta.onscroll = () => { $('.ed-hl', card).scrollTop = ta.scrollTop; $('.ed-hl', card).scrollLeft = ta.scrollLeft; gut.scrollTop = ta.scrollTop; };
  ta.onkeydown = e => {
    const v = ta.value, s0 = ta.selectionStart, s1 = ta.selectionEnd;
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); return run(); }
    if (e.key === 'Escape') { freeTab = true; return; }
    if (e.key === 'Tab' && freeTab) return;
    if (!/^(Shift|Control|Alt|Meta)$/.test(e.key)) freeTab = false;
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
    if (multi) { files.forEach(f => { f.code = f.start; setDraft(fkey(f.name), f.start, f.code); }); openFile(fi); }
    else { ta.value = q.start; sync(); }
    b.dataset.sure = ''; b.textContent = 'Restaurar código inicial';
  };
  if ($('#sol', card)) $('#sol', card).onclick = () => {
    if (multi) { files.forEach(f => { f.code = q.files.find(x => x.name === f.name).sol; setDraft(fkey(f.name), f.start, f.code); }); openFile(fi); }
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
  // botones con ícono: el texto va en la ayuda (title) y en aria-label para lectores de pantalla
  const bIco = (b, icon, label) => { b.innerHTML = BICO[icon]; b.title = label; b.setAttribute('aria-label', label); };
  const brw = $('#brw', card), bbig = $('#bbig', card), bexp = $('#bexp', card), bpick = $('#bpick', card), broute = $('#broute', card), binsp = $('#binsp', card);
  let big = false, exploring = false, picking = false, host = null, hov = null, picked = null, ph = null, shade = null;
  const life = new AbortController();   // al salir de este laboratorio se corta la ejecución y se sueltan sus oyentes
  let job = null;                       // ejecución en curso
  // cada ejecución o exploración usa su propio contenedor: lo que quede pendiente de la anterior no toca a la nueva
  const stage = () => { const d = document.createElement('div'); vp.replaceChildren(d); return d; };
  brw.setAttribute('aria-label', 'Navegador de práctica');
  const setBig = on => {
    big = on; if (on) { brw.setAttribute('role', 'dialog'); brw.setAttribute('aria-modal', 'true'); } else { brw.removeAttribute('role'); brw.removeAttribute('aria-modal'); }
    ['.top', '#liveBar', '#main', '.foot', '#aiFab', '#aiPane'].forEach(q => { $(q).inert = on; });   // el foco no sale de la vista ampliada
    brw.classList.toggle('big', on); document.body.classList.toggle('b-open', on);
    bIco(bbig, on ? 'shrink' : 'expand', on ? 'Reducir' : 'Ampliar'); bbig.setAttribute('aria-pressed', on);
    $('#brun', brw).hidden = !on; $('#bstep', brw).hidden = !on || !$('#bstep', brw).textContent;
    // se mueve al body para que ningún contenedor animado limite la vista ampliada
    if (on) {
      ph = document.createComment('browser'); brw.before(ph);
      shade = document.createElement('div'); shade.className = 'b-shade'; shade.onclick = () => setBig(false);
      document.body.append(shade, brw); bbig.focus();
    } else if (ph) { ph.replaceWith(brw); shade?.remove(); ph = shade = null; bbig.focus({ preventScroll: true }); }
  };
  bbig.onclick = () => setBig(!big);
  $('#brun', brw).onclick = () => job ? job.abort() : run();
  $('#stop', card).onclick = () => job?.abort();
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && big) setBig(false); }, { signal: life.signal });
  const me = lab = {
    get busy() { return !!job; },
    close() { life.abort(); job?.abort(); if (big) setBig(false); if (lab === me) lab = null; },
    refresh() { // llegó un borrador más nuevo desde otra pestaña o equipo
      drawOther();
      if (multi) files.forEach(f => { f.code = draft(fkey(f.name), f.start); });
      const v = multi ? files[fi].code : draft(key, q.start); if (v === ta.value) return;
      const at = ta.selectionStart; ta.value = v; ta.selectionStart = ta.selectionEnd = Math.min(at, v.length); paint();
    }
  };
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
  const setExplore = (on, prev) => {
    exploring = on; vp.classList.toggle('exploring', on);
    hist = []; hi = -1; navBtns();
    broute.hidden = !on; burl.hidden = on; binsp.hidden = true; clearMarks();
    bpick.hidden = !on; setPick(false);
    if (on) {
      const cur = (burl.textContent.match(/^https?:\/\/[^/]+(\/[^?#]*)/) || [])[1];
      const mine = prev?.root || stage();
      const onUrl = u => { if (!mine.isConnected) return; burl.textContent = u; const p = u.replace(Engine.BASE, ''); if (broute.querySelector(`option[value="${p}"]`)) broute.value = p; if (!moving && hist[hi] !== p) { hist = hist.slice(0, hi + 1); hist.push(p); hi = hist.length - 1; } moving = false; navBtns(); };
      host = (prev && Engine.adopt(prev, onUrl)) || Engine.explore(APPS[q.app], mine, onUrl, cur);
    } else host = null;
  };
  // dos formas de explorar: usar la app como un usuario, o tocar un elemento para ver su localizador
  function setPick(on) {
    picking = on; vp.classList.toggle('picking', on); bpick.setAttribute('aria-pressed', on);
    bIco(bpick, on ? 'hand' : 'pick', on ? 'Volver a usar la app' : 'Ver localizador: haz clic en un elemento');
    if (!on) { binsp.hidden = true; clearMarks(); hov = null; }
  }
  bexp.onclick = () => { if (!job) { setExplore(false); setExplore(true); } };   // vuelve a la página inicial, con la app recién abierta
  bpick.onclick = () => setPick(!picking);
  // atrás, adelante y recargar mientras se usa la app
  let hist = [], hi = -1, moving = false;
  const bback = $('#bback', card), bfwd = $('#bfwd', card), brel = $('#brel', card);
  function navBtns() { bback.disabled = !exploring || hi <= 0; bfwd.disabled = !exploring || hi >= hist.length - 1; brel.disabled = !exploring; }
  const ir = d => { if (!host || !hist[hi + d]) return; hi += d; moving = true; host.go(hist[hi]); binsp.hidden = true; navBtns(); };
  bback.onclick = () => ir(-1); bfwd.onclick = () => ir(1);
  brel.onclick = () => { if (host && hist[hi]) { moving = true; host.go(hist[hi]); binsp.hidden = true; } };
  bIco(bback, 'back', 'Atrás'); bIco(bfwd, 'fwd', 'Adelante'); bIco(brel, 'reload', 'Recargar');
  bIco(bexp, 'home', 'Reiniciar la app: vuelve a la página inicial'); bIco(bpick, 'pick', 'Ver localizador: haz clic en un elemento'); bIco(bbig, 'expand', 'Ampliar'); bIco($('#brun', brw), 'play', 'Ejecutar el test');
  setExplore(true);   // la app se puede usar desde el principio, sin activar nada
  vp.addEventListener('click', e => { if (e.target.closest('[data-try]') && !job) setExplore(true); });
  broute.onchange = () => { host?.go(broute.value); binsp.hidden = true; };
  vp.addEventListener('mouseover', e => { if (!exploring || !picking || e.target === vp || e.target.parentNode === vp) return; const t = Engine.pickTarget(e.target, vp); if (hov !== t) { hov?.classList.remove('pw-hover'); hov = t; if (t !== picked) t.classList.add('pw-hover'); } });
  vp.addEventListener('mouseleave', () => { hov?.classList.remove('pw-hover'); hov = null; });
  vp.addEventListener('click', e => {
    if (!exploring) return;
    const act = e.target.closest('a,button,label') || e.target.type === 'checkbox' || e.target.type === 'radio';
    if (act) e.preventDefault();
    if (e.target === vp || e.target.parentNode === vp) return;
    if (picking) return showPick(Engine.pickTarget(e.target, vp));
    if (act) host?.click(Engine.pickTarget(e.target, vp));   // modo usar: el clic hace lo mismo que haría el usuario
  });
  vp.addEventListener('input', e => { if (exploring) host?.input(e.target); });
  vp.addEventListener('change', e => { if (exploring) host?.change(e.target); });
  vp.addEventListener('keydown', e => { if (exploring && e.key === 'Enter') { e.preventDefault(); host?.press(e.target, 'Enter'); } });
  vp.addEventListener('submit', e => e.preventDefault(), true);

  async function run() {
    if (job) return;
    const now = job = new AbortController(), { signal } = now;
    if (exploring) setExplore(false);
    const btn = $('#run', card), stop = $('#stop', card), brun = $('#brun', brw);
    bexp.disabled = true; bIco(brun, 'stop', 'Detener'); stop.hidden = false; if (document.activeElement === btn) stop.focus({ preventScroll: true });
    $('.reqs .rmsg', card)?.remove(); if (ans.done) $('.fb', card)?.remove();
    btn.disabled = true; btn.classList.add('busy'); btn.innerHTML = '<span class="spin" aria-hidden="true"></span>Ejecutando…';
    olog.innerHTML = ''; ostat.textContent = ''; ostat.className = '';
    $$('#reqs li', card).forEach(li => { li.className = ''; $('.rtip', li).hidden = true; });
    // si se detiene, lo que siga llegando del motor se ignora; un paso nuevo corta el código que siga corriendo
    const live = Object.fromEntries(Object.entries(ui).map(([k, f]) => [k, x => { if (!signal.aborted) return f(x); if (k === 'step') throw new Error('Ejecución detenida'); }]));
    const code = ta.value, opts = { delay: 170, signal, label: Lang.label };
    const exec = (async () => multi ? Engine.executeBdd(files.map(f => ({ name: f.name, code: f.code })), APPS[q.app], stage(), live, opts) : Engine.execute(code, APPS[q.app], stage(), live, opts))()
      .catch(e => ({ code, tests: [], error: e.message }));
    const res = await Promise.race([exec, new Promise(ok => signal.addEventListener('abort', () => setTimeout(ok, 300)))]);
    job = null;
    if (life.signal.aborted) return;   // se cambió de pregunta o de página: esta ejecución no cuenta
    const onStop = document.activeElement === stop;
    stop.hidden = true; bexp.disabled = false; bIco(brun, 'play', 'Ejecutar el test');
    btn.disabled = false; btn.classList.remove('busy'); btn.textContent = multi ? 'Ejecutar cucumber-js' : 'Ejecutar test';
    if (onStop) btn.focus({ preventScroll: true });
    { const last = !signal.aborted && res.tests?.at(-1)?.run?.app; setExplore(true, last || undefined); }   // la página que quedó se puede seguir usando
    if (signal.aborted) { ostat.textContent = 'Detenido'; olog.insertAdjacentHTML('beforeend', '<li class="muted">Detuviste la ejecución. No cuenta como intento.</li>'); olog.scrollTop = olog.scrollHeight; return; }
    if (res.error) { const li = document.createElement('li'); li.className = 'st-fail'; li.innerHTML = `<span class="si">✕</span><pre class="err">${escH(res.error)}</pre>`; olog.appendChild(li); }
    { const why = explainError([res.error, ...res.tests.filter(t => !t.ok).map(t => t.error)].filter(Boolean).join('\n'));   // el error en palabras simples
      if (why) olog.insertAdjacentHTML('beforeend', `<li class="why"><b>Qué revisar</b><p>${why}</p></li>`); }
    const passed = Engine.H.allOk(res);
    let allReq = passed;
    $$('#reqs li', card).forEach((li, i) => {
      let ok = false; try { ok = passed && !!q.reqs[i].f(res, Engine.H, q); } catch { ok = false; }
      li.className = ok ? 'ok' : 'bad'; if (!ok) allReq = false;
      $('.rtip', li).hidden = ok || !passed;   // cómo cumplirlo: solo cuando el test ya pasa y falta este requisito
    });
    const nT = res.tests.length, nOk = res.tests.filter(t => t.ok).length;
    const unit = multi ? ['escenario', 'escenarios'] : ['test', 'tests'];
    ostat.textContent = res.error ? 'No se pudo ejecutar' : `${nOk} de ${nT} ${nT === 1 ? unit[0] : unit[1]} ${nT === 1 || nOk === 1 ? 'pasó' : 'pasaron'}`;
    ostat.className = passed ? 'ok' : 'bad';
    if (!passed) $$('#reqs li', card).forEach(li => li.className = 'wait');
    const box = $('.reqs', card);
    box.insertAdjacentHTML('beforeend', allReq ? '<p class="rmsg ok">Todo en orden: el test pasa y cumple los requisitos.</p>'
      : passed ? '<p class="rmsg bad">El test pasa, pero no cumple todos los requisitos de la tarea.</p>'
      : '<p class="rmsg bad">Primero haz que el test pase. Lee el error en rojo: dice qué esperaba Playwright y qué encontró.</p>');
    ans.done = true; ans.ok = ans.ok || allReq; ans.tries = (ans.tries || 0) + 1; ans.last = allReq;
    if (!allReq) ans.fails = (ans.fails || 0) + 1;
    const hadHint = !$('#hint', card).disabled; drawHint();
    if (!allReq && !hadHint && !$('#hint', card).disabled) toast('Se desbloqueó la pista de este ejercicio.');
    changed();
  }
  $('#run', card).onclick = run;
}

/* ---------- celebración breve al aprobar (sin movimiento si la persona lo pidió así en su sistema) ---------- */
function celebrate(big) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelector('.fiesta')?.remove();
  const box = document.createElement('div'); box.className = 'fiesta'; box.setAttribute('aria-hidden', 'true');
  const cols = ['#7cf0d0', '#8fa8ff', '#d58cff', '#ffd166', '#3b82f6'], n = big ? 120 : 60;
  for (let i = 0; i < n; i++) {
    const b = document.createElement('i'), x = Math.random() * 100, dx = (Math.random() - .5) * 40, d = 1.6 + Math.random() * 1.4;
    b.style.cssText = `left:${x}vw;background:${cols[i % cols.length]};--dx:${dx}vw;--r:${Math.round(Math.random() * 720 - 360)}deg;animation-duration:${d}s;animation-delay:${Math.random() * (big ? .9 : .4)}s;width:${6 + Math.random() * 6}px;height:${8 + Math.random() * 8}px;border-radius:${Math.random() < .3 ? '50%' : '2px'}`;
    box.append(b);
  }
  document.body.append(box); setTimeout(() => box.remove(), big ? 4200 : 3400);
}

/* lo que respondió la persona en su intento (sin revelar la respuesta correcta de lo que falló) */
function myAnswer(id, q, r) {
  if (!r || !r.done) return '';
  const pre = c => `<pre><code>${escH(c)}</code></pre>`;
  if ((q.type === 'mc' || q.type === 'multi') && r.sel) return `<ul class="rv-opts">${r.sel.map(i => `<li>${q.opts[i] ?? ''}</li>`).join('')}</ul>`;
  if (q.type === 'bug' && r.sel) { return `<ul class="rv-opts">${r.sel.map(i => `<li><code>${i < 0 ? 'Una línea que solo existe en TypeScript' : escH(q.lines[q._map ? q._map.indexOf(i) : i] ?? '')}</code></li>`).join('')}</ul>`; }
  if (q.type === 'blanks' && r.vals) { let n = 0; return `<pre><code>${q.code.split(/\[\[(.+?)\]\]/).map((p, i) => i % 2 ? `<mark class="${''}">${escH(r.vals[n++] || '___')}</mark>` : escH(p)).join('')}</code></pre>`; }
  if (q.type === 'order' && r.cur) { const raw = q._raw?.items || q.items; return pre(r.cur.map(i => raw[i]).join('\n')); }
  if (q.type === 'code') { const b = id + '-' + q.q, k = Lang.isTS() ? b + '@ts' : b; const c = q.files ? q.files.map(f => S.drafts[k + '::' + f.name] !== undefined ? `<p class="small">${escH(f.label || f.name)}</p>` + pre(S.drafts[k + '::' + f.name]) : '').join('') : S.drafts[k] !== undefined ? pre(S.drafts[k]) : ''; return c || '<p class="small">Tu código no está guardado en este lenguaje.</p>'; }
  return '';
}

/* ---------- resultado ---------- */
let waitTimer = null;
function finish(id) {
  const a = attempt(id), r = score(id);
  a.done = true; a.u = stamp(a.u);
  S.best[id] = Math.max(S.best[id] ?? 0, r.pct);
  if (r.pass) S.passed[id] = true;
  save(true); showResult(id, true); focusOn($('.rtext h2'));
  if (r.pass) celebrate(SECTIONS.every(x => S.passed[x.id]));
}
function showResult(id, fresh) {
  closeLab();
  const s = sec(id), a = attempt(id), r = score(id), ok = r.pass, pct = Math.round(r.pct * 100);
  // el resultado y la aprobación siempre coinciden, también si las respuestas llegaron de dos equipos
  if (ok && !S.passed[id]) { S.passed[id] = true; S.best[id] = Math.max(S.best[id] ?? 0, r.pct); save(true); }
  const nx = sec(id + 1), before = !ok && S.passed[id];
  const why = [];
  if (r.co < r.coN) why.push(`te faltan ${r.coN - r.co} de ${r.coN} tests por hacer funcionar`);
  if (r.th < r.need) why.push(`en teoría tuviste ${r.th} de ${r.thN} y necesitas ${r.need}`);
  main.innerHTML = sectionHead(s, 'q') + `
  <div class="result ${ok ? 'ok' : 'bad'}">
    <div class="rscore"><span class="big">${pct}%</span><span>Tests: ${r.co} de ${r.coN}</span><span>Teoría: ${r.th} de ${r.thN}</span></div>
    <div class="rtext">
      <h2>${ok ? (nx ? `Aprobaste. Se abrió «${nx.title}»` : 'Aprobaste la última sección') : before ? 'Esta vez no alcanzó, pero la sección sigue aprobada' : 'Todavía no apruebas esta sección'}</h2>
      <p>${ok ? (nx ? (window.Curso.user ? 'Tu progreso se guarda en tu cuenta.' : 'Tu progreso quedó guardado en este navegador.') : 'Terminaste el curso completo. Ahora practica automatizando un caso real de tu trabajo.') : `${before ? `Tu mejor resultado sigue siendo ${Math.round(S.best[id] * 100)}%. ` : ''}Para aprobar necesitas todos los tests funcionando y ${r.need} de ${r.thN} en teoría: ${why.join(' y ')}. Repasa las lecciones; el próximo intento traerá otras preguntas de teoría y tus tests quedan guardados, aunque hay que volver a ejecutarlos.`}</p>
      <div class="ract">
        ${ok && nx ? `<a class="btn" href="#seccion-${nx.id}">Ir a la sección ${nx.id}</a>` : ''}
        ${ok && SECTIONS.every(x => S.passed[x.id]) ? '<a class="btn" href="#certificado">Descargar tu certificado</a>' : ''}
        ${!ok ? `<a class="btn ghost" href="#seccion-${id}">Repasar lecciones</a>` : ''}
        <button class="btn ${ok ? 'ghost' : ''}" id="retry">Repetir evaluación</button>
      </div>
      <p class="small" id="waitMsg" hidden></p>
    </div>
  </div>
  <ol class="rlist">${a.qs.map((qi, k) => { const q = s.quiz[qi], good = a.ans[k]?.ok, mine = myAnswer(id, q, a.ans[k]); return `<li class="${good ? 'ok' : 'bad'}"><span class="si">${good ? '✓' : '✕'}</span><div>${q.final ? 'Desafío final: ' : q.type === 'code' ? 'Test: ' : ''}${q.q.replace(/<[^>]+>/g, '')}${mine ? `<details class="mine"><summary>Tu respuesta</summary>${mine}</details>` : ''}</div></li>`; }).join('')}</ol>`;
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
    const k = ak(id); S.att[k] = newAttempt(id, S.att[k]); S.att[k].cur = 0;
    save(true); showQuiz(id); focusOn($('.qq'));
  };
  renderTop();
  if (fresh && ok) $('.result').classList.add('pop');
}

/* ---------- acceso administrador ---------- */
function fnv(s) { let h = 0x811c9dc5; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16); }
const dlg = $('#adm');
const RESET_TXT = () => window.Curso.user ? 'Borrar mi progreso (también en mi cuenta)' : 'Borrar progreso de este navegador';
$('#admOpen').onclick = () => {
  $('#admReset').textContent = RESET_TXT(); $('#admReset').dataset.sure = '';
  $('#admIn').hidden = S.admin; $('#admOut').hidden = !S.admin; $('#admErr').hidden = true; $('#admPass').value = '';
  dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', '');
  if (!S.admin) $('#admPass').focus();
};
$('#admClose').onclick = () => dlg.close();
$('#admForm').onsubmit = e => {
  e.preventDefault();
  if (fnv($('#admPass').value.trim()) === ADMIN_HASH) { S.admin = S.clave = true; save(); dlg.close(); toast('Modo administrador activo: todas las secciones abiertas.'); route(); }
  else { $('#admErr').hidden = false; }
};
$('#admExit').onclick = () => { S.admin = false; delete S.clave; save(); dlg.close(); toast('Saliste del modo administrador.'); go('inicio'); route(); };
$('#admReset').onclick = e => {
  const b = e.currentTarget;
  if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Se borrará todo el progreso. Confirmar'; return; }
  // resetSeen marca el borrado para que otra pestaña o equipo no lo deshaga
  S = cleanState({ admin: S.admin, clave: S.clave, owner: S.owner, lang: S.lang, langT: S.langT, resetSeen: stamp(S.resetSeen) }); lessonIdx = {}; save(true); dlg.close(); b.dataset.sure = ''; go('inicio'); route();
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

/* tiempo de estudio: cuenta solo con la pestaña visible, actividad reciente y, en el sitio publicado, con la sesión iniciada */
{
  let last = Date.now(), tick = 0;
  // con dos ventanas a la vista, cada tramo de 15 segundos lo cuenta una sola: la primera que llega lo deja anotado aquí
  const TURN = 'pw-curso-qa.reloj';
  const myTurn = () => { try { const now = Date.now(), ago = now - (+localStorage.getItem(TURN) || 0); if (ago >= 0 && ago < 14000) return false; localStorage.setItem(TURN, now); } catch {} return true; };
  ['pointerdown', 'keydown', 'scroll', 'mousemove', 'touchstart'].forEach(ev => addEventListener(ev, () => { last = Date.now(); }, { passive: true }));
  setInterval(() => {
    if (document.visibilityState !== 'visible' || Date.now() - last > 120000) return;
    const C = window.Curso; if (C.connecting || C.requireLogin && (!C.user || C.loading) || !myTurn()) return;
    pull(); if (C.user && S.owner !== C.user.uid) return;
    const T = (S.time ||= { total: 0, sec: {}, days: {} }), m = location.hash.match(/^#(?:seccion|evaluacion|clase)-(\d)$/), day = dayCL();
    T.total += 15; if (m) T.sec[m[1]] = (T.sec[m[1]] || 0) + 15; T.days[day] = (T.days[day] || 0) + 15;
    const keep = Object.keys(T.days).sort().slice(-30); for (const d of Object.keys(T.days)) if (!keep.includes(d)) delete T.days[d];
    // siempre en este navegador, para que otra ventana siga desde aquí; a la nube cada 5 minutos (o antes, junto con otro guardado) para cuidar la cuota de Firebase
    if (++tick % 20 === 0) save(); else store();
  }, 15000);
}
const fmtT = sec => { sec = Math.round(sec || 0); if (sec < 60) return sec ? '<1 min' : '–'; const n = Math.round(sec / 60), h = Math.floor(n / 60), m = n % 60; return h ? `${h} h ${m} min` : `${m} min`; };

/* menú de opciones: hoja de referencia y reiniciar mi avance */
{
  const ob = $('#optBtn'), ol = $('#optList'), rb = $('#resetMine'), rn = $('#resetNote'), lb = $('#langMine');
  const items = () => $$('[role=menuitem]:not(:disabled)', ol);
  // sin sesión (o mientras se carga) no hay nada propio que reiniciar: el avance está en la cuenta
  const locked = () => { const C = window.Curso; return C.connecting || C.requireLogin && (!C.user || C.loading); };
  const paint = () => {
    lb.textContent = Lang.isTS() ? 'Ver el código en JavaScript' : 'Ver el código en TypeScript';
    rb.classList.remove('sure'); rb.textContent = 'Reiniciar mi avance'; rb.disabled = locked();
    rn.hidden = !rb.disabled; rn.textContent = 'Inicia sesión para reiniciar tu avance.';
  };
  // cuelga del botón, pero nunca se sale de la pantalla
  const place = () => { if (ol.hidden) return; ol.style.right = ''; const x = ol.getBoundingClientRect().left; if (x < 12) ol.style.right = x - 12 + 'px'; };
  const shut = back => { if (back === true) ob.focus(); ol.hidden = true; ob.setAttribute('aria-expanded', 'false'); };
  ob.onclick = e => { e.stopPropagation(); if (!ol.hidden) return shut(); paint(); ol.hidden = false; place(); ob.setAttribute('aria-expanded', 'true'); items()[0].focus(); };
  ol.onclick = e => e.stopPropagation();
  ol.querySelector('a').onclick = shut;
  lb.onclick = () => { shut(true); setLang(Lang.isTS() ? 'js' : 'ts'); };
  addEventListener('resize', place);
  document.addEventListener('click', () => { if (!ol.hidden) shut(); });
  ol.addEventListener('keydown', e => {
    const l = items(), i = l.indexOf(document.activeElement), to = { ArrowDown: i + 1, ArrowUp: i < 0 ? -1 : i - 1, Home: 0, End: -1 }[e.key];
    if (to !== undefined) { e.preventDefault(); l.at(to % l.length).focus(); }
    else if (e.key === 'Escape' || e.key === 'Tab') shut(true);   // con Tab el foco sigue desde el botón
  });
  rb.onclick = () => {
    if (locked()) return paint();
    if (!rb.classList.contains('sure')) {
      rb.classList.add('sure'); rb.textContent = 'Sí, borrar todo mi avance'; rn.hidden = false;
      rn.textContent = `Se borran tus secciones aprobadas, intentos, código guardado y tiempo de estudio${S.owner ? ', en todos los equipos donde uses tu cuenta' : ' de este navegador'}. No se puede deshacer.`;
      return;
    }
    // resetSeen marca el borrado para que otra pestaña o equipo no lo deshaga
    S = cleanState({ admin: S.admin, clave: S.clave, owner: S.owner, lang: S.lang, langT: S.langT, resetSeen: stamp(S.resetSeen) }); lessonIdx = {}; save(true);
    shut(); go('inicio'); toast('Listo: tu avance se reinició. Empiezas desde la sección 1.');
  };
}

/* ---------- arranque ---------- */
const start = d => { load(d); route(); };
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? null);
}
