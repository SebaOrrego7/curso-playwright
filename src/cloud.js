/* ===== Cuenta de Google y progreso en la nube (Firebase) =====
   Solo funciona cuando el curso se abre desde un sitio web autorizado (GitHub Pages).
   Si Firebase no carga (archivo local, sin internet), el curso sigue guardando en el navegador. */
const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyB3fKmlm14q1iAmTI7UC_dPkg3PaRggD0c',
  authDomain: 'curso-playwright.firebaseapp.com',
  projectId: 'curso-playwright',
  storageBucket: 'curso-playwright.firebasestorage.app',
  messagingSenderId: '821843276360',
  appId: '1:821843276360:web:1174d1dce9e08308149e7d'
};
const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
// Asistente IA (Gemini gratis con Firebase AI Logic). La clave del sitio de reCAPTCHA es pública: protege la IA con App Check.
const RECAPTCHA_SITE_KEY = '';
const AI_MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
const AI_DAILY = 40; // mensajes por persona al día, para cuidar la cuota gratuita
const C = window.Curso;
const box = document.getElementById('authBox');
const team = document.getElementById('teamLink');
const note = document.getElementById('saveNote');
const adm = document.getElementById('admToggle');
const PREF = 'pw-curso-qa.admin-cuenta';
// la cuenta super admin se reconoce por un hash del correo (el correo no queda escrito en la página)
const SUPER = '23rgvvn2dac';
C.isSuperEmail = m => !!m && cyrb53(String(m).trim().toLowerCase()) === SUPER;
const drawAdm = () => { const on = !!C.S.admin; adm.setAttribute('aria-pressed', on); adm.textContent = on ? 'Modo admin: sí' : 'Modo admin: no'; };
C.onTop = () => { if (!adm.hidden) drawAdm(); };
adm.onclick = () => { const on = !C.S.admin; localStorage.setItem(PREF, on ? 'on' : 'off'); C.setAdmin(on); drawAdm(); C.toast(on ? 'Modo administrador activado: todo abierto y con soluciones.' : 'Modo administrador desactivado: ves el curso como un alumno.'); };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const G = '<svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

async function start() {
  // solo en el sitio publicado (o en pruebas locales); en otros lugares el progreso queda en el navegador
  if (!C || !/(^|\.)github\.io$|^curso-playwright\.(web\.app|firebaseapp\.com)$|^localhost$|^127\.0\.0\.1$/.test(location.hostname)) return;
  let fb;
  try {
    fb = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')]);
  } catch { return; } // sin acceso a Firebase: se queda el guardado local
  const [{ initializeApp }, A, F] = fb;
  C.requireLogin = true; C.refresh();
  const app = initializeApp(FIREBASE_CONFIG);
  if (RECAPTCHA_SITE_KEY) {
    try { const AC = await import(SDK + 'firebase-app-check.js'); AC.initializeAppCheck(app, { provider: new AC.ReCaptchaV3Provider(RECAPTCHA_SITE_KEY), isTokenAutoRefreshEnabled: true }); }
    catch (e) { console.warn('App Check', e); }
  }
  setupChat(app);
  const auth = A.getAuth(app);
  const db = F.getFirestore(app);
  let user = null, timer = null, ready = false;

  const clean = s => { const o = JSON.parse(JSON.stringify(s)); delete o.admin; delete o.owner; return o; };
  const summary = s => ({ aprobadas: Object.keys(s.passed || {}).filter(k => s.passed[k]).map(Number), mejor: s.best || {}, vistas: s.seen || {}, fallas: s.stats || {}, tiempo: tiempo(s.time) });
  function tiempo(t) {
    if (!t) return { total: 0, sec: {}, semana: 0 };
    const from = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
    return { total: t.total || 0, sec: t.sec || {}, semana: Object.entries(t.days || {}).filter(([d]) => d >= from).reduce((n, [, v]) => n + v, 0) };
  }
  function merge(local, cloud) {
    const o = JSON.parse(JSON.stringify(cloud));
    for (const k of ['passed', 'studied']) for (const [id, v] of Object.entries(local[k] || {})) if (v) (o[k] ||= {})[id] = true;
    for (const k of ['best', 'seen']) for (const [id, v] of Object.entries(local[k] || {})) (o[k] ||= {})[id] = Math.max(o[k][id] ?? -1, v);
    o.drafts = { ...(local.drafts || {}), ...(cloud.drafts || {}) };
    o.att = { ...(local.att || {}), ...(cloud.att || {}) };
    if (local.time) { const t = (o.time ||= { total: 0, sec: {}, days: {} }); t.total = Math.max(t.total || 0, local.time.total || 0);
      for (const k of ['sec', 'days']) for (const [id, v] of Object.entries(local.time[k] || {})) (t[k] ||= {})[id] = Math.max(t[k][id] || 0, v); }
    for (const [k, v] of Object.entries(local.stats || {})) { const c = (o.stats ||= {})[k]; o.stats[k] = c ? { n: Math.max(c.n, v.n), f: Math.max(c.f, v.f) } : v; }
    return o;
  }
  // si el administrador reinició el progreso de esta persona, se respeta antes de volver a guardar
  function applyReset(data) {
    if (!data?.reinicio || data.reinicio === C.S.resetSeen) return false;
    C.replace({ owner: user.uid, admin: C.S.admin, resetSeen: data.reinicio });
    C.toast('El administrador reinició tu progreso del curso.');
    return true;
  }
  async function push() {
    if (!user || !ready) return;
    try {
      const cur = await F.getDoc(F.doc(db, 'progreso', user.uid));
      if (cur.exists()) applyReset(cur.data());
      const s = clean(C.S);
      await F.setDoc(F.doc(db, 'progreso', user.uid), {
        nombre: user.displayName || '', correo: user.email || '', foto: user.photoURL || '',
        estado: JSON.stringify(s), resumen: summary(s), reinicio: s.resetSeen || null, actualizado: F.serverTimestamp()
      });
      note.textContent = `Tu progreso se guarda en tu cuenta (${user.email}).`;
    } catch (e) { note.textContent = 'No se pudo guardar en la nube. Tu progreso sigue en este navegador.'; console.warn(e); }
  }
  C.onSave = () => { if (!user || !ready) return; clearTimeout(timer); timer = setTimeout(push, 1500); };
  addEventListener('pagehide', () => { if (timer) { clearTimeout(timer); push(); } });

  C.fetchTeam = async () => {
    const snap = await F.getDocs(F.collection(db, 'progreso'));
    return snap.docs.map(d => ({ id: d.id, ...d.data(), actualizado: d.data().actualizado?.toDate?.() || null }));
  };
  // clase en vivo: un documento que todos leen y solo el administrador escribe
  let liveOff = null;
  C.setLive = async (on, seccion) => { await F.setDoc(F.doc(db, 'config', 'clase'), { activa: !!on, seccion: +seccion, actualizado: F.serverTimestamp() }); };
  function watchLive(u) {
    liveOff?.(); liveOff = null;
    if (!u) return C.onLive(null);
    try { liveOff = F.onSnapshot(F.doc(db, 'config', 'clase'), d => { const v = d.exists() ? d.data() : null; C.onLive(v?.activa ? { seccion: v.seccion } : null); }, () => C.onLive(null)); }
    catch { C.onLive(null); }
  }
  C.fetchAdmins = async () => { const d = await F.getDoc(F.doc(db, 'config', 'admins')); return d.exists() ? (d.data().correos || []).map(x => String(x).toLowerCase()) : []; };
  C.setAdmins = async list => { await F.setDoc(F.doc(db, 'config', 'admins'), { correos: [...new Set(list)], actualizado: F.serverTimestamp() }); };
  C.resetUser = async uid => {
    const ref = F.doc(db, 'progreso', uid), cur = await F.getDoc(ref), d = cur.exists() ? cur.data() : {};
    const stamp = Date.now();
    await F.setDoc(ref, { nombre: d.nombre || '', correo: d.correo || '', foto: d.foto || '', estado: JSON.stringify({ resetSeen: stamp }), resumen: { aprobadas: [], mejor: {}, vistas: {}, fallas: {} }, reinicio: stamp, actualizado: F.serverTimestamp() });
    if (uid === user?.uid) C.replace({ owner: uid, admin: C.S.admin, resetSeen: stamp });
  };

  C.signIn = async () => {
    try { await A.signInWithPopup(auth, new A.GoogleAuthProvider()); return true; }
    catch (e) { if (!/popup-closed|cancelled-popup|user-cancelled/.test(e.code || '')) C.toast('No se pudo iniciar sesión: ' + (e.code || e.message)); return false; }
  };
  function draw() {
    box.hidden = false;
    if (!user) {
      box.innerHTML = `<button type="button" class="gbtn" id="gIn">${G}Iniciar sesión</button>`;
      box.querySelector('#gIn').onclick = async () => {
        const gb = box.querySelector('#gIn'); gb.disabled = true; gb.innerHTML = '<span class="spin" aria-hidden="true"></span>Conectando…';
        await C.signIn();
        if (!user) draw();
      };
      note.textContent = 'Inicia sesión con Google para entrar al curso: tu progreso se guarda en tu cuenta.';
    } else {
      const first = (user.displayName || user.email || '').split(' ')[0];
      box.innerHTML = `<span class="who">${user.photoURL ? `<img src="${esc(user.photoURL)}" alt="" referrerpolicy="no-referrer">` : ''}${esc(first)}</span><button type="button" class="linkbtn" id="gOut">Salir</button>`;
      box.querySelector('#gOut').onclick = async () => {
        clearTimeout(timer); await push(); await A.signOut(auth);
        C.replace({}); C.toast('Cerraste sesión. Tu progreso quedó guardado en tu cuenta.');
      };
    }
  }

  A.onAuthStateChanged(auth, async u => {
    user = u; ready = false; team.hidden = true; adm.hidden = true; C.role = null; C.user = u ? { name: u.displayName || '' } : null;
    C.authKnown = true;
    chatAuth(u);
    draw();
    watchLive(u);
    if (!u) return C.refresh();
    try {
      const snap = await F.getDoc(F.doc(db, 'progreso', u.uid));
      const cloud = snap.exists() ? JSON.parse(snap.data().estado || '{}') : null;
      const local = C.S;
      // el progreso local se suma a la cuenta solo si no pertenece a otra persona ni fue reiniciado por el administrador
      const reset = snap.exists() && snap.data().reinicio && snap.data().reinicio !== local.resetSeen;
      const mine = !reset && (!local.owner || local.owner === u.uid);
      const next = cloud ? (mine ? merge(local, cloud) : cloud) : (mine ? clean(local) : {});
      next.owner = u.uid; next.admin = mine ? local.admin : false;
      ready = true;
      C.replace(next);
      push();
      C.toast(cloud ? `Hola ${(u.displayName || '').split(' ')[0]}, cargamos tu progreso.` : 'Listo: desde ahora tu progreso se guarda en tu cuenta.');
    } catch (e) {
      note.textContent = 'No se pudo leer tu progreso de la nube. Por ahora se guarda en este navegador.'; console.warn(e);
    }
    // solo una cuenta administradora (según las reglas de Firestore) puede leer a todos: esa cuenta entra en modo administrador
    try {
      await C.fetchTeam(); team.hidden = false; adm.hidden = false;
      C.role = C.isSuperEmail(u.email) ? 'super' : 'admin';
      const off = localStorage.getItem(PREF) === 'off';
      if (!off && !C.S.admin) C.setAdmin(true);
      drawAdm();
    } catch { team.hidden = true; adm.hidden = true; }
  });
}
start();

/* ===== Chat con la IA ===== */
let chatAuth = () => {};
function setupChat(app) {
  const fab = document.getElementById('aiFab'), pane = document.getElementById('aiPane');
  const log = pane.querySelector('.ai-log'), form = pane.querySelector('form'), ta = pane.querySelector('textarea'), send = pane.querySelector('.ai-send');
  let who = null, model = null, chat = null, busy = false, mi = 0;
  const KEYD = 'pw-curso-qa.ia-dia';
  const blocked = () => /^#evaluacion-/.test(location.hash);
  const md = t => esc(t)
    .replace(/```[a-z]*\n?([\s\S]*?)```/g, (_, x) => `<pre><code>${x.replace(/\n$/, '')}</code></pre>`)
    .replace(/`([^`\n]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
    .replace(/^\s*[-*] (.+)$/gm, '<li>$1</li>').replace(/(<li>[\s\S]*?<\/li>)(?!\s*<li>)/g, '<ul>$1</ul>')
    .replace(/\n{2,}/g, '<br><br>').replace(/(?<!>)\n(?!<)/g, '<br>')
    .replace(/(<br>)+(?=<pre|<ul)/g, '').replace(/(<\/pre>|<\/ul>)(<br>)+/g, '$1');
  const where = () => { const m = location.hash.match(/(\d)/), s = m && SECTIONS.find(x => x.id === +m[1]); return s ? `El alumno está en la sección ${s.id}: «${s.title}».` : 'El alumno está en la portada del curso.'; };
  const SYS = `Eres el asistente de PlayLabQA, un curso en español para QA funcionales que aprenden a automatizar con Playwright y Cucumber.js (estructura con World, features, steps y pages).
Responde en español de Chile neutro, claro y breve (máximo unas 150 palabras salvo que pidan más), con ejemplos de código cortos en JavaScript cuando ayuden.
Solo respondes dudas de QA, testing, automatización, Playwright, Cucumber, JavaScript, Git, CI y desarrollo de software en general. Si preguntan otra cosa, di con amabilidad que solo ayudas con QA y desarrollo, y sugiere una pregunta relacionada.
No entregues soluciones completas de ejercicios de evaluación: guía con pistas y explica el concepto. No inventes APIs: si no estás seguro, dilo.`;
  const used = () => { try { const d = JSON.parse(localStorage.getItem(KEYD) || '{}'); return d.day === new Date().toDateString() ? d.n : 0; } catch { return 0; } };
  const bump = () => { try { localStorage.setItem(KEYD, JSON.stringify({ day: new Date().toDateString(), n: used() + 1 })); } catch {} };
  const add = (cls, html) => { const d = document.createElement('div'); d.className = 'ai-msg ' + cls; d.innerHTML = html; log.append(d); log.scrollTop = log.scrollHeight; return d; };
  const empty = () => {
    log.innerHTML = `<div class="ai-empty"><p><b>Hola${who ? ' ' + esc(who.split(' ')[0]) : ''}.</b> Pregúntame lo que quieras de QA, Playwright o Cucumber.</p>
      <div class="ai-sug">${['¿Qué localizador uso para un botón?', '¿Cómo espero a que algo termine de cargar?', 'Explícame el World de Cucumber', '¿Qué es un test intermitente?'].map(s => `<button type="button">${s}</button>`).join('')}</div></div>`;
    log.querySelectorAll('.ai-sug button').forEach(b => b.onclick = () => { ta.value = b.textContent; ask(); });
  };
  const sync = () => {
    const off = !who || blocked();
    fab.hidden = off;
    if (off && !pane.hidden) close();
  };
  const open = () => { pane.hidden = false; fab.setAttribute('aria-expanded', 'true'); document.body.classList.add('ai-open'); if (!log.children.length) empty(); setTimeout(() => ta.focus(), 50); };
  const close = () => { pane.hidden = true; fab.setAttribute('aria-expanded', 'false'); document.body.classList.remove('ai-open'); fab.focus({ preventScroll: true }); };
  fab.onclick = () => pane.hidden ? open() : close();
  pane.querySelector('.ai-x').onclick = close;
  pane.querySelector('.ai-new').onclick = () => { chat = null; log.innerHTML = ''; empty(); ta.focus(); };
  pane.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 140) + 'px'; send.disabled = !ta.value.trim() || busy; });
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(); } });
  form.onsubmit = e => { e.preventDefault(); ask(); };
  addEventListener('hashchange', sync);
  chatAuth = u => { who = u ? (u.displayName || '') : null; chat = null; log.innerHTML = ''; sync(); };

  async function getChat() {
    if (chat) return chat;
    if (!model) {
      const AI = await import(SDK + 'firebase-ai.js');
      const ai = AI.getAI(app, { backend: new AI.GoogleAIBackend() });
      model = AI_MODELS.map(m => AI.getGenerativeModel(ai, { model: m, systemInstruction: SYS, generationConfig: { maxOutputTokens: 900, temperature: 0.4 } }));
    }
    return (chat = { i: 0, history: [] });
  }
  async function ask() {
    const q = ta.value.trim();
    if (!q || busy) return;
    if (blocked()) { close(); return; }
    if (used() >= AI_DAILY) { add('err', 'Llegaste al límite de preguntas de hoy. Mañana se renueva.'); return; }
    log.querySelector('.ai-empty')?.remove();
    add('me', esc(q));
    ta.value = ''; ta.style.height = 'auto'; busy = true; send.disabled = true;
    const out = add('bot typing', '<span class="ai-dots"><i></i><i></i><i></i></span>');
    try {
      const st = await getChat();
      let text = '', lastErr;
      for (let k = st.i; k < model.length; k++) {
        try {
          const s = model[k].startChat({ history: st.history });
          const r = await s.sendMessageStream(`${where()}\n\n${q}`);
          for await (const ch of r.stream) { text += ch.text(); out.classList.remove('typing'); out.innerHTML = md(text); log.scrollTop = log.scrollHeight; }
          st.i = k; lastErr = null; break;
        } catch (e) { lastErr = e; if (!/404|not found|429|quota|exhausted|unavailable|503/i.test(String(e.message || e))) break; }
      }
      if (lastErr) throw lastErr;
      st.history.push({ role: 'user', parts: [{ text: q }] }, { role: 'model', parts: [{ text }] });
      if (st.history.length > 16) st.history.splice(0, st.history.length - 16);
      bump();
    } catch (e) {
      console.warn('IA', e);
      const m = String(e.message || e);
      out.className = 'ai-msg err';
      out.textContent = /app.?check|403|permission|api.*not.*enabled|SERVICE_DISABLED/i.test(m)
        ? (C.S.admin ? 'El asistente aún no está activado en Firebase (AI Logic o App Check). Revisa los pasos que te dejé.' : 'El asistente todavía no está disponible. Inténtalo más tarde.')
        : /429|quota|exhausted/i.test(m) ? 'La IA está con mucha demanda ahora. Prueba de nuevo en un minuto.'
        : 'No pude responder. Revisa tu conexión e inténtalo otra vez.';
    }
    busy = false; send.disabled = !ta.value.trim();
    ta.focus();
  }
}
