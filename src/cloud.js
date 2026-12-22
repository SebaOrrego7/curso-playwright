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
const limit = (p, ms) => Promise.race([p, wait(ms).then(() => { throw Object.assign(new Error('Sin respuesta de la nube'), { code: 'timeout' }); })]);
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
  const auth = A.getAuth(app);
  const db = F.getFirestore(app);
  let user = null, timer = null, since = 0, urgent = false, saved = null, fresh = false, fails = 0, queue = Promise.resolve(), roleKnown = false, readAt = 0;

  /* ---------- guardar: siempre se une con lo que hay en la nube ---------- */
  const clean = s => { const { admin, clave, owner, ...o } = C.cleanState(s); return o; };
  const mine = () => !!user && C.S.owner === user.uid;
  const pending = () => mine() && text(clean(C.S)) !== saved;
  const summary = s => ({ aprobadas: Object.keys(s.passed).map(Number), mejor: s.best, vistas: s.seen, fallas: s.stats || {} });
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
    const next = await limit(F.runTransaction(db, async tx => {
      const snap = await tx.get(ref);
      // la transacción se puede repetir: si ya cambió la sesión, no se toca nada
      if (user !== u || !mine()) throw Object.assign(new Error('La sesión cambió'), { code: 'session' });
      const d = snap.exists() ? snap.data() : null, cloud = d && readCloud(d), o = clean(cloud ? C.mergeState(C.S, cloud) : C.S);
      const who = { nombre: (u.displayName || '').slice(0, 120), correo: u.email || '', foto: (u.photoURL || '').length <= 500 ? u.photoURL || '' : '' };
      const same = d && text(o) === text(cloud) && typeof d.estado === 'string' && Object.keys(who).every(k => d[k] === who[k]);
      if (!same) tx.set(ref, { ...who, estado: JSON.stringify(o), resumen: summary(o), reinicio: o.resetSeen || null, actualizado: F.serverTimestamp() });
      return o;
    }), 8000);
    if (user !== u || !mine()) return;
    saved = text(next);
    // después de redibujar: si la evaluación se cierra por el reinicio, su propio aviso no tapa a este
    if (C.absorb(next) && !fresh) setTimeout(() => C.toast('El administrador reinició tu progreso del curso.'));
    fresh = false; readAt = Date.now();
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
  C.fetchTeam = async () => {
    const snap = await F.getDocsFromServer(F.collection(db, 'progreso'));
    return snap.docs.map(d => { const v = d.data(); return { nombre: v.nombre, correo: v.correo, resumen: v.resumen, actualizado: v.actualizado?.toDate?.() || null, id: d.id }; });
  };
  C.fetchAdmins = async () => [...new Set(mails(await F.getDocFromServer(ADMINS)))];
  C.setAdminRole = (mail, on) => F.runTransaction(db, async tx => {
    const list = mails(await tx.get(ADMINS)).filter(x => x !== low(mail));
    tx.set(ADMINS, { correos: [...new Set(on ? [...list, low(mail)] : list)], actualizado: F.serverTimestamp() });
  });
  C.resetUser = async uid => {
    const ref = F.doc(db, 'progreso', uid), str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
    const stamp = await F.runTransaction(db, async tx => {
      const cur = await tx.get(ref), d = cur.exists() ? cur.data() : {}, r = Math.max(Date.now(), (readCloud(d).resetSeen || 0) + 1);
      tx.set(ref, { nombre: str(d.nombre, 120), correo: str(d.correo, 320), foto: str(d.foto, 500), estado: JSON.stringify({ resetSeen: r }), resumen: { aprobadas: [], mejor: {}, vistas: {}, fallas: {} }, reinicio: r, actualizado: F.serverTimestamp() });
      return r;
    });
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
    drawAdm();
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
    try { await A.signInWithPopup(auth, new A.GoogleAuthProvider()); return true; }
    catch (e) { if (!/popup-closed|cancelled-popup|user-cancelled/.test(e.code || '')) C.toast('No se pudo iniciar sesión: ' + (e.code || e.message)); return false; }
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
    if (C.loading) { C.loading = false; C.refresh(); }
    if (ok) C.toast(`Hola ${(u.displayName || '').split(' ')[0]}, ${wasLate ? 'ya estás en tu cuenta' : 'cargamos tu progreso'}.`);
    else if (!C.role && C.S.admin && !C.S.clave) setRole(null);
  });
}
start();
