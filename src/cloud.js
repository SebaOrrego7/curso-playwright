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
/* En Firebase Hosting (curso-playwright.web.app) el inicio de sesión va por redirección en el mismo sitio:
   no usa ventana emergente, así que funciona aunque una extensión de seguridad corte la comunicación entre ventanas. */
const HOSTED = /^curso-playwright\.(web\.app|firebaseapp\.com)$/.test(location.hostname);
if (HOSTED) FIREBASE_CONFIG.authDomain = location.hostname;
// Asistente IA (Gemini gratis con Firebase AI Logic). La clave del sitio de reCAPTCHA es pública: protege la IA con App Check.
const RECAPTCHA_SITE_KEY = '6LfcU04uAAAAABhDE1TfkpBNemkPpo7C7x43qVEI';   // clave del sitio de Fraud Defense (reCAPTCHA Enterprise, tipo Web, por puntuación): es pública
const AI_MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
const AI_WAIT = 30000; // espera máxima sin recibir nada de la IA
const AI_FIRST = 12000; // si la respuesta por partes no empieza en este tiempo, se pide completa (y este navegador lo recuerda)
let noStream = (() => { try { return localStorage.getItem('pw-curso-qa.ia-completa') === '1'; } catch { return false; } })();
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
// el navegador puede bloquear su almacenamiento o tenerlo lleno: la preferencia se conserva mientras la página esté abierta
let pref = null;
const getPref = () => { try { return pref ?? localStorage.getItem(PREF); } catch { return pref; } };
const setPref = v => { try { localStorage.setItem(PREF, v); pref = null; } catch { pref = v; } };
const drawAdm = () => { const on = !!C.S.admin; adm.setAttribute('aria-pressed', on); adm.textContent = on ? 'Modo admin: sí' : 'Modo admin: no'; };
C.onTop = () => { if (!adm.hidden) drawAdm(); };
adm.onclick = () => { const on = !C.S.admin; setPref(on ? 'on' : 'off'); C.setAdmin(on); drawAdm(); C.toast(on ? 'Modo administrador activado: todo abierto y con soluciones.' : 'Modo administrador desactivado: ves el curso como un alumno.'); };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const G = '<svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

const wait = ms => new Promise(ok => setTimeout(ok, ms));
const limit = (p, ms, fase = '') => Promise.race([p, wait(ms).then(() => { throw Object.assign(new Error('Sin respuesta de la nube'), { code: 'timeout', fase }); })]);
// texto comparable del progreso: mismas claves en el mismo orden
const text = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(x => [x, v[x]])) : v);
const PEND = 'pw-curso-qa.pend.';   // progreso que no alcanzó a subir, separado por cuenta
const TYPING = 10000, MAX_WAIT = 30000, REREAD = 300000;   // pausa antes de subir lo que se escribe, para no gastar la cuota de Firebase

async function start() {
  // solo en el sitio publicado (o en pruebas locales); en otros lugares el progreso queda en el navegador
  if (!C || !C.connecting) return;
  box.hidden = false; box.innerHTML = '<span class="spin" aria-hidden="true"></span>Conectando…';
  let late = false;   // si Firebase tarda, se deja estudiar sin sesión y no se interrumpe después
  const slow = setTimeout(() => {
    late = true; C.connecting = false; C.refresh();
    note.textContent = 'La conexión con tu cuenta está tardando. Mientras tanto, tu progreso se guarda en este navegador.';
    C.toast('La conexión con tu cuenta está tardando. Puedes estudiar: tu avance queda en este navegador.');
  }, 8000);
  let fb;
  try {
    fb = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')]);
  } catch { // sin acceso a Firebase: se queda el guardado local
    clearTimeout(slow); box.hidden = true; C.connecting = false; if (!late) C.refresh();
    note.textContent = 'No se pudo conectar con el inicio de sesión. Tu progreso se guarda en este navegador.';
    return;
  }
  const [{ initializeApp }, A, F] = fb;
  C.requireLogin = true;
  const app = initializeApp(FIREBASE_CONFIG);
  if (RECAPTCHA_SITE_KEY) {
    try { const AC = await import(SDK + 'firebase-app-check.js'); AC.initializeAppCheck(app, { provider: new AC.ReCaptchaEnterpriseProvider(RECAPTCHA_SITE_KEY), isTokenAutoRefreshEnabled: true }); }
    catch (e) { console.warn('App Check', e); }
  }
  setupChat(app);
  const auth = A.getAuth(app);
  if (HOSTED) A.getRedirectResult(auth).catch(e => { if (!/cancel|closed/.test(e.code || '')) C.toast('No se pudo iniciar sesión: ' + (e.code || e.message), 8000); });
  const db = F.getFirestore(app);
  let user = null, timer = null, since = 0, urgent = false, saved = null, fresh = false, fails = 0, queue = Promise.resolve(), roleKnown = false, readAt = 0;

  /* ---------- guardar: siempre se une con lo que hay en la nube ---------- */
  const clean = s => { const { admin, clave, owner, ...o } = C.cleanState(s); return o; };
  const mine = () => !!user && C.S.owner === user.uid;
  const pending = () => mine() && text(clean(C.S)) !== saved;
  const summary = s => ({ aprobadas: Object.keys(s.passed).map(Number), mejor: s.best, vistas: s.seen, fallas: s.stats || {}, tiempo: tiempo(s.time), intentos: Object.fromEntries(Object.entries(s.att || {}).filter(([k]) => /^\d+$/.test(k)).map(([k, a]) => [k, (a.n || 0) + 1])) });
  const whoOf = u => ({ nombre: (u.displayName || '').slice(0, 120), correo: u.email || '', foto: (u.photoURL || '').length <= 500 ? u.photoURL || '' : '' });
  function tiempo(t) {
    // por día y no sumados: el panel calcula los últimos 7 días cuando se abre
    return { total: t?.total || 0, sec: t?.sec || {}, dias: Object.fromEntries(Object.entries(t?.days || {}).sort().slice(-7)) };
  }
  const stampOf = v => typeof v === 'number' && Number.isSafeInteger(v) && v > 0 ? v : 0;
  function readCloud(data) {
    let o = {}; try { o = C.cleanState(JSON.parse(data.estado)); } catch {}
    // reinicio: marca que deja el administrador; lo guardado antes de ella no vuelve
    const r = Math.max(stampOf(data.reinicio), o.resetSeen || 0);
    return clean({ ...(r > (o.resetSeen || 0) ? {} : o), resetSeen: r });
  }
  async function once(force) {
    const u = user;
    if (!u) return;
    C.pull();
    if (!force && !pending()) return;
    const ref = F.doc(db, 'progreso', u.uid);
    let wrote = false;
    const next = await limit(F.runTransaction(db, async tx => {
      const snap = await tx.get(ref);
      // la transacción se puede repetir: si ya cambió la sesión, no se toca nada
      if (user !== u || !mine()) throw Object.assign(new Error('La sesión cambió'), { code: 'session' });
      const d = snap.exists() ? snap.data() : null, cloud = d && readCloud(d), o = clean(cloud ? C.mergeState(C.S, cloud) : C.S);
      const who = whoOf(u);
      const same = d && text(o) === text(cloud) && typeof d.estado === 'string' && Object.keys(who).every(k => d[k] === who[k]);
      wrote = !same;
      if (!same) tx.set(ref, { ...who, estado: JSON.stringify(o), resumen: summary(o), reinicio: o.resetSeen || null, actualizado: F.serverTimestamp() });
      return o;
    }), 8000);
    if (user !== u || !mine()) return;
    saved = text(next);
    if (wrote) putSummary(u, next);   // solo cuando cambió el progreso: abrir el curso no escribe nada
    // después de redibujar: si la evaluación se cierra por el reinicio, su propio aviso no tapa a este
    if (C.absorb(next) && !fresh) setTimeout(() => C.toast('Se reinició el progreso de tu cuenta.'));
    fresh = false; readAt = Date.now();
  }
  // copia liviana del avance en resumen/{uid}: el panel del equipo lee solo esto. Si falla (reglas viejas), el progreso ya quedó guardado igual
  let lastSum = '';
  function putSummary(u, o) {
    const data = { ...whoOf(u), resumen: summary(o) }, t = text(data);
    if (t === lastSum) return;
    F.setDoc(F.doc(db, 'resumen', u.uid), { ...data, actualizado: F.serverTimestamp() }).then(() => { if (user === u) lastSum = t; }, e => console.warn('resumen', e.code || e));
  }
  // de a uno: cada guardado espera al anterior. Falla (rechaza) si no quedó en la nube
  function sync(force) {
    clearTimeout(timer); timer = null; since = 0; urgent = false;
    return queue = queue.catch(() => {}).then(() => once(force));
  }
  async function push(force) {
    const u = user;
    try {
      await sync(force === true); if (user !== u || !u) return true;
      fails = 0; note.textContent = `Tu progreso se guarda en tu cuenta (${u.email}).`;
      if (!roleKnown) checkRole();
      return true;
    } catch (e) {
      if (user !== u || e.code === 'session') return false;
      note.textContent = 'No se pudo guardar en la nube. Tu progreso sigue en este navegador y lo volveremos a intentar.'; console.warn(e);
      if (!timer) timer = setTimeout(push, Math.min(15000 * 2 ** fails++, 300000));
      return false;
    }
  }
  C.onSave = now => {
    if (!mine()) return;
    if (timer && urgent) return;
    since ||= Date.now(); urgent = !!now;
    clearTimeout(timer); timer = setTimeout(push, now ? 300 : Math.max(0, Math.min(TYPING, since + MAX_WAIT - Date.now())));
  };
  // al ocultar o cerrar la pestaña se adelanta lo pendiente; si no alcanza, está en este navegador y se une al volver
  const flush = () => { if (timer && pending()) push(); };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flush();
    else if (mine() && Date.now() - readAt > REREAD) push(true);   // vuelve tras un rato: trae lo hecho en otro equipo o un reinicio
  });
  addEventListener('pagehide', flush);
  addEventListener('offline', () => { if (user) note.textContent = 'Sin conexión: tu progreso se guarda en este navegador y se sube cuando vuelva.'; });
  addEventListener('online', () => { if (user) push(); });
  const keep = s => { try { localStorage.setItem(PEND + s.owner, JSON.stringify(s)); } catch {} };
  const takeKept = uid => { try { const raw = localStorage.getItem(PEND + uid); localStorage.removeItem(PEND + uid); return raw && JSON.parse(raw); } catch { return null; } };

  /* ---------- administración ---------- */
  const low = x => String(x).trim().toLowerCase();
  const mails = d => { const c = d.exists() ? d.data().correos : null; return Array.isArray(c) ? c.filter(x => typeof x === 'string').map(low) : []; };
  const ADMINS = F.doc(db, 'config', 'admins');
  const row = d => { const v = d.data(); return { nombre: v.nombre, correo: v.correo, resumen: v.resumen, actualizado: v.actualizado?.toDate?.() || null, id: d.id }; };
  const FLAG = F.doc(db, 'config', 'resumen');
  // el resumen guardado junto al progreso, más los intentos (que los resúmenes antiguos no traen)
  const full = v => { const r = v.resumen && typeof v.resumen === 'object' ? v.resumen : {}; let n = {}; try { n = summary(readCloud(v)).intentos; } catch {} return { mejor: {}, vistas: {}, fallas: {}, ...r, aprobadas: Array.isArray(r.aprobadas) ? r.aprobadas.slice(0, 6) : [], intentos: n }; };
  // El panel lee la colección liviana «resumen». La primera vez (o con «Rehacer resúmenes») lee el progreso completo y crea los resúmenes.
  C.fetchTeam = async (rebuild) => {
    let rules = true;
    if (!rebuild) {
      try {
        const f = await F.getDocFromServer(FLAG);
        if (f.exists() && f.data().listo) return { rows: (await F.getDocsFromServer(F.collection(db, 'resumen'))).docs.map(row), modo: 'liviano' };
      } catch (e) { if (e.code !== 'permission-denied') throw e; rules = false; }
    }
    const docs = (await F.getDocsFromServer(F.collection(db, 'progreso'))).docs;
    if (rules) {
      try {
        for (let i = 0; i < docs.length; i += 400) {
          const b = F.writeBatch(db);
          docs.slice(i, i + 400).forEach(d => { const v = d.data(); b.set(F.doc(db, 'resumen', d.id), { nombre: String(v.nombre || '').slice(0, 120), correo: String(v.correo || '').slice(0, 320), foto: String(v.foto || '').slice(0, 500), resumen: full(v), actualizado: v.actualizado?.toDate ? v.actualizado : F.serverTimestamp() }); });
          await b.commit();
        }
        await F.setDoc(FLAG, { listo: true, actualizado: F.serverTimestamp() });
      } catch (e) { console.warn('resumen', e.code || e); rules = false; }
    }
    // el resumen se arma desde el progreso completo, así trae también los intentos
    return { rows: docs.map(d => ({ ...row(d), resumen: full(d.data()) })), modo: rules ? 'creado' : 'reglas' };
  };
  // el detalle de una persona: su progreso completo, ya limpio
  C.fetchStudent = async uid => { const d = await F.getDocFromServer(F.doc(db, 'progreso', uid)); return d.exists() ? readCloud(d.data()) : null; };
  // grupos del equipo: { lista: [{ id, nombre, color }], miembros: { uid: id } }. Los lee cualquier admin y solo el super admin los cambia.
  const GRUPOS = F.doc(db, 'config', 'grupos');
  C.fetchGroups = async () => { const d = await F.getDocFromServer(GRUPOS); return d.exists() ? d.data() : {}; };
  C.saveGroups = change => F.runTransaction(db, async tx => {
    const cur = await tx.get(GRUPOS), next = change(cur.exists() ? cur.data() : {});
    tx.set(GRUPOS, { lista: next.lista, miembros: next.miembros, actualizado: F.serverTimestamp() });
    return next;
  });
  C.fetchAdmins = async () => [...new Set(mails(await F.getDocFromServer(ADMINS)))];
  C.setAdminRole = (mail, on) => F.runTransaction(db, async tx => {
    const list = mails(await tx.get(ADMINS)).filter(x => x !== low(mail));
    tx.set(ADMINS, { correos: [...new Set(on ? [...list, low(mail)] : list)], actualizado: F.serverTimestamp() });
  });
  C.resetUser = async uid => {
    const ref = F.doc(db, 'progreso', uid), str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
    let w = {};
    const stamp = await F.runTransaction(db, async tx => {
      const cur = await tx.get(ref), d = cur.exists() ? cur.data() : {}; w = { nombre: str(d.nombre, 120), correo: str(d.correo, 320), foto: str(d.foto, 500) }; const r = Math.max(Date.now(), (readCloud(d).resetSeen || 0) + 1);
      tx.set(ref, { nombre: str(d.nombre, 120), correo: str(d.correo, 320), foto: str(d.foto, 500), estado: JSON.stringify({ resetSeen: r }), resumen: { aprobadas: [], mejor: {}, vistas: {}, fallas: {} }, reinicio: r, actualizado: F.serverTimestamp() });
      return r;
    });
    F.setDoc(F.doc(db, 'resumen', uid), { ...w, resumen: { aprobadas: [], mejor: {}, vistas: {}, fallas: {}, tiempo: { total: 0, sec: {}, dias: {} }, intentos: {} }, actualizado: F.serverTimestamp() }).catch(e => console.warn('resumen', e.code || e));
    if (uid === user?.uid && mine()) C.absorb({ resetSeen: stamp });
  };
  /* El rol sale de config/admins leído del servidor. Sin conexión o sin permiso para leerlo, nadie es administrador. */
  async function checkRole() {
    const u = user; let role = null;
    if (!u) return;
    try {
      const list = mails(await F.getDocFromServer(ADMINS));
      if (u.emailVerified) role = C.isSuperEmail(u.email) ? 'super' : list.includes(low(u.email)) ? 'admin' : null;
      roleKnown = true;
    } catch (e) { roleKnown = e.code === 'permission-denied'; }
    if (user === u) setRole(role);
  }
  function setRole(role) {
    C.role = role; team.hidden = adm.hidden = !role;
    // quien entró con la clave local («clave») sigue en ese modo; quien lo tenía por su rol, lo pierde con el rol
    const on = role ? getPref() !== 'off' : !!(C.S.admin && C.S.clave);
    if (on !== C.S.admin) C.setAdmin(on);
    drawAdm(); chatSync();
  }
  C.checkRole = checkRole;

  // clase en vivo: un documento que todos leen y solo el administrador escribe
  let liveOff = null;
  C.setLive = async (on, seccion) => { await F.setDoc(F.doc(db, 'config', 'clase'), { activa: !!on, seccion: +seccion, actualizado: F.serverTimestamp() }); };
  function watchLive(u) { // la promesa se cumple con el primer dato
    liveOff?.(); liveOff = null;
    if (!u) return C.onLive(null);
    return new Promise(ok => {
      const set = v => { if (user === u) C.onLive(v); ok(); };
      try { liveOff = F.onSnapshot(F.doc(db, 'config', 'clase'), d => { const v = d.exists() ? d.data() : null; set(v?.activa ? { seccion: v.seccion } : null); }, () => set(null)); }
      catch { set(null); }
    });
  }

  C.signIn = async () => {
    // Algunas extensiones de seguridad de empresa cortan el aviso que la ventana de Google le manda a la página:
    // la persona elige su cuenta, la ventana se cierra y la página no se entera. Se detecta y se explica qué hacer.
    if (HOSTED) { await A.signInWithRedirect(auth, new A.GoogleAuthProvider()); return true; }   // la página se va a Google y vuelve con la sesión
    const t0 = Date.now(); C.blocked = false;
    const blocked = code => {
      const msg = 'Elegiste tu cuenta, pero el navegador no dejó que la página recibiera el inicio de sesión. Suele pasar en computadores de empresa con extensiones de seguridad. Entra por https://curso-playwright.web.app, donde el inicio de sesión no usa ventana emergente.' + (code ? ` (${code})` : '');
      C.blocked = true; note.textContent = msg; C.toast(msg, 15000);
    };
    try {
      await Promise.race([A.signInWithPopup(auth, new A.GoogleAuthProvider()),
        new Promise((_, no) => setTimeout(() => no({ code: 'sin-respuesta' }), 120000))]);
      return true;
    } catch (e) {
      const code = e.code || '';
      if (auth.currentUser) return true;
      if (/popup-blocked/.test(code)) C.toast('Chrome bloqueó la ventana de Google. Toca el ícono de ventana bloqueada en la barra de direcciones, elige «Permitir siempre» y vuelve a intentarlo.', 12000);
      else if (/popup-closed|cancelled-popup|user-cancelled/.test(code)) { if (Date.now() - t0 > 6000) blocked(code); }
      else if (/sin-respuesta|network|internal-error|web-storage|unauthorized-domain/.test(code)) blocked(code);
      else C.toast('No se pudo iniciar sesión: ' + (code || e.message));
      return false;
    }
  };
  const out = document.getElementById('outDlg');
  async function leave(ok) {
    const s = C.S;
    if (!ok && mine()) keep(s);
    clearTimeout(timer); timer = null;
    await A.signOut(auth);
    C.replace({});
    C.toast(ok ? 'Cerraste sesión. Tu progreso quedó guardado en tu cuenta.' : 'Cerraste sesión. Lo que faltó subir se recupera al volver a entrar en este navegador.');
  }
  document.getElementById('outStay').onclick = () => out.close();
  document.getElementById('outGo').onclick = () => { out.close(); leave(false); };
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
      const b = box.querySelector('#gOut');
      b.onclick = async () => {
        const u = user; b.disabled = true; b.innerHTML = '<span class="spin" aria-hidden="true"></span>Guardando…';
        // lo local solo se borra cuando la nube confirmó; si falla o tarda, decide la persona
        const ok = await limit(push(), 5000).catch(() => false);
        if (user !== u) return;
        if (ok) return leave(true);
        b.disabled = false; b.textContent = 'Salir';
        if (!out.open) out.showModal();
      };
    }
  }

  A.onAuthStateChanged(auth, async u => {
    clearTimeout(slow); clearTimeout(timer); timer = null; since = 0; urgent = false;
    user = u; saved = null; fails = 0; roleKnown = false; team.hidden = true; adm.hidden = true; C.role = null;
    C.user = u ? { uid: u.uid, name: u.displayName || '', email: u.email || '' } : null;
    C.authKnown = true; C.connecting = false; C.loading = !!u && !late;
    if (out.open) out.close();
    chatAuth(u);
    draw();
    const live = watchLive(u);
    if (!u) {
      C.pull(); setRole(null);
      if (late) C.toast('Ya puedes iniciar sesión para guardar tu avance en tu cuenta.'); else C.refresh();
      return;
    }
    // el progreso de este navegador se suma a la cuenta solo si no es de otra persona
    const own = C.S.owner === u.uid;
    if (C.S.owner && !own) { keep(C.S); C.replace({ owner: u.uid }); }
    else if (!own) C.replace({ ...C.S, owner: u.uid, resetSeen: 0 });
    fresh = !own;
    const kept = takeKept(u.uid); if (kept) { fresh = false; C.absorb(kept); }
    // si la nube no contesta en unos segundos se sigue con lo local, y lo demás se une cuando llegue
    const read = push();
    const ok = await Promise.race([Promise.all([read, checkRole(), live]).then(([x]) => x), wait(4000)]);
    if (user !== u) return;
    const wasLate = late; late = false;
    if (C.loading || wasLate) { C.loading = false; C.refresh(); }   // si Firebase tardó, la página aún no sabe que entraste
    if (ok) C.toast(`Hola ${(u.displayName || '').split(' ')[0]}, ${wasLate ? 'ya estás en tu cuenta' : 'cargamos tu progreso'}.`);
    else if (!C.role && C.S.admin && !C.S.clave) setRole(null);
  });
}
start();

/* ===== Chat con la IA ===== */
let chatAuth = () => {}, chatSync = () => {};   // cambió la cuenta; cambió algo que muestra u oculta el botón
function setupChat(app) {
  const fab = document.getElementById('aiFab'), pane = document.getElementById('aiPane');
  const log = pane.querySelector('.ai-log'), form = pane.querySelector('form'), ta = pane.querySelector('textarea'), send = pane.querySelector('.ai-send');
  let who = null, model = null, chat = null, busy = null;   // who: { name } con sesión. busy: el AbortController de la pregunta en curso
  const KEYD = 'pw-curso-qa.ia-dia';
  // sin la clave de reCAPTCHA la IA no responde: el botón lo ven solo los administradores. Las pruebas locales la dan por activada con window.__chatListo
  const ready = () => !!RECAPTCHA_SITE_KEY || !!C.role || /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && window.__chatListo === true;
  const blocked = () => /^#evaluacion-/.test(location.hash);
  // el código (en bloque o dentro de una frase) se muestra tal cual; el formato se aplica solo al resto
  const md = t => {
    let out = '', i = 0;
    for (const m of t.matchAll(/```(?:[\w+#.-]*[ \t]*\r?\n)?([\s\S]*?)(?:```|$)/g)) { out += prose(t.slice(i, m.index)) + `<pre><code>${esc(m[1].replace(/\s+$/, ''))}</code></pre>`; i = m.index + m[0].length; }
    return out + prose(t.slice(i));
  };
  const prose = (t, code = []) => esc(t.trim().replace(/\0/g, '').replace(/(`{1,2})([^\n]+?)\1(?!`)/g, (_, q, x) => `\0${code.push(x) - 1}\0`))
    .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
    .replace(/^\s*[-*] (.+)$/gm, '<li>$1</li>').replace(/(<li>[\s\S]*?<\/li>)(?!\s*<li>)/g, '<ul>$1</ul>')
    .replace(/\n{2,}/g, '<br><br>').replace(/(?<!<\/(?:li|ul)>)\n(?!<\/?(?:li|ul)>)/g, '<br>')
    .replace(/(<br>)+(?=<ul)/g, '').replace(/(<\/ul>)(<br>)+/g, '$1')
    .replace(/\0(\d+)\0/g, (_, n) => `<code>${esc(code[n])}</code>`);
  const where = () => { const av = location.hash.match(/^#avanzado-([a-z]+)/), tm = av && AVANZADO.find(x => x.id === av[1]); const m = location.hash.match(/(\d)/), s = m && SECTIONS.find(x => x.id === +m[1]); const l = typeof Lang !== 'undefined' ? ` Escribe el código de los ejemplos en ${Lang.name()}, que es el lenguaje que eligió.` : ''; return (tm ? `El alumno ya aprobó el curso y está en el tema avanzado «${tm.title}».` : s ? `El alumno está en la sección ${s.id}: «${s.title}».` : 'El alumno está en la portada del curso.') + l; };
  const SYS = `Eres el asistente de PlayLabQA, un curso en español para QA funcionales que aprenden a automatizar con Playwright y Cucumber.js (estructura con World, features, steps y pages). En TypeScript, Cucumber.js carga los .ts con tsx (requireModule: ['tsx/cjs']), no con ts-node.
Responde en español de Chile neutro, claro y breve (máximo unas 150 palabras salvo que pidan más), con ejemplos de código cortos cuando ayuden (en TypeScript, salvo que el contexto diga JavaScript).
Solo respondes dudas de QA, testing, automatización, Playwright, Cucumber, TypeScript, JavaScript, Git, CI y desarrollo de software en general. Si preguntan otra cosa, di con amabilidad que solo ayudas con QA y desarrollo, y sugiere una pregunta relacionada.
No entregues soluciones completas de ejercicios de evaluación: guía con pistas y explica el concepto. No inventes APIs: si no estás seguro, dilo.
No saludes ni te presentes: la pantalla del chat ya saluda. Si el mensaje dice que es la primera pregunta de la conversación, puedes empezar con un saludo de una palabra; en las demás, responde directo.
En los ejemplos usa los localizadores que enseña el curso, en este orden: getByRole, getByLabel, getByPlaceholder, getByText, getByTestId. Usa page.locator() con CSS o XPath solo si te lo piden o si no hay otra opción, y dilo.
Adapta los ejemplos a la sección donde está el alumno: usa Cucumber (steps, World) solo si está en la sección 6 o si pregunta por Cucumber; en las demás secciones usa Playwright Test (test y expect).`;
  const used = () => { try { const d = JSON.parse(localStorage.getItem(KEYD) || '{}'); return d.day === new Date().toDateString() ? d.n : 0; } catch { return 0; } };
  const bump = () => { try { localStorage.setItem(KEYD, JSON.stringify({ day: new Date().toDateString(), n: used() + 1 })); } catch {} };
  const add = (cls, html) => { const d = document.createElement('div'); d.className = 'ai-msg ' + cls; d.innerHTML = html; log.append(d); log.scrollTop = log.scrollHeight; return d; };
  const empty = () => {
    log.innerHTML = `<div class="ai-empty"><p><b>Hola${who?.name ? ' ' + esc(who.name.split(' ')[0]) : ''}.</b> Pregúntame lo que quieras de QA, Playwright o Cucumber.</p>
      <div class="ai-sug">${['¿Qué localizador uso para un botón?', '¿Cómo espero a que algo termine de cargar?', 'Explícame el World de Cucumber', '¿Qué es un test intermitente?'].map(s => `<button type="button">${s}</button>`).join('')}</div></div>`;
    log.querySelectorAll('.ai-sug button').forEach(b => b.onclick = () => { ta.value = b.textContent; ask(); });
  };
  const sync = chatSync = () => {
    const off = !who || !ready() || blocked();
    fab.hidden = off;
    if (off && !pane.hidden) close();
  };
  let shut = 0;
  const open = () => { clearTimeout(shut); pane.classList.remove('closing'); pane.hidden = false; fab.setAttribute('aria-expanded', 'true'); document.body.classList.add('ai-open'); if (!log.children.length) empty(); ta.focus(); };
  const close = () => {
    if (pane.hidden || pane.classList.contains('closing')) return;
    fab.setAttribute('aria-expanded', 'false');
    const end = () => { clearTimeout(shut); pane.classList.remove('closing'); pane.hidden = true; document.body.classList.remove('ai-open'); fab.focus({ preventScroll: true }); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return end();
    pane.classList.add('closing'); shut = setTimeout(end, 210);
  };
  fab.onclick = () => pane.hidden || pane.classList.contains('closing') ? open() : close();
  pane.querySelector('.ai-x').onclick = close;
  pane.querySelector('.ai-new').onclick = () => { drop(); empty(); ta.focus(); };
  pane.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  const paintSend = () => { send.disabled = !ta.value.trim() || !!busy; };
  // descarta la conversación y la pregunta en curso, si hay
  const drop = () => { busy?.abort(); busy = chat = null; log.innerHTML = ''; paintSend(); };
  ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 140) + 'px'; paintSend(); });
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(); } });
  form.onsubmit = e => { e.preventDefault(); ask(); };
  addEventListener('hashchange', sync);
  chatAuth = u => { who = u && { name: u.displayName || '' }; ta.value = ''; ta.style.height = 'auto'; drop(); sync(); };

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
    ta.value = ''; ta.style.height = 'auto';
    const me = busy = new AbortController(), on = () => busy === me;   // deja de ser la actual con «Nueva conversación» o al cambiar de cuenta
    paintSend();
    const out = add('bot typing', '<span class="ai-dots"><i></i><i></i><i></i></span>');
    try {
      const st = await limit(getChat(), AI_WAIT, 'preparar el chat (App Check o carga de la librería de IA)');
      let text = '', lastErr;
      const t0 = Date.now();
      // si la red retiene la respuesta por partes, se usa directo el modelo liviano (flash-lite), que contesta más rápido
      for (let k = noStream ? Math.max(st.i, model.length - 1) : st.i; k < model.length; k++) {
        if (!on()) return;
        text = '';   // lo que alcanzó a decir el modelo anterior no se mezcla
        try {
          const msg = `${where()}${st.history.length ? '' : ' Es la primera pregunta de la conversación.'}\n\n${q}`;
          if (noStream) {   // en algunas redes la respuesta por partes nunca llega: se pide completa
            const r = await limit(model[k].startChat({ history: st.history }).sendMessage(msg), AI_WAIT * 1.5, 'respuesta completa del modelo ' + model[k].model);
            if (!on()) return;
            text = r.response.text();
            if (text.trim()) { out.classList.remove('typing'); out.innerHTML = md(text); log.scrollTop = log.scrollHeight; }
          } else {
            const s = model[k].startChat({ history: st.history });
            const r = await limit(s.sendMessageStream(msg, { signal: me.signal }), AI_FIRST, 'primera respuesta del modelo ' + model[k].model), it = r.stream[Symbol.asyncIterator]();
            for (let x; !(x = await limit(it.next(), AI_WAIT, 'siguiente trozo del modelo ' + model[k].model)).done;) {
              if (!on()) return;
              text += x.value.text(); if (!text.trim()) continue;
              out.classList.remove('typing'); out.innerHTML = md(text); log.scrollTop = log.scrollHeight;
            }
          }
          st.i = k; lastErr = null; break;
        } catch (e) {
          lastErr = e;
          if (e.code === 'timeout' && !noStream && !text) { noStream = true; try { localStorage.setItem('pw-curso-qa.ia-completa', '1'); } catch {} k = model.length - 2; continue; }   // reintenta el mismo modelo pidiendo la respuesta completa
          if (!/404|not found|429|quota|exhausted|unavailable|503/i.test(String(e.message || e))) break;
        }
      }
      if (!on()) return;
      if (lastErr) throw lastErr;
      if (!text.trim()) throw Object.assign(new Error('Respuesta vacía'), { code: 'vacia' });
      st.history.push({ role: 'user', parts: [{ text: q }] }, { role: 'model', parts: [{ text }] });
      if (st.history.length > 16) st.history.splice(0, st.history.length - 16);
      bump();
      if (C.role) out.insertAdjacentHTML('beforeend', `<p class="ai-t">${Math.round((Date.now() - t0) / 100) / 10} s · ${noStream ? 'respuesta completa' : 'por partes'}</p>`);   // solo administradores: cuánto tardó
    } catch (e) {
      if (!on()) return;
      me.abort(); console.warn('IA', e);
      const m = String(e.message || e);
      out.className = 'ai-msg err';
      out.textContent = e.code === 'timeout' ? 'La IA está tardando demasiado. Inténtalo otra vez.' + (C.role && e.fase ? '\nDetalle para el administrador: se esperó 30 s en ' + e.fase + '.' : '')
        : e.code === 'vacia' ? 'La IA no devolvió una respuesta. Prueba a preguntarlo de otra forma.'
        : /app.?check|403|permission|api.*not.*enabled|SERVICE_DISABLED/i.test(m)
        ? (C.role ? 'El asistente aún no está activado en Firebase (AI Logic y App Check).\nDetalle para el administrador: ' + m.slice(0, 300) : 'El asistente todavía no está disponible. Inténtalo más tarde.')
        : /429|quota|exhausted/i.test(m) ? 'La IA está con mucha demanda ahora. Prueba de nuevo en un minuto.'
        : 'No pude responder. Revisa tu conexión e inténtalo otra vez.';
    }
    busy = null; paintSend();
    // vuelve al campo solo si la persona sigue en el chat: puede estar escribiendo en otra parte
    if (pane.contains(document.activeElement) || document.activeElement === document.body) ta.focus();
  }
}
