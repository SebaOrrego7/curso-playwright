/* ===== Simulador de Playwright =====
   Ejecuta el código del estudiante contra una mini-app real en el DOM,
   con localizadores, auto-espera, modo estricto y aserciones web-first. */
const Engine = (() => {
  const BASE = 'https://demo.qa-lab.cl';
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const copia = o => { try { return structuredClone(o); } catch { return o; } };
  const norm = s => String(s ?? '').replace(/\s+/g, ' ').trim();
  const uniq = a => [...new Set(a)];
  class PWError extends Error { constructor(m, name = 'Error') { super(m); this.name = name; } }

  /* ---------- formato de argumentos tipo Playwright ---------- */
  function fmt(v) {
    if (v instanceof RegExp) return String(v);
    if (typeof v === 'string') return `'${v}'`;
    if (v && v.__loc) return v.desc;
    if (Array.isArray(v)) return '[' + v.map(fmt).join(', ') + ']';
    if (v && typeof v === 'object') return '{ ' + Object.entries(v).map(([k, x]) => `${k}: ${fmt(x)}`).join(', ') + ' }';
    return String(v);
  }
  const fmtArgs = a => a.filter(x => x !== undefined).map(fmt).join(', ');

  /* ---------- accesibilidad ---------- */
  const IMPLICIT = [
    ['button', 'button, input[type=submit], input[type=button], input[type=reset]'],
    ['link', 'a[href]'],
    ['searchbox', 'input[type=search]'],
    ['textbox', 'input:not([type]), input[type=text], input[type=password], input[type=email], input[type=tel], input[type=url], textarea'],
    ['spinbutton', 'input[type=number]'],
    ['checkbox', 'input[type=checkbox]'],
    ['radio', 'input[type=radio]'],
    ['combobox', 'select'],
    ['heading', 'h1,h2,h3,h4,h5,h6'],
    ['list', 'ul,ol'], ['listitem', 'li'], ['table', 'table'], ['rowgroup', 'thead,tbody,tfoot'],
    ['row', 'tr'], ['cell', 'td'], ['columnheader', 'th'], ['img', 'img[alt]:not([alt=""])'],
    ['navigation', 'nav'], ['main', 'main'], ['banner', 'header'], ['option', 'option'], ['status', 'output'],
    ['form', 'form[aria-label]'], ['paragraph', 'p']
  ];
  function roleOf(el) {
    const r = el.getAttribute('role');
    if (r) return r;
    for (const [role, sel] of IMPLICIT) if (el.matches(sel)) return role;
    return null;
  }
  const NAME_FROM_CONTENT = new Set(['button', 'link', 'heading', 'cell', 'columnheader', 'row', 'option', 'tab', 'menuitem']); // listitem no toma su nombre del contenido, igual que en Playwright
  function labelText(el) {
    const ls = el.labels ? [...el.labels] : [];
    return norm(ls.map(l => l.textContent).join(' '));
  }
  function accName(el) {
    if (el.hasAttribute('aria-label')) return norm(el.getAttribute('aria-label'));
    const lb = el.getAttribute('aria-labelledby');
    if (lb) return norm(lb.split(/\s+/).map(id => el.ownerDocument.getElementById(id)?.textContent || '').join(' '));
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) {
      if (/^(submit|button|reset)$/.test(el.type)) return norm(el.value);
      return labelText(el) || norm(el.getAttribute('title') || el.getAttribute('placeholder') || '');
    }
    if (el.tagName === 'IMG') return norm(el.alt);
    const role = roleOf(el);
    if (NAME_FROM_CONTENT.has(role)) return norm(visText(el, /^(TD|TH|LI|P|DIV|H[1-6])$/));
    return norm(el.getAttribute('title') || '');
  }
  function textMatch(actual, expected, exact) {
    actual = norm(actual);
    if (expected instanceof RegExp) return expected.test(actual);
    expected = norm(expected);
    return exact ? actual === expected : actual.toLowerCase().includes(expected.toLowerCase());
  }
  function hidden(el, root) {
    for (let e = el; e && e !== root; e = e.parentElement) {
      if (e.hidden || e.style?.display === 'none') return true;
    }
    return false;
  }
  const all = scope => [...scope.querySelectorAll('*')];
  // bloques: etiquetas que se separan con un espacio (así se arma el nombre accesible de una fila)
  function visText(el, bloques) {
    let t = '';
    for (const n of el.childNodes) {
      if (n.nodeType === 3) t += n.data;
      else if (n.nodeType === 1 && !n.hidden && n.style?.display !== 'none') { const x = visText(n, bloques); t += bloques?.test(n.tagName) ? ` ${x} ` : x; }
    }
    return t;
  }
  // el <label> de un campo lleva al campo, como en Playwright (fill, check y lecturas; no selectOption)
  const campo = el => (el?.tagName === 'LABEL' && el.control) || el;

  /* ---------- motores de búsqueda: cada uno recibe un elemento contenedor ---------- */
  const Q = {
    getByRole(scope, root, role, o = {}) {
      return all(scope).filter(el => roleOf(el) === role && (o.includeHidden || !hidden(el, root)) &&
        (o.name === undefined || textMatch(accName(el), o.name, o.exact)) &&
        (o.level === undefined || el.tagName === 'H' + o.level) &&
        (o.checked === undefined || el.checked === o.checked) &&
        (o.disabled === undefined || !!el.disabled === o.disabled));
    },
    getByText(scope, root, text, o = {}) {
      const els = all(scope).filter(el => !/^(SCRIPT|STYLE)$/.test(el.tagName)); // incluye elementos ocultos
      const hit = el => (/^INPUT$/.test(el.tagName) && /^(submit|button)$/.test(el.type)) ? textMatch(el.value, text, o.exact) : textMatch(el.textContent, text, o.exact);
      return els.filter(el => hit(el) && ![...el.children].some(hit));
    },
    getByLabel(scope, root, text, o = {}) {
      return all(scope).filter(el => /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) &&
        ((el.labels && [...el.labels].some(l => textMatch(l.textContent, text, o.exact))) ||
         (el.hasAttribute('aria-label') && textMatch(el.getAttribute('aria-label'), text, o.exact))));
    },
    getByPlaceholder(scope, root, text, o = {}) {
      return all(scope).filter(el => el.hasAttribute('placeholder') && textMatch(el.getAttribute('placeholder'), text, o.exact));
    },
    getByTestId(scope, root, id) {
      return all(scope).filter(el => id instanceof RegExp ? id.test(el.dataset.testid || '') : el.dataset.testid === id);
    },
    getByAltText(scope, root, text, o = {}) {
      return all(scope).filter(el => el.hasAttribute('alt') && textMatch(el.alt, text, o.exact));
    },
    getByTitle(scope, root, text, o = {}) {
      return all(scope).filter(el => el.hasAttribute('title') && textMatch(el.title, text, o.exact));
    },
    locator(scope, root, sel, o) {
      if (o) return Q.locator(scope, root, sel).filter(el => filterOk(el, o, root));
      if (sel.__loc) return sel._resolve([scope]);
      let s = String(sel);
      const partes = partirSelector(s);
      if (partes.length > 1) return partes.reduce((l, x) => uniq(l.flatMap(sc => Q.locator(sc, root, x))), [scope]);
      if (s.startsWith('xpath=') || s.startsWith('//') || s.startsWith('..')) {
        s = s.replace(/^xpath=/, '');
        if (s.startsWith('/') && !s.startsWith('//')) s = '.' + s;
        if (s.startsWith('//')) s = '.' + s;
        const out = [], r = scope.ownerDocument.evaluate(s, scope, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
        for (let i = 0; i < r.snapshotLength; i++) out.push(r.snapshotItem(i));
        return out;
      }
      if (s.startsWith('text=')) { const m = s.slice(5).trim().match(/^(["'])(.*)\1$/); return Q.getByText(scope, root, m ? m[2] : s.slice(5), { exact: !!m }); }
      const motor = s.match(/^(?!css=)([\w:-]+)=/);
      if (motor) throw new PWError(`El selector «${motor[1]}=» no está soportado en el laboratorio. Usa un localizador como getByRole() o getByTestId().`);
      return cssPW(scope, root, s.replace(/^css=/, ''));
    }
  };
  const partirSelector = s => s.split(/\s*>>\s*(?=(?:[^"']|"[^"]*"|'[^']*')*$)/);
  // CSS con los agregados de Playwright (:has-text, :text, :text-is y :visible): se marcan los elementos y se busca por la marca
  function cssPW(scope, root, sel) {
    const marcas = [];
    const marcar = els => { const a = 'data-pw-m' + marcas.length; els.forEach(e => e.setAttribute(a, '')); marcas.push([a, els]); return `[${a}]`; };
    try {
      const css = sel.replace(/:(has-text|text-is|text)\(\s*(["'])(.*?)\2\s*\)|:visible(?![\w-])/g, (_, k, q, t) => marcar(
        !k ? all(root).filter(e => !hidden(e, root)) : k === 'has-text' ? all(root).filter(e => textMatch(e.textContent, t)) : Q.getByText(root, root, t, { exact: k === 'text-is' })));
      return [...scope.querySelectorAll(css)];
    } catch { throw new PWError(`Selector CSS inválido o no soportado en el laboratorio: ${sel}`); }
    finally { marcas.forEach(([a, els]) => els.forEach(e => e.removeAttribute(a))); }
  }
  const GETTERS = ['getByRole', 'getByText', 'getByLabel', 'getByPlaceholder', 'getByTestId', 'getByAltText', 'getByTitle', 'locator'];

  /* ---------- Locator ---------- */
  class Locator {
    constructor(run, steps, desc) { this.run = run; this.steps = steps; this.desc = desc; this.__loc = true; }
    get kinds() { return uniq(this.steps.flatMap(s => s.kinds || [s.k])); }
    _resolve(scopes) {
      let list = scopes || [this.run.root];
      const root = this.run.root;
      for (const s of this.steps) {
        if (s.k === 'nth') { const i = s.i < 0 ? list.length + s.i : s.i; list = list[i] ? [list[i]] : []; }
        else if (s.k === 'filter') list = list.filter(el => filterOk(el, s.o, root));
        else if (s.k === 'and') { const other = new Set(s.loc._resolve()); list = list.filter(e => other.has(e)); }
        else if (s.k === 'or') { const other = s.loc._resolve(); list = uniq([...list, ...other]).sort((a, b) => a.compareDocumentPosition(b) & 4 ? -1 : 1); }
        else list = uniq(list.flatMap(sc => Q[s.k](sc, root, ...s.a)));
      }
      return list;
    }
    _add(step, label) { return new Locator(this.run, [...this.steps, step], this.desc + '.' + label); }
    filter(o = {}) {
      const kinds = ['filter', ...(o.has ? o.has.kinds : []), ...(o.hasNot ? o.hasNot.kinds : [])];
      return this._add({ k: 'filter', o, kinds }, `filter(${fmt(o)})`);
    }
    nth(i) { return this._add({ k: 'nth', i }, `nth(${i})`); }
    first() { return this._add({ k: 'nth', i: 0, kinds: ['first'] }, 'first()'); }
    last() { return this._add({ k: 'nth', i: -1, kinds: ['last'] }, 'last()'); }
    and(loc) { return this._add({ k: 'and', loc, kinds: ['and', ...loc.kinds] }, `and(${loc.desc})`); }
    or(loc) { return this._add({ k: 'or', loc, kinds: ['or', ...loc.kinds] }, `or(${loc.desc})`); }

    /* --- acciones (devuelven promesas que DEBEN llevar await) --- */
    _act(name, args, fn) { return this.run.action(`${this.desc}.${name}(${fmtArgs(args)})`, { type: 'action', name, loc: this, args }, fn); }
    _one(entry, want = 'visible') {
      const r = this.run;
      return r.waitUntil(() => {
        const l = this._resolve();
        if (l.length > 1) throw new PWError(`strict mode violation: ${this.desc} encontró ${l.length} elementos.\n  Usa filter(), un nombre más específico o { exact: true } para quedarte con uno.`);
        if (!l.length) return { ok: false, why: `esperando ${this.desc}` };
        const el = l[0];
        if (want === 'attached') return { ok: true, v: campo(el) };
        if (hidden(el, r.root)) return { ok: false, why: `el elemento no es visible` };
        if (want === 'enabled' && el.disabled) return { ok: false, why: `el elemento está deshabilitado` };
        return { ok: true, v: el };
      }, entry);
    }
    click(o) { return this._act('click', [o], async e => { const el = await this._one(e, 'enabled'); e.el = el; await this.run.flash(el); this.run.foco = campo(el); this.run.app.click(el); }); }
    dblclick(o) { return this.click(o); }
    hover() { return this._act('hover', [], async e => { e.el = await this._one(e); await this.run.flash(e.el); }); }
    focus() { return this._act('focus', [], async e => { e.el = campo(await this._one(e)); this.run.foco = e.el; }); }
    fill(v) {
      return this._act('fill', [v], async e => {
        if (typeof v !== 'string') throw new PWError(`fill() espera un texto (string), recibió ${typeof v}`);
        const el = campo(await this._one(e, 'enabled')); e.el = el;
        if (el.tagName === 'SELECT') throw new PWError(`Error: el elemento es un <select>. fill() solo sirve para <input>, <textarea> o [contenteditable]. Para listas desplegables usa selectOption().`);
        if (!/^(INPUT|TEXTAREA)$/.test(el.tagName) || /^(checkbox|radio|submit|button)$/.test(el.type)) throw new PWError(`Error: el elemento no es un <input>, <textarea> ni [contenteditable]; no se puede usar fill().`);
        if (el.readOnly) throw new PWError('Error: el campo es de solo lectura.');
        await this.run.flash(el); this.run.foco = el; el.value = v; e.valor = v; this.run.app.input(el);
      });
    }
    clear() { return this.fill(''); }
    pressSequentially(t) { return this._act('pressSequentially', [t], async e => { const el = campo(await this._one(e, 'enabled')); e.el = el; await this.run.flash(el); this.run.foco = el; el.value += t; e.valor = el.value; this.run.app.input(el); }); }
    type(t) { return this.pressSequentially(t); }
    press(key) {
      return this._act('press', [key], async e => {
        const el = await this._one(e, 'enabled'); e.el = el; e.key = key; await this.run.flash(el); this.run.foco = el;
        this.run.app.press(el, key);
      });
    }
    _setChecked(on, name) {
      return this._act(name, [], async e => {
        const el = campo(await this._one(e, 'enabled')); e.el = el;
        if (!/^(checkbox|radio)$/.test(el.type) && el.getAttribute('role') !== 'checkbox') throw new PWError(`Error: no es un checkbox ni un radio; no se puede usar ${name}().`);
        await this.run.flash(el);
        if (el.checked !== on) { el.checked = on; this.run.app.change(el); }
      });
    }
    check() { return this._setChecked(true, 'check'); }
    uncheck() { return this._setChecked(false, 'uncheck'); }
    setChecked(v) { return this._setChecked(!!v, 'setChecked'); }
    selectOption(v) {
      return this._act('selectOption', [v], async e => {
        const el = await this._one(e, 'enabled'); e.el = el;
        if (el.tagName !== 'SELECT') throw new PWError('Error: el elemento no es un <select>; selectOption() solo funciona con listas desplegables.');
        const want = Array.isArray(v) ? v[0] : v;
        const opt = await this.run.waitUntil(() => {
          const o = [...el.options].find(o => typeof want === 'string' ? (o.value === want || norm(o.textContent) === want)
            : want.label !== undefined ? norm(o.textContent) === want.label : want.value !== undefined ? o.value === want.value : o.index === want.index);
          return o ? { ok: true, v: o } : { ok: false, why: `no existe la opción ${fmt(want)} en la lista` };
        }, e);
        await this.run.flash(el); el.value = opt.value; this.run.app.change(el);
      });
    }
    waitFor(o = {}) {
      return this._act('waitFor', [o], async e => {
        const st = o.state || 'visible';
        await this.run.waitUntil(() => {
          const l = this._resolve(); const vis = l.length && !hidden(l[0], this.run.root);
          return (st === 'visible' ? vis : st === 'hidden' ? !vis : st === 'attached' ? l.length : !l.length) ? { ok: true } : { ok: false, why: `esperando estado ${st}` };
        }, e, o.timeout);
      });
    }
    /* --- lecturas inmediatas (no reintentan) --- */
    _now(name, fn, args = []) { return this.run.action(`${this.desc}.${name}(${fmtArgs(args)})`, { type: 'read', name, loc: this }, async e => fn(e)); }
    _strictNow() {
      const l = this._resolve();
      if (l.length > 1) throw new PWError(`strict mode violation: ${this.desc} encontró ${l.length} elementos.`);
      return l[0];
    }
    isVisible() { return this._now('isVisible', () => { const el = this._strictNow(); return !!el && !hidden(el, this.run.root); }); }
    isHidden() { return this._now('isHidden', () => { const el = this._strictNow(); return !el || hidden(el, this.run.root); }); }
    isChecked() { return this._now('isChecked', async e => (await this._one(e, 'attached')).checked); }
    isEnabled() { return this._now('isEnabled', async e => !(await this._one(e, 'attached')).disabled); }
    count() { return this._now('count', () => this._resolve().length); }
    textContent() { return this._now('textContent', async e => (await this._one(e, 'attached')).textContent); }
    innerText() { return this._now('innerText', async e => norm((await this._one(e, 'attached')).textContent)); }
    inputValue() { return this._now('inputValue', async e => (await this._one(e, 'attached')).value); }
    getAttribute(n) { return this._now('getAttribute', async e => (await this._one(e, 'attached')).getAttribute(n), [n]); }
    allTextContents() { return this._now('allTextContents', () => this._resolve().map(e => e.textContent)); }
    allInnerTexts() { return this._now('allInnerTexts', () => this._resolve().map(e => norm(e.textContent))); }
    async all() { return this._resolve().map((_, i) => this.nth(i)); }
  }
  const kindsDe = (g, a) => [g, ...(a[0]?.kinds || []), ...(a[1]?.has?.kinds || []), ...(a[1]?.hasNot?.kinds || [])];
  // pasos de un localizador: «>> nth=0» y «>> visible=true» se aplican a toda la lista, no a cada contenedor
  const pasosDe = (g, a) => {
    if (g !== 'locator' || typeof a[0] !== 'string' || !/(^|>>)\s*(nth|visible)=/.test(a[0])) return [{ k: g, a, kinds: kindsDe(g, a) }];
    const ps = partirSelector(a[0].trim()).map(x => {
      const m = x.match(/^(?:nth=(-?\d+)|visible=(true|false))$/);
      return !m ? { k: 'locator', a: [x] } : m[1] ? { k: 'nth', i: +m[1] } : { k: 'filter', o: { visible: m[2] === 'true' } };
    });
    return a[1] ? [...ps, { k: 'filter', o: a[1], kinds: kindsDe(g, a) }] : ps;
  };
  for (const g of GETTERS) {
    Locator.prototype[g] = function (...a) { return new Locator(this.run, [...this.steps, ...pasosDe(g, a)], `${this.desc}.${g}(${fmtArgs(a)})`); };
  }
  function filterOk(el, o, root) {
    if (o.hasText !== undefined && !textMatch(el.textContent, o.hasText, false)) return false;
    if (o.hasNotText !== undefined && textMatch(el.textContent, o.hasNotText, false)) return false;
    if (o.has && !o.has._resolve([el]).length) return false;
    if (o.hasNot && o.hasNot._resolve([el]).length) return false;
    if (o.visible !== undefined && hidden(el, root) === o.visible) return false;
    return true;
  }

  /* ---------- Page ---------- */
  /* ---------- API: fixture request y rutas simuladas ----------
     def.api(req, ctx) responde los endpoints de la app; def.hosts['http://…'] los de otro servidor (por ejemplo, Mailpit). */
  const FRASE = { 200: 'OK', 201: 'Created', 204: 'No Content', 400: 'Bad Request', 401: 'Unauthorized', 404: 'Not Found', 500: 'Internal Server Error', 503: 'Service Unavailable' };
  function respuesta(url, r) {
    const st = r.status ?? 200, txt = r.body === undefined ? '' : typeof r.body === 'string' ? r.body : JSON.stringify(r.body);
    return { __resp: true, url: () => url, status: () => st, ok: () => st >= 200 && st < 300, statusText: () => FRASE[st] || '', headers: () => ({ 'content-type': typeof r.body === 'string' ? 'text/plain' : 'application/json' }),
      text: async () => txt, json: async () => { try { return JSON.parse(txt); } catch { throw new PWError(`response.json(): la respuesta no es JSON (estado ${st}).`); } } };
  }
  function servir(app, method, url, o = {}) {
    let u; try { u = new URL(url, BASE); } catch { throw new PWError(`URL inválida: ${url}`); }
    for (const [k, v] of Object.entries(o.params || {})) u.searchParams.set(k, v);
    const fn = u.origin === BASE ? app.def.api : app.def.hosts?.[u.origin];
    if (!fn) throw new PWError(`connect ECONNREFUSED ${u.origin}. En este laboratorio ${u.origin === BASE ? 'la app no tiene API' : 'solo responden: ' + [BASE, ...Object.keys(app.def.hosts || {})].join(', ')}.`);
    const headers = Object.fromEntries(Object.entries(o.headers || {}).map(([k, v]) => [k.toLowerCase(), String(v)]));
    return { url: u.href, r: fn({ method, path: u.pathname, query: u.searchParams, body: copia(o.data), headers }, app.ctx()) || { status: 404, body: { error: 'No existe' } } };
  }
  function makeRequest(run) {
    const req = {};
    for (const m of ['get', 'post', 'put', 'patch', 'delete']) req[m] = (url, o = {}) => run.action(`request.${m}(${fmt(url)}${Object.keys(o).length ? ', ' + fmt(o) : ''})`, { type: 'api', method: m.toUpperCase() }, async e => {
      if (typeof url !== 'string') throw new PWError(`request.${m}() necesita una URL de texto`);
      run.tick(120);
      const x = servir(run.app, m.toUpperCase(), url, o);
      e.path = new URL(x.url).pathname; e.data = copia(o.data); e.status_ = x.r.status ?? 200; e.body = copia(x.r.body);
      return respuesta(x.url, x.r);
    });
    return new Proxy(req, { get: (t, k) => { if (typeof k === 'string' && k !== 'then' && !(k in t)) throw new PWError(`request.${k}() no existe o no está soportado en el laboratorio. Usa get, post, put, patch o delete.`); return t[k]; } });
  }
  // la app pide datos: primero se revisan las rutas simuladas con page.route, después responde la API de la app
  function pedir(app, method, path, cb) {
    const run = app.run, url = BASE + path, hoja = app.path, fin = r => { if (app.path === hoja) cb(r); };
    const real = () => servir(app, method, path).r;
    const ruta = (run.rutas || []).find(x => urlGlob(url, x.u));
    if (!ruta) return run.later(500, () => fin(real()));
    let listo = false;
    const una = (desc, f, ms = 50) => {
      const e = run.log({ desc, type: 'ruta', path, status: 'ok', awaited: true });
      if (listo) { e.status = 'fail'; throw new PWError('Route is already handled! Esa ruta ya se respondió: llama una sola vez a fulfill, abort o continue.'); }
      listo = true; f(e); run.later(ms, () => fin(e.resp));
    };
    const route = {
      request: () => ({ url: () => url, method: () => method, postDataJSON: () => null, headers: () => ({}) }),
      fulfill: async (o = {}) => una(`route.fulfill(${fmt(Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'response')))})`, e => {
        const base = o.response?.__resp ? { status: o.response.status() } : {};
        let body = o.json !== undefined ? copia(o.json) : o.body; if (o.json === undefined && typeof body === 'string') try { body = JSON.parse(body); } catch {}
        e.resp = { ...base, status: o.status ?? base.status ?? 200, body };
      }),
      abort: async () => una('route.abort()', e => { e.resp = { status: 0, error: true }; }),
      continue: async () => una('route.continue()', e => { e.resp = real(); }, 500),
      fetch: async () => { run.log({ desc: 'route.fetch()', type: 'ruta', status: 'ok', awaited: true }); return respuesta(url, real()); }
    };
    // mientras el código del alumno prepara la respuesta, el reloj del test espera
    run.activas++;
    (async () => ruta.f(route, route.request()))().catch(err => run.cancelar(err)).finally(() => { run.activas--; });
  }

  /* ---------- zod: solo lo que usa el curso ---------- */
  function makeZod() {
    const tipo = v => v === null ? 'null' : v === undefined ? 'undefined' : Array.isArray(v) ? 'array' : typeof v === 'number' && Number.isNaN(v) ? 'NaN' : typeof v;
    class ZodError extends PWError { constructor(is) { super('ZodError: la respuesta no cumple el contrato.\n' + is.map(i => `  • ${i.path.length ? i.path.join('.') : '(raíz)'}: ${i.message}`).join('\n'), 'ZodError'); this.issues = is; } }
    const hacer = (base, checks = [], o = {}) => {
      const run = (v, path) => {
        if (v === undefined && o.opcional || v === null && o.nulo) return [];
        const is = base.f(v, path); if (is.length) return is;
        return checks.filter(c => !c.f(v)).map(c => ({ path, message: c.m }));
      };
      const con = (f, m) => hacer(base, [...checks, { f, m }], o), t = {
        __zod: run,
        optional: () => hacer(base, checks, { ...o, opcional: true }), nullable: () => hacer(base, checks, { ...o, nulo: true }),
        refine: (f, m) => con(f, typeof m === 'string' ? m : m?.message || 'no cumple la regla'),
        safeParse: v => { const is = run(v, []); return is.length ? { success: false, error: new ZodError(is) } : { success: true, data: v }; },
        parse: v => { if (v && typeof v.then === 'function') throw new PWError('parse() recibió una Promesa. ¿Olvidaste await antes de respuesta.json()?'); const is = run(v, []); if (is.length) throw new ZodError(is); return v; }
      };
      if (base.t === 'number') Object.assign(t, { int: () => con(Number.isInteger, 'debe ser un número entero'), positive: () => con(v => v > 0, 'debe ser mayor que 0'), nonnegative: () => con(v => v >= 0, 'no puede ser negativo'), min: n => con(v => v >= n, `debe ser ${n} o más`), max: n => con(v => v <= n, `debe ser ${n} o menos`) });
      if (base.t === 'string' || base.t === 'array') Object.assign(t, { min: n => con(v => v.length >= n, `largo mínimo ${n}`), max: n => con(v => v.length <= n, `largo máximo ${n}`), length: n => con(v => v.length === n, `largo debe ser ${n}`), nonempty: () => con(v => v.length > 0, 'no puede estar vacío') });
      if (base.t === 'string') Object.assign(t, { regex: re => con(v => new RegExp(re.source, re.flags.replace(/[gy]/g, '')).test(v), 'no tiene el formato pedido'), email: () => con(v => /^\S+@\S+\.\S+$/.test(v), 'no es un correo válido') });
      return new Proxy(t, { get: (x, k) => { if (typeof k === 'string' && k !== 'then' && !(k in x)) throw new PWError(`${k}() no existe para z.${base.t}() o no está soportado en el laboratorio.`); return x[k]; } });
    };
    const prim = t => () => hacer({ t, f: (v, path) => tipo(v) === t ? [] : [{ path, message: `se esperaba ${t} y llegó ${tipo(v)}` }] });
    const uno = (t, vs) => hacer({ t, f: (v, path) => vs.includes(v) ? [] : [{ path, message: `se esperaba ${vs.map(fmt).join(' o ')} y llegó ${fmt(v)}` }] });
    const objeto = estricto => forma => hacer({ t: 'object', f: (v, path) => tipo(v) !== 'object' ? [{ path, message: `se esperaba object y llegó ${tipo(v)}` }]
      : [...Object.entries(forma).flatMap(([k, s]) => s.__zod(v[k], [...path, k])), ...(estricto ? Object.keys(v).filter(k => !(k in forma)).map(k => ({ path, message: `trae un campo que no está en el contrato: ${k}` })) : [])] });
    const z = { string: prim('string'), number: prim('number'), boolean: prim('boolean'), null: prim('null'), any: () => hacer({ t: 'any', f: () => [] }), unknown: () => hacer({ t: 'any', f: () => [] }),
      object: objeto(false), strictObject: objeto(true), enum: vs => uno('enum', vs), literal: v => uno('literal', [v]), int: () => z.number().int(), email: () => z.string().email(),
      array: s => hacer({ t: 'array', f: (v, path) => !Array.isArray(v) ? [{ path, message: `se esperaba array y llegó ${tipo(v)}` }] : v.flatMap((x, i) => s.__zod(x, [...path, i])) }), ZodError };
    return new Proxy(z, { get: (t, k) => { if (typeof k === 'string' && k !== 'then' && !(k in t)) throw new PWError(`z.${k}() no está soportado en el laboratorio.`); return t[k]; } });
  }

  function makePage(run) {
    const page = { __page: true };
    page.request = makeRequest(run);
    page.route = (u, f) => run.action(`page.route(${fmt(u)}, …)`, { type: 'route', url: u }, async () => {
      if (typeof f !== 'function') throw new PWError('page.route() necesita una función como segundo argumento: route => route.fulfill({ … })');
      (run.rutas ||= []).unshift({ u, f });
    });
    page.unroute = u => run.action(`page.unroute(${fmt(u)})`, { type: 'route' }, async () => { run.rutas = (run.rutas || []).filter(x => String(x.u) !== String(u)); });
    for (const g of GETTERS) page[g] = (...a) => new Locator(run, pasosDe(g, a), `${g === 'locator' ? 'page.locator' : 'page.' + g}(${fmtArgs(a)})`);
    // primer paso sin prefijo "page." en la descripción del Locator para que se vea como Playwright
    page.goto = (url, o) => run.action(`page.goto(${fmt(url)})`, { type: 'goto', url }, async e => {
      if (typeof url !== 'string') throw new PWError('page.goto() necesita una URL de texto');
      // como en Playwright, la ruta se resuelve contra baseURL: 'login' y '/login' abren la misma página
      let u; try { u = new URL(url, BASE); } catch { throw new PWError(`page.goto() recibió una URL inválida: ${url}`); }
      if (u.origin !== BASE) throw new PWError(`net::ERR_NAME_NOT_RESOLVED en ${url}. En este laboratorio la app vive en ${BASE} (o usa una ruta relativa como '/login').`);
      const path = u.pathname + u.search + u.hash; e.url = BASE + path;
      run.tick(0); run.app.go(path); await sleep(run.delay);
    });
    page.url = () => run.app.url;
    page.title = () => run.action('page.title()', { type: 'read', name: 'title' }, async () => run.app.title());
    page.waitForTimeout = ms => run.action(`page.waitForTimeout(${ms})`, { type: 'wait', ms }, async () => { run.tick(ms); });
    page.waitForURL = (u, o = {}) => run.action(`page.waitForURL(${fmt(u)})`, { type: 'waitURL' }, async e => {
      await run.waitUntil(() => urlGlob(run.app.url, u) ? { ok: true } : { ok: false, why: `URL actual: ${run.app.url}` }, e, o.timeout);
    });
    page.waitForLoadState = () => run.action('page.waitForLoadState()', { type: 'read' }, async () => {});
    page.reload = () => run.action('page.reload()', { type: 'goto' }, async () => run.app.go(run.app.path));
    page.close = () => run.action('page.close()', { type: 'read' }, async () => {});
    page.pause = () => run.action('page.pause()', { type: 'read' }, async () => {});
    page.screenshot = () => run.action('page.screenshot()', { type: 'read' }, async () => {});
    page.click = (s, o) => page.locator(s).click(o);
    page.fill = (s, v) => page.locator(s).fill(v);
    page.check = s => page.locator(s).check();
    page.selectOption = (s, v) => page.locator(s).selectOption(v);
    page.press = (s, k) => page.locator(s).press(k);
    page.keyboard = { press: k => run.action(`page.keyboard.press(${fmt(k)})`, { type: 'action', name: 'press', key: k }, async e => { e.key = k; const el = run.foco; if (el && run.root.contains(el)) { e.el = el; run.app.press(el, k); } }),
      type: t => run.action(`page.keyboard.type(${fmt(t)})`, { type: 'action', name: 'type', args: [t] }, async e => { const el = run.foco; if (el && run.root.contains(el) && /^(INPUT|TEXTAREA)$/.test(el.tagName)) { e.el = el; el.value += t; e.valor = el.value; run.app.input(el); } }) };
    return page;
  }
  // toHaveURL compara el texto completo (con baseURL); los comodines ** y * solo existen en waitForURL
  const conBase = u => /^(\*|[a-z]+:)/i.test(u) ? u : BASE + (u.startsWith('/') ? '' : '/') + u;
  // opción ignoreCase de las aserciones de texto y de URL
  const sinCaso = (x, ic) => ic === undefined ? x : x instanceof RegExp ? new RegExp(x.source, x.flags.replace('i', '') + (ic ? 'i' : '')) : ic ? x.toLowerCase() : x;
  const urlMatch = (url, u, ic) => u instanceof RegExp ? sinCaso(new RegExp(u.source, u.flags.replace(/[gy]/g, '')), ic).test(url) : typeof u === 'function' ? !!u(new URL(url)) : sinCaso(url, ic) === sinCaso(conBase(String(u)), ic);
  const urlGlob = (url, u) => typeof u !== 'string' ? urlMatch(url, u) : new RegExp('^' + conBase(u).replace(/\*\*|[*{},.+?^$()|[\]\\]/g, (c, i, t) =>
    c === '**' ? '.*' : c === '*' ? '[^/]*' : c === '{' ? '(?:' : c === '}' ? ')' : c === ',' && /\{[^}]*$/.test(t.slice(0, i)) ? '|' : '\\' + c) + '$').test(url);

  /* ---------- expect ---------- */
  function makeExpect(getRun) {
    const expect = (subject, msg) => buildMatchers(getRun(), subject, false, msg);
    expect.soft = (subject) => buildMatchers(getRun(), subject, false, undefined, true);
    expect.configure = () => expect;
    expect.poll = () => { throw new PWError('expect.poll() no está soportado en el laboratorio. Usa una aserción que espera sola, como toHaveText() o toHaveCount(), o expect(async () => { … }).toPass().'); };
    return expect;
  }
  function buildMatchers(run, subject, neg, msg, soft) {
    const m = {};
    const isLoc = subject && subject.__loc, isPage = subject && subject.__page;
    const locMatchers = ['toBeVisible', 'toBeHidden', 'toHaveText', 'toContainText', 'toHaveValue', 'toBeChecked', 'toBeEnabled', 'toBeDisabled', 'toHaveCount', 'toHaveAttribute', 'toBeEditable', 'toBeFocused', 'toBeAttached', 'toBeEmpty'];
    const pageMatchers = ['toHaveURL', 'toHaveTitle'];
    const valueMatchers = ['toBe', 'toEqual', 'toStrictEqual', 'toBeTruthy', 'toBeFalsy', 'toContain', 'toHaveLength', 'toBeGreaterThan', 'toBeLessThan', 'toBeGreaterThanOrEqual', 'toMatch', 'toBeDefined', 'toBeUndefined', 'toBeNull', 'toMatchObject', 'toHaveProperty'];
    Object.defineProperty(m, 'not', { get: () => buildMatchers(run, subject, !neg, msg, soft) });
    for (const name of [...locMatchers, ...pageMatchers]) {
      m[name] = (...args) => {
        const desc = `expect(${isLoc ? subject.desc : isPage ? 'page' : '…'})${neg ? '.not' : ''}.${name}(${fmtArgs(args.slice(0, name === 'toHaveAttribute' ? 2 : 1))})`;
        if (!isLoc && !isPage) {
          if (subject && typeof subject.then === 'function') throw new PWError(`${name}() recibió una Promesa. ¿Olvidaste await? Las aserciones web-first se usan así: await expect(locator).${name}(...)`);
          throw new PWError(`${name}() solo funciona con un Locator o con page. Recibió: ${fmt(subject)}`);
        }
        if (isLoc && pageMatchers.includes(name)) throw new PWError(`${name}() se usa con page, no con un localizador: await expect(page).${name}(...)`);
        if (isPage && locMatchers.includes(name)) throw new PWError(`${name}() se usa con un localizador, no con page.`);
        const opts = (name === 'toHaveAttribute' ? args[2] : args[1]) || (name.match(/toBe(Visible|Hidden|Checked|Enabled|Disabled|Editable|Focused|Attached|Empty)/) ? args[0] : null) || {};
        return run.action(desc, { type: 'assert', matcher: name, neg, loc: isLoc ? subject : null, expected: args[0], args, page: isPage, soft }, async e => {
          await run.waitUntil(() => {
            const r = evalLoc(run, subject, name, args, isPage);
            e.received = r.received; e.el = r.el; e.list = r.list;
            return cumple(r, neg) ? { ok: true } : { ok: false, why: r.why };
          }, e, opts.timeout ?? 5000, true);
          e.foto = foto(run.root); // la página en el momento de la verificación, para revisar los requisitos
        });
      };
    }
    for (const name of valueMatchers) {
      m[name] = (exp, exp2) => {
        const corto = t => subject && typeof subject === 'object' && t.length > 120 ? t.slice(0, 110) + '…' : t;   // una lista larga no llena el registro
        const desc = `expect(${typeof subject === 'string' ? `'${subject}'` : corto(fmt(subject))})${neg ? '.not' : ''}.${name}(${exp === undefined ? '' : fmt(exp)})`;
        if (isLoc || isPage) throw new PWError(`${name}() compara valores, no localizadores. Para un localizador usa una aserción web-first como toBeVisible() o toHaveText().`);
        if (subject && typeof subject.then === 'function') {
          const err = new PWError(`expect() recibió una Promesa (Received: Promise {}). Falta await dentro del expect, por ejemplo: expect(await locator.isVisible()).toBe(true)`);
          run.log({ desc, type: 'assert', matcher: name, status: 'fail', error: err.message, awaited: true });
          throw err;
        }
        const s = subject;
        const P = {
          toBe: () => Object.is(s, exp), toEqual: () => JSON.stringify(s) === JSON.stringify(exp), toStrictEqual: () => JSON.stringify(s) === JSON.stringify(exp),
          toBeTruthy: () => !!s, toBeFalsy: () => !s, toContain: () => s != null && s.includes(exp), toHaveLength: () => s?.length === exp,
          toBeGreaterThan: () => s > exp, toBeLessThan: () => s < exp, toBeGreaterThanOrEqual: () => s >= exp,
          toMatch: () => (exp instanceof RegExp ? exp : new RegExp(exp)).test(s), toBeDefined: () => s !== undefined, toBeUndefined: () => s === undefined, toBeNull: () => s === null,
          toMatchObject: () => contiene(s, exp), toHaveProperty: () => { let v = s; for (const k of String(exp).split('.')) { if (v == null || !(k in Object(v))) return false; v = v[k]; } return exp2 === undefined || JSON.stringify(v) === JSON.stringify(exp2); }
        };
        const pass = P[name]() !== neg;
        const entry = { desc, type: 'assert', matcher: name, neg, status: pass ? 'ok' : 'fail', awaited: true, expected: exp, received: s, valueAssert: true };
        if (!pass) entry.error = `Esperado: ${neg ? 'no ' : ''}${fmt(exp)}\nRecibido: ${fmt(s)}`;
        run.log(entry);
        if (!pass && !soft) throw new PWError(`${desc}\n${entry.error}`);
      };
    }
    m.toBeOK = () => run.action(`expect(respuesta)${neg ? '.not' : ''}.toBeOK()`, { type: 'assert', matcher: 'toBeOK', neg, resp: true }, async () => {
      if (!subject?.__resp) throw new PWError('toBeOK() se usa con la respuesta de request, por ejemplo: await expect(respuesta).toBeOK()' + (typeof subject?.then === 'function' ? '. ¿Olvidaste await antes de request?' : ''));
      if (subject.ok() === !!neg) throw new PWError(`Esperado: ${neg ? 'un estado distinto de' : 'un estado'} 200 a 299\nRecibido: ${subject.status()} ${subject.statusText()}\n${await subject.text()}`);
    });
    // repite un bloque de código hasta que no falle; sin timeout, hasta que se acaba el tiempo del test
    m.toPass = (o = {}) => {
      if (typeof subject !== 'function') throw new PWError('toPass() se usa con una función: await expect(async () => { … }).toPass()');
      return run.action(`expect(async () => { … })${neg ? '.not' : ''}.toPass(${Object.keys(o).length ? fmt(o) : ''})`, { type: 'assert', matcher: 'toPass', neg }, async () => {
        const inicio = run.clock, pausas = o.intervals?.length ? o.intervals : [100, 250, 500, 1000];
        for (let i = 0; ; i++) {
          const n = run.entries.length; let err = null;
          run.esperando++;   // mientras corre el bloque, esta aserción solo espera
          try { await subject(); } catch (x) { err = x; } finally { run.esperando--; }
          if (run.fin) throw run.fin;
          if (!err !== !!neg) return;
          if (o.timeout && run.clock - inicio >= o.timeout) throw new PWError(`Timeout ${o.timeout}ms: el bloque de toPass() ${neg ? 'nunca falló' : 'siguió fallando'}.\n  ${err?.message || ''}`);
          run.entries.slice(n).forEach(e => { if (e.status === 'fail') { e.status = 'retry'; e.desc += ' (falló, se reintenta)'; e.error = null; run.ui?.update(e); } });
          const pausa = pausas[Math.min(i, pausas.length - 1)];
          if (run.clock + pausa >= run.vence) throw run.cancelar(new PWError(`Se acabó el tiempo (${run.limite / 1000} segundos) y el bloque de toPass() ${neg ? 'nunca falló' : 'siguió fallando'}.\n  ${err?.message || ''}`));
          run.tick(pausa);
        }
      });
    };
    return new Proxy(m, { get: (t, k) => {
      if (typeof k === 'string' && k !== 'then' && !(k in t)) throw new PWError(`${k}() no existe o no está soportado en el laboratorio. Revisa cómo se escribe.`);
      return t[k];
    } });
  }
  // si el elemento no existe, la aserción falla con y sin .not (salvo visible, oculto, attached y cantidad)
  const cumple = (r, neg) => !r.falta && r.pass !== !!neg;
  // toMatchObject: el objeto trae al menos lo esperado
  const contiene = (s, x) => !x || typeof x !== 'object' ? Object.is(s, x) : !!s && typeof s === 'object' && (!Array.isArray(x) || Array.isArray(s) && s.length === x.length) && Object.keys(x).every(k => contiene(s[k], x[k]));
  function evalLoc(run, subject, name, args, isPage) {
    const exp = args[0];
    if (isPage) {
      if (name === 'toHaveURL') return { pass: urlMatch(run.app.url, exp, args[1]?.ignoreCase), received: run.app.url, why: `URL esperada: ${fmt(exp)}\nURL recibida: ${run.app.url}` + (typeof exp === 'string' && exp.includes('*') ? '\ntoHaveURL() no acepta comodines como **: usa la ruta completa o una expresión regular, por ejemplo /inventario$/' : '') };
      const t = run.app.title(); return { pass: exp instanceof RegExp ? exp.test(t) : t === exp, received: t, why: `Título recibido: '${t}'` };
    }
    const list = subject._resolve();
    if (name === 'toHaveCount') return { pass: list.length === exp, received: list.length, list, why: `Cantidad esperada: ${exp}\nCantidad recibida: ${list.length}` };
    const multiOk = Array.isArray(exp) && (name === 'toHaveText' || name === 'toContainText');
    if (list.length > 1 && !multiOk) throw new PWError(`strict mode violation: ${subject.desc} encontró ${list.length} elementos.\n  Una aserción necesita un único elemento: usa filter(), first() o un nombre más específico.`);
    const el = list[0];
    const vis = el && !hidden(el, run.root);
    if (!el && !multiOk && !/^toBe(Visible|Hidden|Attached)$/.test(name)) return { pass: false, falta: true, why: `no se encontró ${subject.desc}` };
    const c = campo(el); // valor y estado se leen del campo aunque el localizador apunte a su etiqueta
    const txt = el ? norm(el.tagName === 'INPUT' ? el.value : el.textContent) : null;
    switch (name) {
      case 'toBeVisible': return { pass: !!vis === (args[0]?.visible ?? true), el, why: el ? 'el elemento existe pero no es visible' : `no se encontró ${subject.desc}` };
      case 'toBeHidden': return { pass: !vis, el, why: 'el elemento sigue visible' };
      case 'toBeAttached': { const want = args[0]?.attached ?? true; return { pass: !!el === want, el, why: want ? 'el elemento no existe' : 'el elemento existe' }; }
      case 'toHaveText': case 'toContainText': {
        const ic = args[1]?.ignoreCase;
        const ok = (x, t) => { if (x instanceof RegExp) return sinCaso(x, ic).test(t); x = sinCaso(norm(x), ic); t = sinCaso(t, ic); return name === 'toHaveText' ? t === x : t.includes(x); };
        if (multiOk) { const ts = list.map(e => norm(e.textContent));
          // toHaveText exige la lista completa; toContainText acepta un subconjunto en el mismo orden
          let k = 0; const pass = name === 'toHaveText' ? ts.length === exp.length && exp.every((x, i) => ok(x, ts[i])) : (ts.forEach(t => { if (k < exp.length && ok(exp[k], t)) k++; }), k === exp.length); return { pass, received: ts, why: `Recibido: ${JSON.stringify(ts)}` }; }
        return { pass: ok(exp, txt), el, received: txt, why: `Texto esperado: ${fmt(exp)}\nTexto recibido: '${txt}'` };
      }
      case 'toHaveValue': return { pass: exp instanceof RegExp ? exp.test(c.value) : c.value === exp, el: c, received: c.value, why: `Valor esperado: ${fmt(exp)}\nValor recibido: '${c.value ?? ''}'` };
      case 'toBeChecked': { const want = args[0]?.checked ?? true; return { pass: c.checked === want, el: c, why: `checked = ${c.checked}` }; }
      case 'toBeEnabled': { const want = args[0]?.enabled ?? true; return { pass: !c.disabled === want, el: c, why: c.disabled ? 'el elemento está deshabilitado' : 'el elemento está habilitado' }; }
      case 'toBeDisabled': return { pass: !!c.disabled, el: c, why: 'el elemento está habilitado' };
      case 'toBeEditable': { const si = !c.disabled && !c.readOnly; return { pass: si === (args[0]?.editable ?? true), el: c, why: si ? 'es editable' : 'no es editable' }; }
      case 'toBeFocused': return { pass: el === run.foco, el, why: 'no tiene el foco' };
      case 'toBeEmpty': return { pass: !!el && !(el.value ?? el.textContent).trim(), el, why: 'no está vacío' };
      case 'toHaveAttribute': { const v = el?.getAttribute(exp), want = args[1], ic = args[2]?.ignoreCase; return { pass: !!el && v !== null && (want === undefined || (want instanceof RegExp ? sinCaso(want, ic).test(v) : sinCaso(v, ic) === sinCaso(want, ic))), el, why: `atributo ${exp} = ${v}` }; }
    }
    return { pass: false, why: 'aserción no soportada en el laboratorio' };
  }

  // copia de la página en un documento aparte: conserva valores, casillas y etiquetas sin tocar la original
  function foto(root) {
    const d = document.implementation.createHTMLDocument(''), c = d.importNode(root, true);
    d.body.append(c);
    const de = root.querySelectorAll('select'); c.querySelectorAll('select').forEach((x, i) => { x.value = de[i].value; });
    return c;
  }

  /* ---------- una ejecución (un test) ---------- */
  const MAX_PASOS = 600;
  class Run {
    constructor(appDef, root, ui, delay) {
      this.root = root; this.ui = ui; this.delay = delay; this.entries = [];
      this.clock = 0; this.timers = [];
      this.plazo(30000); this.espera = Infinity; // el test tiene 30 s y cada acción espera hasta que se acaben, como en Playwright Test
      this.foco = null; this.activas = 0; this.esperando = 0; this.repe = {}; this.ultima = performance.now(); this.fin = null;
      this.app = new AppHost(appDef, root, this);
    }
    log(e) {
      if (this.fin) throw this.fin;
      if (this.entries.length >= MAX_PASOS) throw this.cancelar(new PWError(`El test lleva más de ${MAX_PASOS} pasos: probablemente hay un bucle que nunca termina. Revisa la condición del while o del for.`));
      this.entries.push(e); this.ui?.step(e); return e;
    }
    // tiempo máximo a partir de ahora; 0 significa sin límite, pero el laboratorio corta a los 5 minutos
    plazo(ms) { this.limite = ms > 0 && ms < 300000 ? ms : 300000; this.vence = this.clock + this.limite; }
    tick(ms, esperando) {
      const end = this.clock + ms;
      for (;;) {
        this.timers.sort((a, b) => a.at - b.at);
        const t = this.timers[0];
        if (!t || t.at > end) break;
        this.timers.shift(); this.clock = Math.max(this.clock, t.at); t.fn();
      }
      this.clock = end;
      if (end >= this.vence && !esperando) this.cancelar(new PWError((this.bdd ? `El step superó el límite de ${this.limite / 1000} segundos de Cucumber (function timed out).` : `El test superó el límite de ${this.limite / 1000} segundos (Test timeout of ${this.limite}ms exceeded).`) + `\n  Si hay un while o un for, revisa que su condición llegue a cumplirse. Para esperar algo usa una aserción como toBeVisible(), que espera sola.`));
    }
    // termina el test: lo que quede corriendo falla en su próximo paso
    cancelar(err) { if (!this.fin) { this.fin = err; this.alCancelar?.(err); } return this.fin; }
    later(ms, fn) { this.timers.push({ at: this.clock + ms, fn }); }
    // al terminar el test, lo que la app dejó pendiente (por ejemplo, ir al inventario después del clic) se muestra igual en el navegador.
    // Solo es visual: el resultado ya se guardó antes, así que no cambia lo que se evalúa.
    async asentar(signal) {
      if (this.fin || signal?.aborted || !this.app.root.isConnected) return;
      const pend = this.timers.filter(t => t.at - this.clock <= 3000); if (!pend.length) return;
      await sleep(250); if (signal?.aborted) return;
      this.tick(Math.max(...pend.map(t => t.at)) - this.clock, true);
    }
    async waitUntil(check, entry, timeout = this.espera, isAssert) {
      const start = this.clock; let last = '';
      this.esperando++;
      try {
        for (;;) {
          if (this.fin) throw this.fin;
          const r = check();
          if (r.ok) { if (entry) entry.waited = this.clock - start; return r.v; }
          last = r.why || last;
          if (this.clock >= this.vence) throw this.cancelar(new PWError(`TimeoutError: Timeout ${this.limite}ms esperando.\n  ${last}\n  Se acabó el tiempo máximo (${this.limite / 1000} segundos).`));
          if (this.clock - start >= timeout) throw new PWError(`${isAssert ? 'Error: Timed out' : 'TimeoutError: Timeout'} ${timeout}ms esperando.\n  ${last}`);
          // con varias acciones a la vez (Promise.all) el reloj solo avanza cuando todas están esperando
          if (this.activas > this.esperando) { await sleep(10); continue; }
          if (this.esperando > 1) await null;
          this.tick(100, true);
        }
      } finally { this.esperando--; }
    }
    action(desc, meta, fn) {
      const entry = this.log({ desc, ...meta, status: 'pending', awaited: false, t: this.clock, fase: this.fase });
      let p = null;
      const go = () => p || (p = (async () => {
        entry.status = 'running'; this.ui?.update(entry); this.activas++;
        // repetir la misma lectura en un bucle también gasta el tiempo del test
        const n = this.repe[desc] = (this.repe[desc] || 0) + 1;
        try {
          await sleep(n > 10 ? Math.min(this.delay, 20) : this.delay);
          this.tick(0);
          if (this.fin) throw this.fin;
          if (meta.type === 'read' || n > 20 || this.entries.length > 150) this.tick(Math.min(20 * n, 500));
          const v = await fn(entry); if (this.fin) throw this.fin; entry.status = 'ok'; return v;
        }
        catch (err) {
          entry.status = 'fail'; entry.error = err.message;
          if (meta.soft && !this.fin) { return; }
          throw err;
        }
        finally { this.activas--; this.ultima = performance.now(); this.ui?.update(entry); }
      })());
      return {
        then: (a, b) => { entry.awaited = true; return go().then(a, b); },
        catch: b => { entry.awaited = true; return go().catch(b); },
        finally: f => { entry.awaited = true; return go().finally(f); }
      };
    }
    async flash(el) {
      if (!el || !el.classList) return;
      el.classList.add('pw-hit');
      await sleep(Math.min(260, this.delay + 60));
      el.classList.remove('pw-hit');
      if (this.fin) throw this.fin;
    }
  }

  /* ---------- host de la mini-app ---------- */
  const duenos = new WeakMap(); // qué host está usando cada contenedor
  class AppHost {
    constructor(def, root, run) {
      this.def = def; this.root = root; this.run = run; this.state = def.state ? def.state() : {};
      this.path = null; this.url = 'about:blank';
      root.innerHTML = '<div class="app-blank">about:blank</div>';
      duenos.set(root, this);
      run.ui?.url(this.url);
    }
    ctx() { const self = this; return { state: this.state, root: this.root, go: p => this.go(p), pide: (m, p, cb) => pedir(this, m, p, cb), later: (ms, fn) => this.run.later(ms, fn), $: s => this.root.querySelector(s), $$: s => [...this.root.querySelectorAll(s)], get path() { return self.path; } }; }
    go(path) {
      this.path = path; this.url = BASE + path;
      const r = this.def.routes[path];
      this.root.innerHTML = r ? r(this.state) : `<main class="a-main"><h1>404</h1><p>La página ${path} no existe en esta app.</p></main>`;
      this.def.after?.(this.ctx());
      this.run.ui?.url(this.url);
    }
    title() { return this.def.title?.(this.path) || 'Demo QA'; }
    click(el) {
      const c = this.ctx();
      if (el.tagName === 'LABEL' && el.control) return this.click(el.control);
      const a = el.closest('a[href]');
      if (a && a.getAttribute('href').startsWith('/')) return this.go(a.getAttribute('href'));
      const act = el.closest('[data-act]');
      if (act && this.def.acts?.[act.dataset.act]) return this.def.acts[act.dataset.act](act, c);
      if ((el.type === 'submit' || (el.tagName === 'BUTTON' && !el.type)) && el.form?.dataset.submit) return this.def.acts[el.form.dataset.submit](el.form, c);
      if (el.type === 'checkbox' || el.type === 'radio') { el.checked = el.type === 'radio' ? true : !el.checked; this.change(el); }
    }
    input(el) { this.def.on?.input?.(el, this.ctx()); }
    change(el) { this.def.on?.change?.(el, this.ctx()); }
    press(el, key) {
      const c = this.ctx();
      // una tecla que escribe (una letra, un número o el espacio) agrega ese carácter al campo
      if (([...key].length === 1 || key === 'Space') && !el.readOnly && (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT' && !/^(checkbox|radio|submit|button)$/.test(el.type))) { el.value += key === 'Space' ? ' ' : key; return this.input(el); }
      if (key === 'Enter') {
        if (el.dataset.enter && this.def.acts[el.dataset.enter]) return this.def.acts[el.dataset.enter](el, c);
        if (el.form?.dataset.submit && el.tagName === 'INPUT') return this.def.acts[el.form.dataset.submit](el.form, c);
      }
      if (/^(BUTTON|A)$/.test(el.tagName) ? key === 'Enter' || (key === 'Space' && el.tagName === 'BUTTON') : key === 'Space' && el.type === 'checkbox') return this.click(el);
    }
  }

  /* ---------- ejecutar el código del estudiante ---------- */
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  // TypeScript: se quitan los tipos antes de ejecutar (tsstrip.js); el código JavaScript pasa igual
  function stripTypes(code) {
    if (typeof window === 'undefined' || !window.__tsStrip) return code;
    // tsstrip borra los nombres de import { test expect }, sin coma, en vez de avisar. Playwright real no lo acepta
    for (const [, n] of code.matchAll(/^[ \t]*import\s+(?:type\s+)?(?:[\w$]+\s*,\s*)?\{([^}'"]*)\}/mg))
      if (n.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '').split(',').some(x => x.trim() && !/^(?:type\s+)?[\w$]+(?:\s+as\s+[\w$]+)?$/.test(x.trim()))) throw new SyntaxError('falta una coma en el import');
    dosPuntos(code);
    return window.__tsStrip(code);
  }
  function prepare(code) {
    return code
      .replace(/^[ \t]*import\s+(?:[\w$*{}\s,]+?\s+from\s*|\{[^}]*\}\s*from\s*)?(["'])[^"'\n]*\1[ \t]*;?/mg, '')
      .replace(/^[ \t]*(const|let|var)\s*\{[^}]*\}\s*=\s*require\([^)]*\)[ \t]*;?/mg, '')
      .replace(/^\s*export\s+(default\s+)?/mg, '');
  }
  /* Separa el código en piezas (e: espacio, c: comentario, s: texto o regex, P: plantilla abierta en ${, w: palabra, p: signo)
     para quitar comentarios y vigilar bucles sin tocar textos, plantillas ni expresiones regulares. */
  const ANTES_DE_REGEX = new Set(['return', 'typeof', 'case', 'in', 'of', 'do', 'else', 'await', 'yield', 'void', 'delete', 'throw', 'new', 'instanceof']);
  function piezas(src) {
    const out = [], pila = [];
    let i = 0, ant = null;
    const pon = (t, v, x) => { const k = { t, v, ...x }; out.push(k); i += v.length; if (t !== 'e' && t !== 'c') ant = k; };
    const lee = re => { re.lastIndex = i; return re.exec(src)?.[0]; };
    const plantilla = () => { // desde ` o desde la } que cierra ${
      let j = i + 1;
      while (j < src.length && src[j] !== '`' && !(src[j] === '$' && src[j + 1] === '{')) j += src[j] === '\\' ? 2 : 1;
      const abre = src[j] === '$';
      if (abre) pila.push({ v: '`' });
      pon(abre ? 'P' : 's', src.slice(i, j + (abre ? 2 : 1)));
    };
    while (i < src.length) {
      const c = src[i]; let v;
      if ((v = lee(/\s+/y))) pon('e', v);
      else if ((v = lee(/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/y))) pon('c', v);
      else if ((v = lee(/"(?:[^"\\\n]|\\[\s\S])*"?|'(?:[^'\\\n]|\\[\s\S])*'?/y))) pon('s', v);
      else if (c === '`') plantilla();
      else if ((v = lee(/[\w$\u00aa-\uffff]+/y))) pon('w', v, { prop: ant?.v === '.' || ant?.v === '?.' });
      else if (c === '/' && (!ant || ant.t === 'P' || (ant.t === 'w' && !ant.prop && ANTES_DE_REGEX.has(ant.v)) || (ant.t === 'p' && !/^(\]|\+\+|--)$/.test(ant.v) && (ant.v !== ')' || ant.ctl))) &&
        (v = lee(/\/(?:[^/\\[\n]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/[a-z]*/y))) pon('s', v);
      else if (c === '}' && pila.at(-1)?.v === '`') { pila.pop(); plantilla(); }
      else {
        if ('([{'.includes(c)) { pila.push({ v: c, ctl: c === '(' && ant?.t === 'w' && !ant.prop && /^(if|while|for|with)$/.test(ant.v) }); pon('p', c); }
        else if (')]}'.includes(c)) { const x = pila.pop(); pon('p', c, { ctl: x?.ctl }); }
        else pon('p', lee(/\?\.|\+\+|--|\.\.\./y) || c);
      }
    }
    return out;
  }
  // tsstrip toma getByRole('button': { … }) como si fuera un tipo y lo borra. Playwright real no lo acepta: falta la coma
  function dosPuntos(code) {
    const pila = [{}]; let ln = 1, ant = null;
    for (const k of piezas(code)) {
      if (k.t === 'P') pila.push({}); else if (k.t === 's' && k.v[0] === '}') pila.pop();
      else if (k.t === 'p') {
        const x = pila.at(-1) || {};
        if ('([{'.includes(k.v)) pila.push({ v: k.v }); else if (')]}'.includes(k.v)) pila.pop();
        else if (k.v === '?') x.si = (x.si || 0) + 1;
        else if (k.v === ':' && x.si) x.si--;
        else if (k.v === ':' && x.v === '(' && ant?.t === 's') throw Object.assign(new SyntaxError('dos puntos en vez de coma'), { diag: { ln, txt: `después de ${ant.v.length > 40 ? 'ese texto' : ant.v} va una coma, no dos puntos.` } });
      }
      if (k.t !== 'e' && k.t !== 'c') ant = k;
      ln += k.v.split('\n').length - 1;
    }
  }
  const sinComentarios = src => piezas(String(src || '')).map(k => k.t === 'c' ? ' ' : k.v).join('');
  // agrega __vuelta() a la condición de cada while, do-while y for; así un bucle sin fin se corta en vez de congelar la página
  function vigilarBucles(src) {
    const ks = piezas(src), sig = k => { while (ks[k]?.t === 'e' || ks[k]?.t === 'c') k++; return k; };
    ks.forEach((k, n) => {
      if (k.t !== 'w' || k.prop || (k.v !== 'while' && k.v !== 'for')) return;
      const a = sig(n + 1); if (ks[a]?.v !== '(' || ks[a].t !== 'p') return;
      let z = a, prof = 0; const pc = [];
      for (; z < ks.length; z++) {
        const x = ks[z]; if (x.t === 'P') prof++; else if (x.t === 's' && x.v[0] === '}') prof--;
        if (x.t !== 'p') continue;
        if ('([{'.includes(x.v)) prof++; else if (')]}'.includes(x.v) && --prof === 0) break;
        if (x.v === ';' && prof === 1) pc.push(z);
      }
      if (!ks[z]) return;
      if (k.v === 'while') { ks[a].out = '(__vuelta() && ('; ks[z].out = '))'; }
      else if (pc.length === 2) {
        const vacia = sig(pc[0] + 1) === pc[1];
        ks[pc[0]].out = vacia ? '; __vuelta()' : '; __vuelta() && ('; if (!vacia) ks[pc[1]].out = ');';
      }
    });
    return ks.map(k => k.out ?? k.v).join('');
  }
  // compila el código del alumno; el error de sintaxis siempre sale del código original
  function compilar(nombres, code, F = AsyncFunction) {
    const original = new F(...nombres, code);
    try { return new F(...nombres, '__vuelta', vigilarBucles(code)); } catch { return original; }
  }
  /* ---------- errores de sintaxis en español ----------
     Devuelve { ln, txt }. vale(c) dice si c compila: se prueban correcciones de un solo signo y la línea
     se informa solo cuando todas las que sirven caen en la misma. Si no hay certeza, ln queda sin valor. */
  function diagnostico(code, error, quita, vale) {
    if (error?.diag) return error.diag;
    const partes = src => { let i = 0, ln = 1; const T = []; for (const k of piezas(src)) { if (k.t !== 'e' && k.t !== 'c') T.push({ ...k, i, ln, fin: i + k.v.length }); else if (k.t === 'c' && /^\/\*/.test(k.v) && !/^\/\*[\s\S]*\*\/$/.test(k.v)) T.roto = ln; i += k.v.length; ln += k.v.split('\n').length - 1; } return T; };
    const T = partes(code), es = (k, v) => k?.t === 'p' && k.v === v;
    /* 1. comillas y comentarios: un texto con ' o " siempre se cierra en su línea */
    if (T.roto) return { ln: T.roto, txt: 'falta cerrar el comentario que empieza con «/*». Se cierra con «*/».' };
    const abierto = k => !/^(?:(['"])(?:\\[\s\S]|(?!\1)[^\\])*\1|[`}](?:\\[\s\S]|[^\\`])*`)$/.test(k.v);
    const invertida = T.some(k => k.t === 's' && /^[`}]/.test(k.v) && abierto(k)), nInv = T.filter(k => k.v[0] === '`').length;
    for (const k of T) {
      if (invertida && k.v[0] === '`') return { ln: nInv === 1 ? k.ln : 0, txt: 'falta cerrar un texto que empieza con comilla invertida (`).' };
      if (k.t === 's' && /^['"]/.test(k.v) && abierto(k)) return { ln: k.ln, txt: `hay una comilla ${k.v[0]} sin su pareja. Cada texto empieza y termina con la misma comilla, en la misma línea.` };
      if (/^[wp]$/.test(k.t) && /[‘’“”„´]/.test(k.v)) return { ln: k.ln, txt: 'hay comillas tipográficas (‘ ’ “ ”), que suelen aparecer al copiar desde un documento o un chat. Cámbialas por comillas simples: \'texto\'.' };
    }
    const m = String(error.message), regex = m.match(/Unterminated regular expression.*\((\d+):/i);
    if (regex) return { ln: +regex[1], txt: 'falta cerrar una expresión regular. Empieza y termina con «/», por ejemplo /inventario/.' };
    let cupo = 600;   // tope de pruebas para no demorar el mensaje
    const sirve = c => cupo-- > 0 && vale(c);
    const con = (k, t) => code.slice(0, k) + t + code.slice(k), sin = k => code.slice(0, k.i) + code.slice(k.fin);
    const unica = l => cupo >= 0 && new Set(l.map(x => x.ln)).size === 1 ? l[0].ln : 0;

    /* 2. paréntesis, llaves y corchetes */
    const PAR = { ')': '(', '}': '{', ']': '[' }, CIERRA = { '(': ')', '{': '}', '[': ']' }, NOM = { ')': 'un paréntesis', '}': 'una llave', ']': 'un corchete' };
    const revisa = L => { // primer lugar donde los cierres no calzan
      const pila = [];
      for (let n = 0; n < L.length; n++) {
        const k = L[n], tope = pila.at(-1);
        if ((k.t === 's' || k.t === 'P') && k.v[0] === '}') { if (tope?.v !== '`') return { k, tope }; pila.pop(); }
        if (k.t === 'P') pila.push({ v: '`', ln: k.ln });
        if (k.t !== 'p') continue;
        if (CIERRA[k.v]) pila.push({ v: k.v, ln: k.ln, bucle: L[n - 1]?.v === 'for' || L[n - 2]?.v === 'for' });
        else if (PAR[k.v]) { if (tope?.v !== PAR[k.v]) return { k, tope }; pila.pop(); }
        else if (k.v === ';' && tope && (tope.v === '[' || (tope.v === '(' && !tope.bucle))) return { k, tope };
      }
      return pila.length ? { pila } : null;
    };
    const falla = revisa(T);
    if (falla) {
      const arreglos = [];
      T.forEach((k, n) => { if (k.t === 'p' && PAR[k.v] && !revisa(T.filter(x => x !== k)) && sirve(sin(k))) arreglos.push({ ln: k.ln, tipo: 'sobra' + k.v, txt: `sobra «${k.v}».` }); });
      for (const c of Object.keys(PAR)) for (let n = 0; n < T.length; n++) {
        const sig = T[n + 1]; if (c === ')' && es(sig, ',')) continue;
        if (!revisa([...T.slice(0, n + 1), { t: 'p', v: c, ln: 0 }, ...T.slice(n + 1)]) && sirve(con(T[n].fin, c))) arreglos.push({ ln: c === '}' && sig?.t === 'p' && PAR[sig.v] ? sig.ln : T[n].ln, tipo: 'cierra' + c, txt: `falta cerrar ${NOM[c]} con «${c}»${sig && sig.ln !== T[n].ln && !(c === '}' && PAR[sig.v]) ? ' al final de esta línea o justo después' : ''}.` });
      }
      T.forEach((k, n) => { // o falta el signo que abre
        for (const a of ['(', '{', '[']) if (!es(T[n + 1], a) && (a === '(' ? k.t === 'w' && k.v !== 'await' : k.t === 'w' || /^[)>=(,[:]$/.test(k.v)) && !revisa([...T.slice(0, n + 1), { t: 'p', v: a, ln: 0 }, ...T.slice(n + 1)]) && sirve(con(k.fin, a))) arreglos.push({ ln: k.ln, tipo: 'abre' + a, txt: `falta abrir ${NOM[CIERRA[a]]} con «${a}» después de «${k.v}».` });
      });
      const ln = arreglos.length && unica(arreglos);
      if (arreglos.length) return { ln, txt: new Set(arreglos.map(x => x.tipo)).size === 1 ? arreglos.map(x => x.txt).sort((a, b) => (arreglos[0].tipo === 'cierra}' ? -1 : 1) * (a.length - b.length))[0] : 'falta o sobra un paréntesis, una llave o un corchete.' };
      if (falla.pila) { const c = falla.pila.map(x => CIERRA[x.v]).reverse().join(''); if (!/undefined/.test(c) && sirve(code + '\n' + c)) return { txt: `el código termina antes de cerrar todo lo que abriste. Falta «${c}».` }; }
      const cerca = falla.k && falla.tope && falla.k.ln === falla.tope.ln && CIERRA[falla.tope.v];
      return { ln: cerca ? falla.k.ln : 0, txt: cerca ? `falta cerrar ${NOM[cerca]} con «${cerca}» antes de «${falla.k.v}».` : 'hay paréntesis, llaves o corchetes sin su pareja. Revisa que cada «(», «{» y «[» tenga su cierre.' };
    }

    /* 3. el archivo se lee bien, pero algo no está permitido: se busca en el código sin tipos */
    let js = null; try { js = quita(code); } catch {}
    const J = js === null ? [] : partes(js), fija = js !== null && js.split('\n').length === code.split('\n').length;   // si las líneas no coinciden, no se informan
    const pareja = n => { let d = 0; for (; n >= 0; n--) { if (J[n].t !== 'p') continue; if (PAR[J[n].v]) d++; else if (CIERRA[J[n].v] && --d === 0) break; } return n; };
    if (/\bawait\b/.test(m) || /reserved word/.test(m) || J.some(k => k.v === 'await' && !k.prop)) {
      const pila = [], faltan = new Map();
      const suelta = () => { while (pila.at(-1)?.corta) pila.pop(); };
      J.forEach((k, n) => {
        if (k.v === 'await' && k.t === 'w' && !k.prop) { const f = pila.findLast(x => x.f)?.f; if (f && !f.async && !faltan.has(f.k)) faltan.set(f.k, k.ln); }
        if (k.t !== 'p') { if (k.t === 'P') { if (k.v[0] === '}') { suelta(); pila.pop(); } pila.push({}); } else if (k.t === 's' && k.v[0] === '}') { suelta(); pila.pop(); } return; }
        const flecha = es(k, '>') && es(J[n - 1], '=') && J[n - 1].fin === k.i;
        if (flecha && !es(J[n + 1], '{')) { const a = es(J[n - 2], ')') ? pareja(n - 2) : n - 2; pila.push({ corta: true, f: { k: J[a], async: J[a - 1]?.v === 'async' } }); return; }
        if (CIERRA[k.v]) {
          let f = null;
          if (k.v === '{') {
            if (es(J[n - 1], '>') && es(J[n - 2], '=')) { const a = es(J[n - 3], ')') ? pareja(n - 3) : n - 3; f = { k: J[a], async: J[a - 1]?.v === 'async' }; }
            else if (es(J[n - 1], ')')) { let a = pareja(n - 1) - 1; if (J[a]?.t === 'w' && !/^(if|for|while|switch|catch|with)$/.test(J[a].v)) { if (J[a - 1]?.v === 'function') a--; f = { k: J[a], async: J[a - 1]?.v === 'async' }; } }
          }
          pila.push({ f });
        } else if (PAR[k.v]) { suelta(); pila.pop(); }
        else if (k.v === ',' || k.v === ';') suelta();
      });
      if (faltan.size) {
        const c = [...faltan.keys()].sort((a, b) => b.i - a.i).reduce((t, k) => t.slice(0, k.i) + 'async ' + t.slice(k.i), js), [k, usa] = [...faltan][0], seguro = fija && sirve(c);
        return { ln: seguro ? k.ln : 0, txt: seguro ? `usas await${usa === k.ln ? '' : ` (línea ${usa})`} dentro de una función que no es async. Escribe async antes de «${k.v}».` : 'usas await dentro de una función que no es async. Escribe async al comienzo de esa función.' };
      }
    }
    const doble = m.match(/Identifier '(.+?)' has already been declared/)?.[1];
    if (doble) {
      const bloques = [[]], todos = [bloques[0]], nombra = (n, fin) => { for (; J[n] && !fin(J[n]); n++) if (J[n].v === doble && J[n].t === 'w' && !es(J[n + 1], ':') && J[n + 1]?.v !== 'as') bloques.at(-1).push(J[n]); };
      J.forEach((k, n) => {
        if (k.t === 'P' && k.v[0] === '`' || es(k, '{')) { const b = []; bloques.push(b); todos.push(b); }
        else if (es(k, '}') || k.t === 's' && k.v[0] === '}') bloques.pop();
        else if (k.t === 'w' && !k.prop && /^(const|let|var|class|function|import)$/.test(k.v)) {
          if (k.v === 'import') nombra(n + 1, x => x.v === 'from' || x.t === 's');
          else if (es(J[n + 1], '{') || es(J[n + 1], '[')) nombra(n + 2, x => es(x, '}') || es(x, ']'));
          else if (J[n + 1]?.v === doble) bloques.at(-1).push(J[n + 1]);
        }
      });
      const rep = todos.filter(b => b.length > 1), seguro = fija && rep.length === 1;
      return { ln: seguro ? rep[0][1].ln : 0, txt: `«${doble}» ya está declarada${seguro && rep[0][0].ln !== rep[0][1].ln ? ` en la línea ${rep[0][0].ln}` : ''}. Cada const, let o class se declara una sola vez: usa otro nombre o borra la repetida.` };
    }
    if (/Missing initializer/.test(m)) {
      const k = J.find((k, n) => { if (k.v !== 'const' || k.prop || k.t !== 'w') return false; let j = n + 1; if (es(J[j], '{') || es(J[j], '[')) { let d = 0; do { if (CIERRA[J[j]?.v]) d++; else if (PAR[J[j]?.v]) d--; j++; } while (d && J[j]); } else j++; return !es(J[j], '=') && !/^(of|in)$/.test(J[j]?.v); });
      return { ln: fija && k ? k.ln : 0, txt: 'una const necesita un valor al crearla, por ejemplo: const usuario = \'standard_user\';' };
    }

    /* 4. falta o sobra un signo suelto */
    const arreglos = [], pila = [], valor = k => k && (k.t === 'w' || k.t === 's'), pon = (ln, txt) => arreglos.push({ ln, txt });
    T.forEach((k, n) => {
      const sig = T[n + 1], ant = T[n - 1];
      if (k.t === 'p' && CIERRA[k.v]) pila.push(k.v === '{' && !/^([(,[:=]|return|import|export|const|let|type)$/.test(ant?.v) ? 'bloque' : 'lista');
      else if (k.t === 'p' && PAR[k.v]) pila.pop();
      if (es(k, ')') && es(sig, '{') && sirve(con(k.fin, ' =>'))) pon(k.ln, 'falta la flecha «=>» entre «)» y «{».');
      if (sig && (valor(k) || es(k, ')') || es(k, '}') || es(k, ']')) && (valor(sig) || es(sig, '{') || es(sig, '['))) {
        const coma = pila.at(-1) === 'lista' && sirve(con(k.fin, ',')), punto = sig.t === 'w' && (k.t === 'w' || es(k, ')')) && sirve(con(k.fin, '.'));
        const corto = x => x.v.length > 24 ? x.v.slice(0, 24) + '…' : x.v;
        if (coma || punto) pon(k.ln, `falta ${coma && punto ? 'una coma o un punto' : coma ? 'una coma' : 'un punto'} entre «${corto(k)}» y «${corto(sig)}».`);
      }
      if (k.t === 's' && T[n - 1]?.v !== 'from' && T.slice(0, n).findLast(x => x.v === 'import' || es(x, ';'))?.v === 'import' && sirve(con(k.i, ' from '))) pon(k.ln, 'al import le falta la palabra from antes del nombre del paquete.');
      if (k.t === 'p' && !CIERRA[k.v] && !PAR[k.v] && sirve(sin(k))) pon(k.ln, `sobra «${k.v}».`);
    });
    if (arreglos.length) { const ln = unica(arreglos); return { ln, txt: ln || new Set(arreglos.map(x => x.txt)).size === 1 ? arreglos[0].txt : 'falta o sobra un signo, como una coma o un punto.' }; }
    /* 5. si el código compila al quitar una sola línea, y ninguna otra, el problema está ahí */
    const L = code.split('\n'), malas = L.length > 400 ? [] : L.flatMap((x, n) => x.trim() && sirve(L.map((y, j) => j === n ? '' : y).join('\n')) ? [{ ln: n + 1 }] : []);
    const ln = malas.length ? unica(malas) : 0;
    return { ln, txt: ln ? 'esta línea no está bien escrita. Compárala con los ejemplos de la lección.' : 'hay algo mal escrito. Revisa comas, paréntesis, llaves y comillas.' };
  }
  const DETENIDO = 'Detuviste la ejecución antes de que terminara.';
  function guardia(alCortar) {
    const g = { t: 0, fin: null, parar: false };
    g.vuelta = () => {
      if (g.parar) throw new PWError(DETENIDO);
      const ahora = performance.now();
      if (!g.t) { g.t = ahora; setTimeout(() => { g.t = 0; }); } // vuelve a cero cada vez que el código suelta el navegador
      else if (ahora - g.t > 1500) {
        g.fin = new PWError('Bucle sin fin: un while o un for se repite sin parar y nunca espera nada, así que congelaría el navegador.\nRevisa la condición: algo dentro del bucle tiene que hacer que deje de cumplirse. Para esperar un elemento no necesitas un bucle: usa await expect(localizador).toBeVisible().');
        alCortar?.(g.fin); throw g.fin;
      }
      return true;
    };
    return g;
  }
  // espera código del alumno que corre fuera de un test, con tope de tiempo y opción de detener
  function conTope(p, signal) {
    return new Promise((ok, no) => {
      const parar = () => no(new PWError(DETENIDO)), t = setTimeout(() => no(new PWError('El código fuera de los tests tardó más de 30 segundos.')), 30000);
      if (signal?.aborted) parar();
      signal?.addEventListener('abort', parar);
      Promise.resolve(p).then(ok, no).finally(() => { clearTimeout(t); signal?.removeEventListener('abort', parar); });
    });
  }
  // corre una función del alumno dentro de un test: se corta si se acaba el tiempo, si se detiene o si hay un bucle sin fin
  async function vigilar(run, g, signal, fn) {
    if (run.fin) throw run.fin;
    const corte = new Promise((_, no) => { run.alCancelar = no; }); corte.catch(() => {});
    const parar = () => run.cancelar(new PWError(DETENIDO));
    signal?.addEventListener('abort', parar);
    run.ultima = performance.now();
    // si el alumno espera con su propio setTimeout, el reloj del test avanza con el tiempo real
    const reloj = setInterval(() => { const t = performance.now(); if (!run.activas && t - run.ultima > 100) { run.tick(t - run.ultima); run.ultima = t; } }, 100);
    if (signal?.aborted) parar();
    const p = run.fin ? Promise.resolve() : (async () => fn())();
    try { await Promise.race([p, corte]); if (run.fin) throw run.fin; }
    finally {
      clearInterval(reloj); signal?.removeEventListener('abort', parar);
      if (run.fin) { g.parar = true; await Promise.race([p.catch(() => {}), sleep(300)]); g.parar = false; }
    }
  }
  async function execute(code, appDef, root, ui, { delay = 160, signal } = {}) {
    const result = { code, tests: [], error: null };
    const top = { hooks: { before: [], after: [] }, parent: null, title: '' };
    let scope = top; const tests = [];
    const test = (title, a, b) => { const fn = typeof a === 'function' ? a : b; if (typeof fn !== 'function') throw new PWError(`test('${title}') necesita una función async como segundo argumento`); tests.push({ title: (scope.title ? scope.title + ' › ' : '') + title, fn, scope }); };
    test.only = test; test.skip = () => {}; test.fixme = () => {};
    test.describe = (title, a, b) => { const fn = typeof a === 'function' ? a : b; const s = { hooks: { before: [], after: [] }, parent: scope, title: (scope.title ? scope.title + ' › ' : '') + title }; const prev = scope; scope = s; try { fn(); } finally { scope = prev; } };
    test.describe.serial = test.describe; test.describe.parallel = test.describe; test.describe.configure = o => { if (o?.timeout !== undefined) tope = o.timeout; }; test.describe.only = test.describe; test.describe.skip = () => {};
    const hook = lista => (a, b) => scope.hooks[lista].push(typeof a === 'function' ? a : b); // el título es opcional
    test.beforeEach = hook('before'); test.afterEach = hook('after'); test.beforeAll = hook('before');
    test.afterAll = () => {};
    test.use = () => {};
    let tope = 30000;
    test.setTimeout = ms => { if (cur) { cur.plazo(ms); cur.vence = cur.limite; } else tope = ms; };
    test.slow = () => { if (cur) test.setTimeout(cur.limite * 3); };
    test.step = async (t, fn) => { cur?.log({ desc: `test.step('${t}')`, type: 'step', status: 'ok', awaited: true }); return fn(); };
    let cur = null;
    const expect = makeExpect(() => cur), g = guardia(e => cur?.cancelar(e));
    let fn;
    try { result.js = stripTypes(code); const zod = /^[ \t]*(import\b[^;'"]*\bz\b[^;'"]*from\s*|const\s*\{[^}]*\bz\b[^}]*\}\s*=\s*require\(\s*)['"]zod['"]/m.test(result.js), f = compilar(['test', 'expect', ...(zod ? ['z'] : [])], prepare(result.js));
      fn = (t, e, v) => zod ? f(t, e, makeZod(), v) : f(t, e, v); }
    catch (e) {
      const d = diagnostico(code, e, stripTypes, c => { try { new AsyncFunction('test', 'expect', prepare(stripTypes(c))); return true; } catch { return false; } });
      result.error = `Error de sintaxis${d.ln ? ` en la línea ${d.ln}` : ''}: ${d.txt}`; return result;
    }
    try { await conTope(fn(test, expect, g.vuelta), signal); if (g.fin) throw g.fin; }
    catch (e) { g.parar = true; result.error = (e.name === 'ReferenceError' ? 'ReferenceError: ' : '') + e.message; return result; }
    if (!tests.length) { result.error = 'No se encontró ningún test. Escribe tu código dentro de test(\'nombre\', async ({ page }) => { ... });'; return result; }
    for (const t of tests) {
      cur = new Run(appDef, root, ui, delay); cur.plazo(tope);
      ui?.testStart(t.title);
      const page = makePage(cur), request = makeRequest(cur);
      const chain = []; for (let s = t.scope; s; s = s.parent) chain.unshift(s);
      const tr = { title: t.title, ok: true, error: null, entries: cur.entries, run: cur };
      try {
        const run = cur;
        await vigilar(run, g, signal, async () => {
          run.fase = 'before'; for (const s of chain) for (const h of s.hooks.before) await h({ page, request, baseURL: BASE });
          run.fase = null; await t.fn({ page, baseURL: BASE, request });
          for (const s of chain.slice().reverse()) for (const h of s.hooks.after) await h({ page, request });
        });
        await sleep(30);
        const lost = cur.entries.filter(e => !e.awaited);
        if (lost.length) { tr.ok = false; tr.error = `Falta await en ${lost.length === 1 ? 'esta línea' : 'estas líneas'}:\n` + lost.map(e => '  • ' + e.desc).join('\n') + '\nSin await, el test no espera a que termine la acción y termina antes de tiempo.'; lost.forEach(e => { e.status = 'lost'; ui?.update(e); }); }
        const softFail = cur.entries.find(e => e.soft && e.status === 'fail');
        if (tr.ok && softFail) { tr.ok = false; tr.error = 'Falló una aserción soft:\n' + softFail.error; }
      } catch (e) {
        tr.ok = false; tr.error = e.message;
        const lost = cur.entries.filter(x => !x.awaited);
        lost.forEach(x => { x.status = 'lost'; ui?.update(x); });
        if (lost.length && !signal?.aborted) tr.error = `Falta await en:\n` + lost.map(x => '  • ' + x.desc).join('\n') + '\nEsa acción nunca se esperó, por eso falló lo que venía después:\n' + e.message;
      }
      tr.url = cur.app.url; tr.state = copia(cur.app.state); tr.html = root.innerHTML;
      await cur.asentar(signal);
      result.tests.push(tr);
      ui?.testEnd(tr);
      if (signal?.aborted) { result.detenido = true; if (result.tests.length < tests.length) result.error = DETENIDO; break; }
    }
    g.parar = true; // lo que haya quedado suelto termina en su próxima vuelta
    return result;
  }

  /* ---------- Cucumber.js: Gherkin + step definitions + World ---------- */
  const KW_STEP = /^(Given|When|Then|And|But|\*|Dado|Dada|Dados|Dadas|Cuando|Entonces|Y|E|Pero)\s+(.*)$/;
  const KW_FEAT = /^(Feature|Característica|Caracteristica|Funcionalidad|Necesidad del negocio)\s*:\s*(.*)$/i;
  const KW_BACK = /^(Background|Antecedentes|Contexto)\s*:/i;
  const KW_OUT = /^(Scenario Outline|Scenario Template|Esquema del escenario|Plantilla del escenario)\s*:\s*(.*)$/i;
  const KW_SCN = /^(Scenario|Example|Escenario|Ejemplo)\s*:\s*(.*)$/i;
  const KW_EX = /^(Examples|Scenarios|Ejemplos)\s*:/i;
  function parseGherkin(src) {
    const f = { title: '', background: [], scenarios: [], errors: [] };
    let mode = null, cur = null, lastStep = null, exHead = null;
    const es = /^\s*#\s*language:\s*es\b/m.test(src.split('\n').find(l => l.trim()) || '');
    f.lang = es ? 'es' : 'en';
    const ES_KW = /^(Característica|Caracteristica|Funcionalidad|Necesidad del negocio|Antecedentes|Contexto|Esquema del escenario|Plantilla del escenario|Escenario|Ejemplo|Ejemplos|Dado|Dada|Dados|Dadas|Cuando|Entonces|Y|E|Pero)\b/;
    const EN_KW = /^(Feature|Background|Scenario Outline|Scenario Template|Scenario|Example|Examples|Scenarios|Given|When|Then|And|But)\b/;
    src.split('\n').forEach((raw, n) => {
      const line = raw.trim(), ln = n + 1;
      if (!line || line.startsWith('#') || line.startsWith('@')) return;
      if (!es && ES_KW.test(line) && /^\S+( del escenario)?\s*:|^(Dado|Dada|Dados|Dadas|Cuando|Entonces|Y|E|Pero)\s/.test(line)) { f.errors.push(`Línea ${ln}: «${line.split(/[\s:]/)[0]}» es una palabra clave en español. Escríbela en inglés (Feature, Background, Scenario, Given, When, Then, And) o agrega # language: es en la primera línea del archivo.`); return; }
      if (es && EN_KW.test(line) && /^(Feature|Background|Scenario|Scenario Outline|Scenario Template|Example|Examples|Scenarios)\s*:|^(Given|When|Then|And|But)\s/.test(line)) { f.errors.push(`Línea ${ln}: el archivo dice # language: es, así que «${line.split(/[\s:]/)[0]}» no es válida. Usa las palabras en español o quita esa primera línea para escribir en inglés.`); return; }
      let m;
      if ((m = line.match(KW_FEAT))) { f.title = m[2]; mode = 'feat'; return; }
      if (KW_BACK.test(line)) { mode = 'bg'; lastStep = null; return; }
      if ((m = line.match(KW_OUT))) { cur = { title: m[2], steps: [], outline: true, rows: [], ln }; f.scenarios.push(cur); mode = 'sc'; exHead = null; lastStep = null; return; }
      if ((m = line.match(KW_SCN))) { cur = { title: m[2], steps: [], ln }; f.scenarios.push(cur); mode = 'sc'; lastStep = null; return; }
      if (KW_EX.test(line)) { mode = 'ex'; exHead = null; return; }
      if (line.startsWith('|')) {
        const cells = line.replace(/^\||\|$/g, '').split('|').map(c => c.trim());
        if (mode === 'ex' && cur) { if (!exHead) exHead = cells; else cur.rows.push(Object.fromEntries(exHead.map((h, i) => [h, cells[i] ?? '']))); return; }
        if (lastStep) { (lastStep.table ||= []).push(cells); return; }
        f.errors.push(`Línea ${ln}: tabla fuera de lugar`); return;
      }
      if ((m = line.match(KW_STEP))) {
        const st = { kw: m[1], text: m[2].trim(), ln };
        if (mode === 'bg') f.background.push(st);
        else if (mode === 'sc' && cur) cur.steps.push(st);
        else f.errors.push(`Línea ${ln}: el paso «${line}» no está dentro de un Escenario ni de Antecedentes`);
        lastStep = st; return;
      }
      // descripción libre: va justo después del título, antes del primer paso o de la tabla
      const inicio = mode === 'feat' || (mode === 'bg' && !f.background.length) || (mode === 'sc' && !cur.steps.length) || (mode === 'ex' && !exHead);
      if (inicio && !/^(given|when|then|and|but|dad[oa]s?|cuando|entonces|pero)\s/i.test(line)) return;
      f.errors.push(`Línea ${ln}: no entiendo «${line}». ` + (es ? 'Los pasos empiezan con Dado, Cuando, Entonces, Y o Pero.' : 'Los pasos empiezan con Given, When, Then, And o But.'));
    });
    if (f.scenarios.length && !/^\s*(Feature|Característica|Caracteristica|Funcionalidad|Necesidad del negocio)\s*:/im.test(src)) f.errors.push('Falta la línea ' + (es ? 'Característica:' : 'Feature:') + ' con el nombre de la funcionalidad, antes de los escenarios.');
    const out = [];
    for (const sc of f.scenarios) {
      if (!sc.outline) { out.push(sc); continue; }
      if (!sc.rows.length) f.errors.push(`El esquema «${sc.title}» no tiene Ejemplos con datos`);
      sc.rows.forEach((row, i) => out.push({ title: `${sc.title} (ejemplo ${i + 1})`, ln: sc.ln, outline: true,
        steps: sc.steps.map(st => ({ ...st, text: st.text.replace(/<([^>]+)>/g, (_, k) => row[k] ?? `<${k}>`) })) }));
    }
    f.runs = out;
    return f;
  }
  const PARAM = { string: ['(?:"([^"]*)"|\'([^\']*)\')', 2], int: ['(-?\\d+)', 1], float: ['(-?\\d*\\.?\\d+)', 1], word: ['([^\\s]+)', 1], '': ['(.*)', 1] };
  const reEsc = s => s.replace(/[.*+?^$|[\]\\]/g, '\\$&');
  function compileExpr(src) {
    if (src instanceof RegExp) return { re: src, types: null };
    let out = '', i = 0; const types = [];
    while (i < src.length) {
      const c = src[i];
      if (c === '\\' && i + 1 < src.length) { out += reEsc(src[i + 1]); i += 2; continue; }
      if (c === '{') { const j = src.indexOf('}', i), name = src.slice(i + 1, j); if (!PARAM[name]) throw new PWError(`Tipo de parámetro desconocido {${name}}. Usa {string}, {int}, {float} o {word}.`); out += PARAM[name][0]; types.push(name); i = j + 1; continue; }
      if (c === '(') { const j = src.indexOf(')', i); if (j < 0) throw new PWError('hay un «(» que no se cierra. En el texto de un step, los paréntesis marcan una parte opcional: producto(s).'); out += '(?:' + reEsc(src.slice(i + 1, j)) + ')?'; i = j + 1; continue; }
      out += reEsc(c); i++;
    }
    return { re: new RegExp('^' + out + '$'), types };
  }
  function matchStep(def, text) {
    const m = text.match(def.re); if (!m) return null;
    if (!def.types) return m.slice(1);
    const args = []; let g = 1;
    for (const t of def.types) {
      if (t === 'string') { args.push(m[g] ?? m[g + 1]); g += 2; }
      else { const v = m[g++]; args.push(t === 'int' ? parseInt(v, 10) : t === 'float' ? parseFloat(v) : v); }
    }
    return args;
  }
  function snippet(kw, text, ts) {
    const map = { Dado: 'Given', Dada: 'Given', Dados: 'Given', Dadas: 'Given', Cuando: 'When', Entonces: 'Then', Y: 'Given', E: 'Given', Pero: 'Given', And: 'Given', But: 'Given', '*': 'Given' };
    let n = 0; const params = [];
    const expr = text.replace(/"[^"]*"/g, () => { params.push('texto' + (++n > 1 ? n : '') + (ts ? ': string' : '')); return '{string}'; }).replace(/\b\d+\b/g, () => { params.push('numero' + (params.length + 1) + (ts ? ': number' : '')); return '{int}'; });
    if (ts) params.unshift('this: CustomWorld');
    return `${map[kw] || kw}('${expr.replace(/'/g, "\\'")}', async function (${params.join(', ')}) {\n  // escribe aquí el paso\n});`;
  }
  /* Cada archivo .js es un módulo con su propio ámbito, como en Node. import y export se pasan a require y exports. */
  function aModulo(code) {
    const sale = [], llaves = t => t.replace(/\s+as\s+/g, ': ');
    const js = code
      .replace(/^[ \t]*import\s+(?:([\w$]+)\s*,?\s*)?(?:\*\s*as\s+([\w$]+)\s*|(\{[^}]*\})\s*)?from\s*((["'])[^"'\n]*\5)/mg, (_, d, todo, n, de) =>
        [d && `const ${d} = __defecto(require(${de}))`, todo && `const ${todo} = require(${de})`, n && `const ${llaves(n)} = require(${de})`].filter(Boolean).join('; '))
      .replace(/^[ \t]*import\s*((["'])[^"'\n]*\2)/mg, 'require($1)')
      .replace(/^([ \t]*)export\s+default\s+((?:class|(?:async\s+)?function\s*\*?)\s+([\w$]+))/mg, (_, e, t, n) => { sale.push(`default: ${n}`); return e + t; })
      .replace(/^[ \t]*export\s+default\s+/mg, 'exports.default = ')
      .replace(/^[ \t]*export\s*\{([^}]*)\}/mg, (_, t) => { for (const x of t.split(',')) { const [a, b = a] = x.trim().split(/\s+as\s+/); if (a) sale.push(`${b}: ${a}`); } return ''; })
      .replace(/^([ \t]*)export\s+((?:const|let|var|class|(?:async\s+)?function\s*\*?)\s+([\w$]+))/mg, (_, e, t, n) => { sale.push(n); return e + t; });
    // el bloque permite declarar lo que ya llega como parámetro: const { Given } = require(…)
    return `{\n${js}\n${sale.length ? `;Object.assign(exports, { ${sale.join(', ')} });\n` : ''}}`;
  }
  async function executeBdd(files, appDef, root, ui, { delay = 160, signal, label = n => n } = {}) {
    const ts = files.some(f => label(f.name) !== f.name); // en TypeScript los mensajes hablan de import/export
    const featureFiles = files.filter(f => f.name.endsWith('.feature'));
    const jsFiles = files.filter(f => f.name.endsWith('.js'));
    const code = jsFiles.map(f => `// ${f.name}\n${f.code}`).join('\n\n');
    const result = { code, files: Object.fromEntries(files.map(f => [f.name, f.code])), js: {}, tests: [], error: null, feature: null };
    const defs = [], before = [], after = [], beforeAll = [], afterAll = [];
    let World = function () {}; let cur = null, tope = 5000; // cada step y cada hook tiene 5 s, como en Cucumber
    const g = guardia(e => cur?.cancelar(e)), dueno = new Map(); let archivo = '';   // dueno: en qué archivo está cada step y cada hook
    const reg = kind => (pattern, a, b) => {
      const fn = typeof a === 'function' ? a : b;
      if (typeof fn !== 'function') throw new PWError(`${kind}('${pattern}') necesita una función como segundo argumento`);
      let c; try { c = compileExpr(pattern); } catch (e) { throw new PWError(`En el step «${pattern}»: ${e.message}`); }
      dueno.set(fn, archivo);
      defs.push({ kind, pattern: String(pattern), fn, tope: typeof a === 'object' ? a?.timeout : undefined, ...c });
    };
    const hook = list => (a, b) => { const fn = typeof a === 'function' ? a : b; dueno.set(fn, archivo); list.push(fn); };
    const browser = { newContext: async () => ({ newPage: async () => makePage(cur), close: async () => {} }), newPage: async () => makePage(cur), close: async () => {} };
    const chromium = { launch: async () => browser };
    const api = {
      Given: reg('Given'), When: reg('When'), Then: reg('Then'), defineStep: reg('Given'),
      Before: hook(before), After: hook(after), BeforeAll: hook(beforeAll), AfterAll: hook(afterAll),
      setWorldConstructor: W => { World = W; }, setDefaultTimeout: ms => { tope = ms; },
      World: function (opts) { this.attach = () => {}; this.parameters = opts?.parameters || {}; },
      chromium, firefox: chromium, webkit: chromium, expect: makeExpect(() => cur)
    };
    const names = [...Object.keys(api), 'require', 'module', 'exports', '__defecto'], mods = new Map(), sinJs = n => n.split('/').pop().replace(/\.[jt]s$/, '');
    for (const f of jsFiles) {
      const nom = label(f.name);
      try {
        const limpio = result.js[f.name] = stripTypes(f.code), js = aModulo(limpio) + `\n//# sourceURL=${nom}`;
        let fn; try { fn = compilar(names, js, Function); } catch { fn = compilar(names, js); }   // asíncrono solo si usa await fuera de una función
        mods.set(sinJs(f.name), { fn, name: nom, code: f.code, module: { exports: {} }, listo: null });
      } catch (e) {
        const d = diagnostico(f.code, e, stripTypes, c => { try { new AsyncFunction(...names, aModulo(stripTypes(c))); return true; } catch { return false; } });
        result.error = `Error de sintaxis en ${nom}${d.ln ? `, línea ${d.ln}` : ''}: ${d.txt}`; return result;
      }
    }
    const CUKE = ['Given', 'When', 'Then', 'defineStep', 'Before', 'After', 'BeforeAll', 'AfterAll', 'setWorldConstructor', 'setDefaultTimeout', 'World'];
    // una librería avisa si le piden algo que viene de la otra
    const libreria = (suyos, de, otra) => new Proxy(Object.fromEntries(Object.entries(api).filter(([k]) => CUKE.includes(k) === suyos)), { get: (t, k) => {
      if (!(k in t) && Object.hasOwn(api, k)) throw new PWError(`${k} no viene de '${de}'. Impórtalo así: ${ts ? `import { ${k} } from '${otra}';` : `const { ${k} } = require('${otra}');`}`);
      return t[k];
    } });
    const cuke = libreria(true, '@cucumber/cucumber', '@playwright/test'), pw = libreria(false, '@playwright/test', '@cucumber/cucumber');
    const carga = m => {
      if (m.listo) return m.module.exports;
      const antes = archivo; archivo = m.name; m.listo = Promise.resolve();
      const propios = { require: pide, module: m.module, exports: m.module.exports, __defecto: x => x?.default ?? x };
      try { m.listo = Promise.resolve(m.fn(...names.map(n => propios[n] ?? api[n]), g.vuelta)); m.listo.catch(() => {}); return m.module.exports; }
      finally { archivo = antes; }
    };
    const pide = ruta => {
      if (ruta === '@cucumber/cucumber') return cuke;
      if (/^(@playwright\/test|playwright|playwright-core)$/.test(ruta)) return pw;
      const m = /^\.{0,2}\//.test(ruta) && mods.get(sinJs(ruta));
      if (!m) throw new PWError(/^\.{0,2}\//.test(ruta) ? `No existe el archivo '${ruta}' que pide el ${ts ? 'import' : 'require'}. Archivos disponibles: ${[...mods.values()].map(x => x.name).join(', ')}.` : `El paquete '${ruta}' no está soportado en el laboratorio.`);
      return carga(m);
    };
    // agrega al error en qué archivo ocurrió y qué falta importar o exportar
    const explica = (e, donde) => {
      const m = e.message, n = (m.match(/^(?:.*\.)?([\w$]+) is not (?:defined|a constructor)/) || [])[1];
      if (!n || e instanceof PWError) return m;
      const en = [...mods.values()].map(x => [x.name, (e.stack || '').indexOf(x.name + ':')]).filter(x => x[1] >= 0).sort((a, b) => a[1] - b[1])[0]?.[0] || donde;
      const de = [...mods.values()].find(x => x.name !== en && new RegExp(`\\b(class|const|let|var|function)\\s+${n.replace(/\$/g, '\\$')}\\b`).test(sinComentarios(x.code)));
      if (!de) return `${m} (en ${en})`;
      return `${m} (en ${en}).\n${n} está en ${de.name}. Revisa las dos partes:\n  • ${de.name} lo exporta: ${ts ? `export class ${n} { … }` : `module.exports = { ${n} };`}\n  • ${en} lo importa: ${ts ? `import { ${n} } from '…/${sinJs(de.name)}';` : `const { ${n} } = require('…/${sinJs(de.name)}');`}`;
    };
    for (const m of mods.values()) {
      try { archivo = m.name; carga(m); await conTope(m.listo, signal); if (g.fin) throw g.fin; }
      catch (e) { g.parar = true; result.error = g.fin === e || e instanceof PWError && e.message === DETENIDO ? e.message : `Error al cargar ${m.name}: ${explica(e, m.name)}`; return result; }
    }
    if (!featureFiles.length) { result.error = 'No hay ningún archivo .feature.'; return result; }
    const feat = parseGherkin(featureFiles.map(f => f.code).join('\n'));
    result.feature = feat;
    if (feat.errors.length) { result.error = 'Error en el .feature:\n' + feat.errors.join('\n'); return result; }
    if (!feat.runs.length) { result.error = 'El .feature no tiene ningún Escenario.'; return result; }
    try { for (const h of beforeAll) await conTope(h.call({}), signal); } catch (e) { result.error = 'Falló BeforeAll: ' + explica(e, 'el hook BeforeAll'); return result; }
    for (const sc of feat.runs) {
      cur = new Run(appDef, root, ui, delay); cur.espera = 30000; cur.bdd = true;
      const run = cur, correr = (fn, ms = tope) => { run.plazo(ms); return vigilar(run, g, signal, fn); };
      ui?.testStart('Escenario: ' + sc.title);
      const tr = { title: sc.title, ok: true, error: null, entries: cur.entries, run: cur, steps: [] };
      let world;
      try { world = new World({ parameters: {} }); } catch (e) { world = {}; tr.ok = false; tr.error = 'Error al crear el World: ' + explica(e, 'el World'); }
      const steps = [...feat.background, ...sc.steps];
      try {
        if (tr.ok) for (const h of before) try { await correr(() => h.call(world, { pickle: { name: sc.title } })); }
          catch (e) { throw signal?.aborted ? e : new PWError(`Falló el hook Before de ${dueno.get(h)}: ${explica(e, dueno.get(h))}`); }
        tr.pages = Object.values(world).map(v => v?.constructor?.name); // lo que dejó listo el Before
        if (tr.ok && !world.page) throw new PWError('El World no tiene this.page. En un hook Before crea el navegador y la página, por ejemplo:\n  this.browser = await chromium.launch();\n  this.page = await this.browser.newPage();');
        for (const st of tr.ok ? steps : []) {
          const ge = cur.log({ desc: `${st.kw} ${st.text}`, type: 'gstep', status: 'running', awaited: true, ln: st.ln });
          tr.steps.push(ge);
          const hits = defs.map(d => ({ d, args: matchStep(d, st.text) })).filter(x => x.args);
          if (!hits.length) { ge.status = 'fail'; ge.error = 'Paso sin definir. Puedes definirlo así:\n' + snippet(st.kw, st.text, ts); ui?.update(ge); throw new PWError(`Paso sin definir: «${st.text}»`); }
          if (hits.length > 1) { ge.status = 'fail'; ge.error = 'Paso ambiguo: coincide con\n' + hits.map(h => '  • ' + h.d.pattern).join('\n'); ui?.update(ge); throw new PWError(`Paso ambiguo: «${st.text}»`); }
          const { d, args } = hits[0];
          const extra = st.table ? [{ raw: () => st.table, rows: () => st.table.slice(1), hashes: () => st.table.slice(1).map(r => Object.fromEntries(st.table[0].map((h, i) => [h, r[i]]))) }] : [];
          const n0 = cur.entries.length;
          try {
            const nArgs = args.length + extra.length;
            if (d.fn.length !== nArgs) throw new PWError(`La función del step «${d.pattern}» recibe ${d.fn.length} ${d.fn.length === 1 ? 'parámetro' : 'parámetros'} y debería recibir ${nArgs}: uno por cada valor que captura el texto${extra.length ? ', más la tabla' : ''}.`);
            await correr(() => d.fn.apply(world, [...args, ...extra]), d.tope);
            await sleep(0);
            const lost = cur.entries.slice(n0).filter(e => !e.awaited);
            if (lost.length) { lost.forEach(e => { e.status = 'lost'; ui?.update(e); }); throw new PWError('Falta await dentro del step en:\n' + lost.map(e => '  • ' + e.desc).join('\n') + '\nSin await, el step termina antes de que la acción ocurra.'); }
            ge.status = 'ok'; ui?.update(ge);
          }
          catch (e) {
            ge.status = 'fail';
            let msg = explica(e, dueno.get(d.fn));
            if (e instanceof TypeError && /undefined/.test(msg)) msg = (/^(async\s*)?(\([^)]*\)|[\w$]+)\s*=>/.test(String(d.fn)) ? '¿Usaste una función flecha (=>)? En Cucumber los steps se escriben con async function () { ... } para poder usar this.\n'
              : 'El step usa algo que no existe. Si es una page de this (por ejemplo this.carro), revisa que el hook Before de ' + label('world.js') + ' la cree con ese nombre.\n') + e.message;
            ge.error = msg; ui?.update(ge); throw new PWError(msg);
          }
        }
      } catch (e) { tr.ok = false; tr.error = tr.error || e.message; }
      for (const h of after) {
        try { await correr(() => h.call(world, { result: { status: tr.ok ? 'PASSED' : 'FAILED' } })); }
        catch (e) { if (tr.ok) { tr.ok = false; tr.error = `Falló el hook After de ${dueno.get(h)}: ` + explica(e, dueno.get(h)); } break; }
      }
      await sleep(30);
      const lost = cur.entries.filter(e => !e.awaited);
      if (lost.length) { lost.forEach(e => { e.status = 'lost'; ui?.update(e); }); if (tr.ok) { tr.ok = false; tr.error = 'Falta await en:\n' + lost.map(e => '  • ' + e.desc).join('\n'); } }
      tr.url = cur.app.url; tr.state = copia(cur.app.state); tr.html = root.innerHTML;
      await cur.asentar(signal);
      result.tests.push(tr); ui?.testEnd(tr);
      if (signal?.aborted) { result.detenido = true; if (result.tests.length < feat.runs.length) result.error = DETENIDO; break; }
    }
    try { for (const h of afterAll) await conTope(h.call({}), signal); } catch {}
    g.parar = true;
    return result;
  }

  /* ---------- modo explorar: sugerir localizadores como el "pick locator" de Playwright ---------- */
  const PICKABLE = new Set(['button', 'link', 'textbox', 'searchbox', 'spinbutton', 'checkbox', 'radio', 'combobox', 'heading', 'cell', 'columnheader', 'row', 'listitem', 'status', 'alert', 'img', 'option']);
  function pickTarget(el, root) {
    if (el.tagName === 'LABEL' && el.control) return el.control;
    for (let e = el; e && e !== root; e = e.parentElement) {
      if (e.dataset?.testid || PICKABLE.has(roleOf(e))) {
        // en un contenedor (tarjeta o fila) se prefiere el texto que se tocó
        if (e !== el && /^(listitem|row)$/.test(roleOf(e)) && norm([...el.childNodes].filter(n => n.nodeType === 3).map(n => n.data).join(''))) return el;
        return e;
      }
    }
    return el;
  }
  const q1 = s => `'${String(s).replace(/'/g, "\\'")}'`;
  function suggest(el, root) {
    const out = [];
    const add = (code, list) => { if (list.includes(el) && !out.some(o => o.code === code)) out.push({ code: 'page.' + code, count: list.length }); };
    const role = roleOf(el), name = accName(el);
    if (role && name && name.length <= 60 && !/^(listitem|row)$/.test(role)) {
      const loose = Q.getByRole(root, root, role, { name });
      add(`getByRole(${q1(role)}, { name: ${q1(name)} })`, loose);
      const exact = Q.getByRole(root, root, role, { name, exact: true });
      if (loose.length > 1 && exact.length < loose.length) add(`getByRole(${q1(role)}, { name: ${q1(name)}, exact: true })`, exact);
    }
    if (/^(listitem|row)$/.test(role)) {
      const key = norm(visText(el.querySelector('h1,h2,h3,h4,td,span') || el)).slice(0, 40);
      if (key) add(`getByRole(${q1(role)}).filter({ hasText: ${q1(key)} })`, Q.getByRole(root, root, role).filter(b => textMatch(visText(b), key)));
    }
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) {
      const lt = labelText(el) || el.getAttribute('aria-label');
      if (lt) add(`getByLabel(${q1(norm(lt))})`, Q.getByLabel(root, root, norm(lt)));
      const ph = el.getAttribute('placeholder');
      if (ph) add(`getByPlaceholder(${q1(ph)})`, Q.getByPlaceholder(root, root, ph));
    }
    if (el.dataset?.testid) add(`getByTestId(${q1(el.dataset.testid)})`, Q.getByTestId(root, root, el.dataset.testid));
    if (!role || !name) {
      const t = norm(visText(el));
      if (t && t.length <= 60 && !/^(listitem|row)$/.test(role)) {
        const loose = Q.getByText(root, root, t);
        add(`getByText(${q1(t)})`, loose);
        if (loose.length > 1) add(`getByText(${q1(t)}, { exact: true })`, Q.getByText(root, root, t, { exact: true }));
      }
    }
    // si nada es único, acotar dentro del listitem o fila que lo contiene
    if (!out.some(o => o.count === 1) && role && name) {
      const box = el.parentElement?.closest('li, tr');
      if (box && box !== el) {
        const bRole = roleOf(box);
        const key = norm(visText(box.querySelector('h1,h2,h3,h4,td,span') || box)).slice(0, 40);
        if (bRole && key) {
          const boxes = Q.getByRole(root, root, bRole).filter(b => textMatch(visText(b), key));
          if (boxes.length === 1 && boxes[0] === box) {
            const inner = Q.getByRole(box, root, role, { name });
            if (inner.length === 1 && inner[0] === el) out.unshift({ code: `page.getByRole(${q1(bRole)}).filter({ hasText: ${q1(key)} }).getByRole(${q1(role)}, { name: ${q1(name)} })`, count: 1 });
          }
        }
      }
    }
    out.sort((a, b) => (a.count === 1 ? 0 : 1) - (b.count === 1 ? 0 : 1));
    const ones = out.filter(o => o.count === 1);
    return (ones.length ? [...ones.slice(0, 2), ...out.filter(o => o.count !== 1).slice(0, 1)] : out.slice(0, 2));
  }
  function explore(appDef, root, onUrl, path) {
    // si mientras tanto empezó una ejecución, la acción pendiente de Explorar se descarta
    const run = { later: (ms, fn) => setTimeout(() => { if (duenos.get(root) === host) fn(); }, ms), ui: { url: onUrl } };
    const host = new AppHost(appDef, root, run);
    host.go(path && appDef.routes[path] ? path : Object.keys(appDef.routes)[0]);
    return host;
  }

  // después de ejecutar, la página que quedó en el navegador sigue viva: se puede usar como un usuario (con el reloj real)
  function adopt(host, onUrl) {
    if (!host?.root?.isConnected || duenos.get(host.root) !== host) return null;
    const root = host.root;
    host.run = { later: (ms, fn) => setTimeout(() => { if (duenos.get(root) === host) fn(); }, ms), ui: { url: onUrl } };
    onUrl(host.url);
    return host;
  }

  /* ---------- utilidades para revisar requisitos ---------- */
  const H = {
    entries: r => r.tests.flatMap(t => t.entries),
    allOk: r => !r.error && r.tests.length > 0 && r.tests.every(t => t.ok),
    kinds: r => uniq(H.entries(r).flatMap(e => e.loc ? e.loc.kinds : [])),
    noCss: r => !H.kinds(r).includes('locator') && !H.code(r, /page\.(click|fill|check|selectOption|press)\(\s*['"`]/),
    usedAny: (r, ks) => H.kinds(r).some(k => ks.includes(k)),
    find: (r, pred) => H.entries(r).filter(e => e.status === 'ok' && pred(e)),
    has: (r, pred) => H.find(r, pred).length > 0,
    // escribir vale con fill, pressSequentially o keyboard.type: cuenta lo que quedó en el campo
    act: (r, name, elPred, val) => H.has(r, e => {
      if (e.type !== 'action' || !(e.name === name || (name === 'fill' && /^(pressSequentially|type)$/.test(e.name)))) return false;
      const v = e.valor ?? e.args?.[0];
      return (!elPred || (e.el && elPred(e.el))) && (val === undefined || (val instanceof RegExp ? val.test(v) : v === val));
    }),
    assert: (r, matcher, pred) => H.has(r, e => e.type === 'assert' && !e.neg && (Array.isArray(matcher) ? matcher.includes(e.matcher) : e.matcher === matcher) && (!pred || pred(e))),
    // el código del alumno sin comentarios ni tipos de TypeScript: los requisitos se revisan sobre esto. archivo: uno solo, en los de Cucumber
    limpio: (r, archivo) => sinComentarios(archivo ? r.js?.[archivo] ?? r.files?.[archivo] : typeof r.js === 'string' ? r.js : r.js ? Object.values(r.js).join('\n\n') : r.code),
    code: (r, re) => re.test(H.limpio(r)),
    // el código de cada clase, desde «class» hasta la llave que la cierra
    clases: r => {
      const ks = piezas(H.limpio(r)), out = [];
      ks.forEach((k, i) => {
        if (k.t !== 'w' || k.v !== 'class' || k.prop) return;
        let z = i, prof = 0, txt = '';
        for (; z < ks.length; z++) { const x = ks[z]; txt += x.v; if (x.t === 'p' && x.v === '{') prof++; else if (x.t === 'p' && x.v === '}' && --prof === 0) break; }
        out.push(txt);
      });
      return out;
    },
    /* --- qué verificó de verdad el alumno: se repite su aserción sobre una copia de la página con un cambio.
           Si igual pasa, la aserción no estaba verificando eso. rt es el resultado completo o un solo test --- */
    verifs: (rt, tras) => (rt.tests || [rt]).flatMap(t => {
      const i = tras ? t.entries.findIndex(e => e.status === 'ok' && tras(e)) : -1;
      return tras && i < 0 ? [] : t.entries.slice(i + 1).filter(e => e.type === 'assert' && e.status === 'ok' && e.loc && e.foto);
    }),
    pasaCon(e, cambiar) {
      const copia = foto(e.foto), run = e.loc.run, root = run.root;
      if (cambiar && cambiar(copia) === false) return true; // no había nada que cambiar
      run.root = copia;
      try { return cumple(evalLoc(run, e.loc, e.matcher, e.args, false), e.neg); } catch { return false; } finally { run.root = root; }
    },
    depende: (e, cambiar) => H.pasaCon(e) && !H.pasaCon(e, cambiar),
    // verificó el texto completo dentro de sel: tiene que fallar si cambia cualquiera de sus palabras o si falta la primera o la última letra (con exacto, también si sobra algo)
    dice(rt, sel, texto, { exacto, tras, con, otros } = {}) {
      otros ||= [texto.slice(1), texto.slice(0, -1), ...[...texto.matchAll(/[\p{L}]+|\d+/gu)].map(m => texto.slice(0, m.index) + (/\d/.test(m[0]) ? m[0].replace(/\d/g, d => (+d + 1) % 10) : 'zqx') + texto.slice(m.index + m[0].length))];
      if (exacto) otros.push(texto + ' zqx');
      const cambio = nuevo => c => {
        let n = 0;
        for (const el of c.querySelectorAll(sel)) for (const x of [el, ...all(el)]) {
          for (const t of x.childNodes) if (t.nodeType === 3 && norm(t.data).includes(texto)) { t.data = norm(t.data).replace(texto, () => nuevo); n++; }
          const a = x.getAttribute('aria-label'); if (a?.includes(texto)) { x.setAttribute('aria-label', a.replace(texto, () => nuevo)); n++; }
        }
        return n > 0;
      };
      return H.verifs(rt, tras).some(e => (!con || con.includes(e.matcher)) && otros.every(o => H.depende(e, cambio(o))));
    },
    // verificó qué producto es: basta una parte del nombre que lo distinga de los demás («Mochila»), pero no una o dos letras
    producto: (rt, sel, nombre, todos) => H.dice(rt, sel, nombre, { otros: [...todos.filter(x => !x.includes(nombre)), nombre.replace(/(?<=\p{L}{2})\p{L}+/gu, '')] }),
    // verificó que hay n elementos en total: tiene que fallar si aparece uno más, igual a los reales pero de otro producto
    cuenta: (rt, caja, item, n, { con, extra = '<li><span>Producto zqx</span><span class="a-price">$5.990</span><button class="a-btn sm ghost" data-act="del" data-id="zqx">Eliminar</button></li>' } = {}) => H.verifs(rt).some(e => (!con || con.includes(e.matcher)) && e.foto.querySelector(caja)?.querySelectorAll(item).length === n &&
      H.depende(e, c => { c.querySelector(caja).insertAdjacentHTML('beforeend', extra); })),
    filas: (rt, n, o) => H.cuenta(rt, 'tbody', 'tr', n, { ...o, extra: '<tr><td>Producto zqx</td><td>$5.990</td><td>5</td></tr>' }),
    // verificó que un botón quedó deshabilitado
    apagado: (rt, sel) => H.verifs(rt).some(e => H.depende(e, c => { const b = c.querySelector(sel); if (!b) return false; b.disabled = false; })),
    // verificó la URL: lo esperado coincide con esa ruta y con ninguna otra de la app
    url: (rt, ruta, tras) => (rt.tests || [rt]).some(t => {
      const i = tras ? t.entries.findIndex(e => e.status === 'ok' && tras(e)) : -1;
      return (!tras || i >= 0) && t.entries.slice(i + 1).some(e => e.matcher === 'toHaveURL' && !e.neg && e.status === 'ok' && urlMatch(BASE + ruta, e.expected, e.args[1]?.ignoreCase) &&
        !Object.keys(t.run.app.def.routes).some(x => x !== ruta && urlMatch(BASE + x, e.expected, e.args[1]?.ignoreCase)));
    }),
    noWait: r => !H.code(r, /waitForTimeout/),
    text: el => norm(el?.textContent)
  };

  return { execute, executeBdd, parseGherkin, suggest, pickTarget, explore, adopt, H, BASE, norm, fmt };
})();
