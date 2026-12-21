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
  const auth = A.getAuth(app);
  const db = F.getFirestore(app);
  let user = null, timer = null, ready = false;

  const clean = s => { const o = JSON.parse(JSON.stringify(s)); delete o.admin; delete o.owner; return o; };
  const summary = s => ({ aprobadas: Object.keys(s.passed || {}).filter(k => s.passed[k]).map(Number), mejor: s.best || {}, vistas: s.seen || {}, fallas: s.stats || {} });
  function merge(local, cloud) {
    const o = JSON.parse(JSON.stringify(cloud));
    for (const k of ['passed', 'studied']) for (const [id, v] of Object.entries(local[k] || {})) if (v) (o[k] ||= {})[id] = true;
    for (const k of ['best', 'seen']) for (const [id, v] of Object.entries(local[k] || {})) (o[k] ||= {})[id] = Math.max(o[k][id] ?? -1, v);
    o.drafts = { ...(local.drafts || {}), ...(cloud.drafts || {}) };
    o.att = { ...(local.att || {}), ...(cloud.att || {}) };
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
