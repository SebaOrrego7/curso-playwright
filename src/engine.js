/* ===== Simulador de Playwright =====
   Ejecuta el código del estudiante contra una mini-app real en el DOM,
   con localizadores, auto-espera, modo estricto y aserciones web-first. */
const Engine = (() => {
  const BASE = 'https://demo.qa-lab.cl';
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const norm = s => String(s ?? '').replace(/\s+/g, ' ').trim();
  const uniq = a => [...new Set(a)];
  class PWError extends Error { constructor(m, name = 'Error') { super(m); this.name = name; } }

  /* ---------- formato de argumentos tipo Playwright ---------- */
  function fmt(v) {
    if (v instanceof RegExp) return String(v);
    if (typeof v === 'string') return `'${v}'`;
    if (v && v.__loc) return v.desc;
    if (v && typeof v === 'object') return '{ ' + Object.entries(v).map(([k, x]) => `${k}: ${fmt(x)}`).join(', ') + ' }';
    return String(v);
  }
  const fmtArgs = a => a.filter(x => x !== undefined).map(fmt).join(', ');

  /* ---------- accesibilidad ---------- */
  const IMPLICIT = [
    ['button', 'button, input[type=submit], input[type=button], input[type=reset]'],
    ['link', 'a[href]'],
    ['searchbox', 'input[type=search]'],
    ['textbox', 'input:not([type]), input[type=text], input[type=email], input[type=tel], input[type=url], textarea'],
    ['spinbutton', 'input[type=number]'],
    ['checkbox', 'input[type=checkbox]'],
    ['radio', 'input[type=radio]'],
    ['combobox', 'select'],
    ['heading', 'h1,h2,h3,h4,h5,h6'],
    ['list', 'ul,ol'], ['listitem', 'li'], ['table', 'table'], ['rowgroup', 'thead,tbody,tfoot'],
    ['row', 'tr'], ['cell', 'td'], ['columnheader', 'th'], ['img', 'img[alt]:not([alt=""])'],
    ['navigation', 'nav'], ['main', 'main'], ['banner', 'header'], ['option', 'option'], ['status', 'output'],
    ['form', 'form[aria-label]']
  ];
  function roleOf(el) {
    const r = el.getAttribute('role');
    if (r) return r;
    for (const [role, sel] of IMPLICIT) if (el.matches(sel)) return role;
    return null;
  }
  const NAME_FROM_CONTENT = new Set(['button', 'link', 'heading', 'cell', 'columnheader', 'row', 'option', 'tab', 'menuitem', 'listitem']);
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
    if (NAME_FROM_CONTENT.has(role)) return norm(visText(el));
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
  function visText(el) {
    let t = '';
    for (const n of el.childNodes) {
      if (n.nodeType === 3) t += n.data;
      else if (n.nodeType === 1 && !n.hidden && n.style?.display !== 'none') t += visText(n);
    }
    return t;
  }

  /* ---------- motores de búsqueda: cada uno recibe un elemento contenedor ---------- */
  const Q = {
    getByRole(scope, root, role, o = {}) {
      return all(scope).filter(el => roleOf(el) === role && !hidden(el, root) &&
        (o.name === undefined || textMatch(accName(el), o.name, o.exact)) &&
        (o.level === undefined || el.tagName === 'H' + o.level) &&
        (o.checked === undefined || el.checked === o.checked) &&
        (o.disabled === undefined || !!el.disabled === o.disabled));
    },
    getByText(scope, root, text, o = {}) {
      const els = all(scope).filter(el => !hidden(el, root) && !/^(SCRIPT|STYLE|SELECT|OPTION)$/.test(el.tagName));
      const hit = el => (/^INPUT$/.test(el.tagName) && /^(submit|button)$/.test(el.type)) ? textMatch(el.value, text, o.exact) : textMatch(visText(el), text, o.exact);
      return els.filter(el => hit(el) && ![...el.children].some(c => !hidden(c, root) && hit(c)));
    },
    getByLabel(scope, root, text, o = {}) {
      return all(scope).filter(el => /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && !hidden(el, root) &&
        ((el.labels && [...el.labels].some(l => textMatch(l.textContent, text, o.exact))) ||
         (el.hasAttribute('aria-label') && textMatch(el.getAttribute('aria-label'), text, o.exact))));
    },
    getByPlaceholder(scope, root, text, o = {}) {
      return all(scope).filter(el => el.hasAttribute('placeholder') && !hidden(el, root) && textMatch(el.getAttribute('placeholder'), text, o.exact));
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
    locator(scope, root, sel) {
      if (sel.__loc) return sel._resolve([scope]);
      let s = String(sel);
      if (s.startsWith('xpath=') || s.startsWith('//') || s.startsWith('..')) {
        s = s.replace(/^xpath=/, '');
        if (s.startsWith('/') && !s.startsWith('//')) s = '.' + s;
        if (s.startsWith('//')) s = '.' + s;
        const out = [], r = scope.ownerDocument.evaluate(s, scope, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
        for (let i = 0; i < r.snapshotLength; i++) out.push(r.snapshotItem(i));
        return out;
      }
      if (s.startsWith('text=')) return Q.getByText(scope, root, s.slice(5).replace(/^["']|["']$/g, ''));
      s = s.replace(/^css=/, '');
      try { return [...scope.querySelectorAll(s)]; }
      catch { throw new PWError(`Selector CSS inválido: ${s}`); }
    }
  };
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
        if (want === 'attached') return { ok: true, v: el };
        if (hidden(el, r.root)) return { ok: false, why: `el elemento no es visible` };
        if (want === 'enabled' && el.disabled) return { ok: false, why: `el elemento está deshabilitado` };
        return { ok: true, v: el };
      }, entry);
    }
    click(o) { return this._act('click', [o], async e => { const el = await this._one(e, 'enabled'); e.el = el; await this.run.flash(el); this.run.app.click(el); }); }
    dblclick(o) { return this.click(o); }
    hover() { return this._act('hover', [], async e => { e.el = await this._one(e); await this.run.flash(e.el); }); }
    focus() { return this._act('focus', [], async e => { e.el = await this._one(e); e.el.focus?.(); }); }
    fill(v) {
      return this._act('fill', [v], async e => {
        if (typeof v !== 'string') throw new PWError(`fill() espera un texto (string), recibió ${typeof v}`);
        const el = await this._one(e, 'enabled'); e.el = el;
        if (el.tagName === 'SELECT') throw new PWError(`Error: el elemento es un <select>. fill() solo sirve para <input>, <textarea> o [contenteditable]. Para listas desplegables usa selectOption().`);
        if (!/^(INPUT|TEXTAREA)$/.test(el.tagName) || /^(checkbox|radio|submit|button)$/.test(el.type)) throw new PWError(`Error: el elemento no es un <input>, <textarea> ni [contenteditable]; no se puede usar fill().`);
        if (el.readOnly) throw new PWError('Error: el campo es de solo lectura.');
        await this.run.flash(el); el.value = v; this.run.app.input(el);
      });
    }
    clear() { return this.fill(''); }
    pressSequentially(t) { return this._act('pressSequentially', [t], async e => { const el = await this._one(e, 'enabled'); e.el = el; await this.run.flash(el); el.value += t; this.run.app.input(el); }); }
    type(t) { return this.pressSequentially(t); }
    press(key) {
      return this._act('press', [key], async e => {
        const el = await this._one(e, 'enabled'); e.el = el; e.key = key; await this.run.flash(el);
        this.run.app.press(el, key);
      });
    }
    _setChecked(on, name) {
      return this._act(name, [], async e => {
        const el = await this._one(e, 'enabled'); e.el = el;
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
  for (const g of GETTERS) {
    Locator.prototype[g] = function (...a) { return this._add({ k: g, a }, `${g}(${fmtArgs(a)})`); };
  }
  function filterOk(el, o, root) {
    if (o.hasText !== undefined && !textMatch(visText(el), o.hasText, false)) return false;
    if (o.hasNotText !== undefined && textMatch(el.textContent, o.hasNotText, false)) return false;
    if (o.has && !o.has._resolve([el]).length) return false;
    if (o.hasNot && o.hasNot._resolve([el]).length) return false;
    if (o.visible !== undefined && hidden(el, root) === o.visible) return false;
    return true;
  }

  /* ---------- Page ---------- */
  function makePage(run) {
    const page = { __page: true };
    for (const g of GETTERS) page[g] = (...a) => new Locator(run, [{ k: g, a }], `${g === 'locator' ? 'page.locator' : 'page.' + g}(${fmtArgs(a)})`);
    // primer paso sin prefijo "page." en la descripción del Locator para que se vea como Playwright
    page.goto = (url, o) => run.action(`page.goto(${fmt(url)})`, { type: 'goto', url }, async e => {
      if (typeof url !== 'string') throw new PWError('page.goto() necesita una URL de texto');
      let path = url;
      if (url.startsWith(BASE)) path = url.slice(BASE.length) || '/';
      else if (/^https?:\/\//.test(url)) throw new PWError(`net::ERR_NAME_NOT_RESOLVED en ${url}. En este laboratorio la app vive en ${BASE} (o usa una ruta relativa como '/login').`);
      if (!path.startsWith('/')) path = '/' + path;
      run.tick(0); run.app.go(path); await sleep(run.delay);
    });
    page.url = () => run.app.url;
    page.title = () => run.action('page.title()', { type: 'read', name: 'title' }, async () => run.app.title());
    page.waitForTimeout = ms => run.action(`page.waitForTimeout(${ms})`, { type: 'wait', ms }, async () => { run.tick(ms); });
    page.waitForURL = (u, o = {}) => run.action(`page.waitForURL(${fmt(u)})`, { type: 'waitURL' }, async e => {
      await run.waitUntil(() => urlMatch(run.app.url, u) ? { ok: true } : { ok: false, why: `URL actual: ${run.app.url}` }, e, o.timeout);
    });
    page.waitForLoadState = () => run.action('page.waitForLoadState()', { type: 'read' }, async () => {});
    page.reload = () => run.action('page.reload()', { type: 'goto' }, async () => run.app.go(run.app.path));
    page.pause = () => run.action('page.pause()', { type: 'read' }, async () => {});
    page.screenshot = () => run.action('page.screenshot()', { type: 'read' }, async () => {});
    page.click = (s, o) => page.locator(s).click(o);
    page.fill = (s, v) => page.locator(s).fill(v);
    page.check = s => page.locator(s).check();
    page.selectOption = (s, v) => page.locator(s).selectOption(v);
    page.press = (s, k) => page.locator(s).press(k);
    page.keyboard = { press: k => run.action(`page.keyboard.press(${fmt(k)})`, { type: 'action', name: 'press', key: k }, async e => { e.key = k; const el = run.root.ownerDocument.activeElement; if (el && run.root.contains(el)) run.app.press(el, k); }) };
    return page;
  }
  const urlMatch = (url, u) => u instanceof RegExp ? u.test(url) : (u.startsWith('/') ? url === BASE + u : url === u);

  /* ---------- expect ---------- */
  function makeExpect(getRun) {
    const expect = (subject, msg) => buildMatchers(getRun(), subject, false, msg);
    expect.soft = (subject) => buildMatchers(getRun(), subject, false, undefined, true);
    expect.configure = () => expect;
    return expect;
  }
  function buildMatchers(run, subject, neg, msg, soft) {
    const m = {};
    const isLoc = subject && subject.__loc, isPage = subject && subject.__page;
    const locMatchers = ['toBeVisible', 'toBeHidden', 'toHaveText', 'toContainText', 'toHaveValue', 'toBeChecked', 'toBeEnabled', 'toBeDisabled', 'toHaveCount', 'toHaveAttribute', 'toBeEditable', 'toBeFocused', 'toBeAttached', 'toBeEmpty'];
    const pageMatchers = ['toHaveURL', 'toHaveTitle'];
    const valueMatchers = ['toBe', 'toEqual', 'toStrictEqual', 'toBeTruthy', 'toBeFalsy', 'toContain', 'toHaveLength', 'toBeGreaterThan', 'toBeLessThan', 'toBeGreaterThanOrEqual', 'toMatch', 'toBeDefined', 'toBeUndefined', 'toBeNull'];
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
        return run.action(desc, { type: 'assert', matcher: name, neg, loc: isLoc ? subject : null, expected: args[0], soft }, async e => {
          await run.waitUntil(() => {
            const r = evalLoc(run, subject, name, args, isPage);
            e.received = r.received; e.el = r.el; e.list = r.list;
            return (r.pass !== neg) ? { ok: true } : { ok: false, why: r.why };
          }, e, opts.timeout, true);
        });
      };
    }
    for (const name of valueMatchers) {
      m[name] = (exp) => {
        const desc = `expect(${typeof subject === 'string' ? `'${subject}'` : fmt(subject)})${neg ? '.not' : ''}.${name}(${exp === undefined ? '' : fmt(exp)})`;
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
          toMatch: () => (exp instanceof RegExp ? exp : new RegExp(exp)).test(s), toBeDefined: () => s !== undefined, toBeUndefined: () => s === undefined, toBeNull: () => s === null
        };
        const pass = P[name]() !== neg;
        const entry = { desc, type: 'assert', matcher: name, neg, status: pass ? 'ok' : 'fail', awaited: true, expected: exp, received: s, valueAssert: true };
        if (!pass) entry.error = `Esperado: ${neg ? 'no ' : ''}${fmt(exp)}\nRecibido: ${fmt(s)}`;
        run.log(entry);
        if (!pass && !soft) throw new PWError(`${desc}\n${entry.error}`);
      };
    }
    return m;
  }
  function evalLoc(run, subject, name, args, isPage) {
    const exp = args[0];
    if (isPage) {
      if (name === 'toHaveURL') return { pass: urlMatch(run.app.url, exp), received: run.app.url, why: `URL esperada: ${fmt(exp)}\nURL recibida: ${run.app.url}` };
      const t = run.app.title(); return { pass: exp instanceof RegExp ? exp.test(t) : t === exp, received: t, why: `Título recibido: '${t}'` };
    }
    const list = subject._resolve();
    if (name === 'toHaveCount') return { pass: list.length === exp, received: list.length, list, why: `Cantidad esperada: ${exp}\nCantidad recibida: ${list.length}` };
    const multiOk = Array.isArray(exp) && (name === 'toHaveText' || name === 'toContainText');
    if (list.length > 1 && !multiOk) throw new PWError(`strict mode violation: ${subject.desc} encontró ${list.length} elementos.\n  Una aserción necesita un único elemento: usa filter(), first() o un nombre más específico.`);
    const el = list[0];
    const vis = el && !hidden(el, run.root);
    const txt = el ? norm(el.tagName === 'INPUT' ? el.value : el.textContent) : null;
    switch (name) {
      case 'toBeVisible': return { pass: !!vis, el, why: el ? 'el elemento existe pero no es visible' : `no se encontró ${subject.desc}` };
      case 'toBeHidden': return { pass: !vis, el, why: 'el elemento sigue visible' };
      case 'toBeAttached': return { pass: !!el, el, why: 'el elemento no existe' };
      case 'toHaveText': case 'toContainText': {
        if (multiOk) { const ts = list.map(e => norm(e.textContent)); const pass = ts.length === exp.length && exp.every((x, i) => name === 'toHaveText' ? (x instanceof RegExp ? x.test(ts[i]) : ts[i] === norm(x)) : ts[i].includes(x)); return { pass, received: ts, why: `Recibido: ${JSON.stringify(ts)}` }; }
        if (!el) return { pass: false, why: `no se encontró ${subject.desc}` };
        const pass = exp instanceof RegExp ? exp.test(txt) : name === 'toHaveText' ? txt === norm(exp) : txt.includes(norm(exp));
        return { pass, el, received: txt, why: `Texto esperado: ${fmt(exp)}\nTexto recibido: '${txt}'` };
      }
      case 'toHaveValue': return { pass: !!el && (exp instanceof RegExp ? exp.test(el.value) : el.value === exp), el, received: el?.value, why: `Valor recibido: '${el?.value ?? ''}'` };
      case 'toBeChecked': { const want = args[0]?.checked ?? true; return { pass: !!el && el.checked === want, el, why: `checked = ${el?.checked}` }; }
      case 'toBeEnabled': return { pass: !!el && !el.disabled, el, why: 'el elemento está deshabilitado' };
      case 'toBeDisabled': return { pass: !!el && !!el.disabled, el, why: 'el elemento está habilitado' };
      case 'toBeEditable': return { pass: !!el && !el.disabled && !el.readOnly, el, why: 'no es editable' };
      case 'toBeFocused': return { pass: !!el && el === el.ownerDocument.activeElement, el, why: 'no tiene el foco' };
      case 'toBeEmpty': return { pass: !!el && !(el.value ?? el.textContent).trim(), el, why: 'no está vacío' };
      case 'toHaveAttribute': { const v = el?.getAttribute(exp); const want = args[1]; return { pass: !!el && v !== null && (want === undefined || (want instanceof RegExp ? want.test(v) : v === want)), el, why: `atributo ${exp} = ${v}` }; }
    }
    return { pass: false, why: 'aserción no soportada en el laboratorio' };
  }

  /* ---------- una ejecución (un test) ---------- */
  class Run {
    constructor(appDef, root, ui, delay) {
      this.root = root; this.ui = ui; this.delay = delay; this.entries = [];
      this.clock = 0; this.timers = [];
      this.app = new AppHost(appDef, root, this);
    }
    log(e) { this.entries.push(e); this.ui?.step(e); return e; }
    tick(ms) {
      const end = this.clock + ms;
      for (;;) {
        this.timers.sort((a, b) => a.at - b.at);
        const t = this.timers[0];
        if (!t || t.at > end) break;
        this.timers.shift(); this.clock = Math.max(this.clock, t.at); t.fn();
      }
      this.clock = end;
    }
    later(ms, fn) { this.timers.push({ at: this.clock + ms, fn }); }
    async waitUntil(check, entry, timeout = 5000, isAssert) {
      const start = this.clock; let last = '';
      for (;;) {
        const r = check();
        if (r.ok) { if (entry) entry.waited = this.clock - start; return r.v; }
        last = r.why || last;
        if (this.clock - start >= timeout) {
          const kind = isAssert ? 'Error: Timed out' : 'TimeoutError: Timeout';
          throw new PWError(`${kind} ${timeout}ms esperando.\n  ${last}`);
        }
        this.tick(100);
      }
    }
    action(desc, meta, fn) {
      const entry = this.log({ desc, ...meta, status: 'pending', awaited: false, t: this.clock });
      let p = null;
      const go = () => p || (p = (async () => {
        entry.status = 'running'; this.ui?.update(entry);
        await sleep(this.delay);
        try { const v = await fn(entry); entry.status = 'ok'; return v; }
        catch (err) {
          entry.status = 'fail'; entry.error = err.message;
          if (meta.soft) { return; }
          throw err;
        }
        finally { this.ui?.update(entry); }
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
    }
  }

  /* ---------- host de la mini-app ---------- */
  class AppHost {
    constructor(def, root, run) {
      this.def = def; this.root = root; this.run = run; this.state = def.state ? def.state() : {};
      this.path = null; this.url = 'about:blank';
      root.innerHTML = '<div class="app-blank">about:blank</div>';
      run.ui?.url(this.url);
    }
    ctx() { const self = this; return { state: this.state, root: this.root, go: p => this.go(p), later: (ms, fn) => this.run.later(ms, fn), $: s => this.root.querySelector(s), $$: s => [...this.root.querySelectorAll(s)], get path() { return self.path; } }; }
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
      if (key === 'Enter') {
        if (el.dataset.enter && this.def.acts[el.dataset.enter]) return this.def.acts[el.dataset.enter](el, c);
        if (el.form?.dataset.submit && el.tagName === 'INPUT') return this.def.acts[el.form.dataset.submit](el.form, c);
      }
    }
  }

  /* ---------- ejecutar el código del estudiante ---------- */
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  function prepare(code) {
    return code
      .replace(/^\s*import\s[^;\n]*;?\s*$/mg, '')
      .replace(/^\s*(const|let|var)\s*\{[^}]*\}\s*=\s*require\([^)]*\);?\s*$/mg, '')
      .replace(/^\s*export\s+(default\s+)?/mg, '');
  }
  async function execute(code, appDef, root, ui, { delay = 160 } = {}) {
    const result = { code, tests: [], error: null };
    const top = { hooks: { before: [], after: [] }, parent: null, title: '' };
    let scope = top; const tests = [];
    const test = (title, a, b) => { const fn = typeof a === 'function' ? a : b; if (typeof fn !== 'function') throw new PWError(`test('${title}') necesita una función async como segundo argumento`); tests.push({ title: (scope.title ? scope.title + ' › ' : '') + title, fn, scope }); };
    test.only = test; test.skip = () => {}; test.fixme = () => {};
    test.describe = (title, a, b) => { const fn = typeof a === 'function' ? a : b; const s = { hooks: { before: [], after: [] }, parent: scope, title: (scope.title ? scope.title + ' › ' : '') + title }; const prev = scope; scope = s; try { fn(); } finally { scope = prev; } };
    test.describe.serial = test.describe; test.describe.parallel = test.describe; test.describe.configure = () => {}; test.describe.only = test.describe; test.describe.skip = () => {};
    test.beforeEach = fn => scope.hooks.before.push(fn);
    test.afterEach = fn => scope.hooks.after.push(fn);
    test.beforeAll = fn => scope.hooks.before.push(fn);
    test.afterAll = () => {};
    test.use = () => {}; test.setTimeout = () => {}; test.slow = () => {};
    test.step = async (t, fn) => { cur?.log({ desc: `test.step('${t}')`, type: 'step', status: 'ok', awaited: true }); return fn(); };
    let cur = null;
    const expect = makeExpect(() => cur);
    let fn;
    try { fn = new AsyncFunction('test', 'expect', prepare(code)); }
    catch (e) { result.error = 'Error de sintaxis: ' + e.message + '\nRevisa paréntesis, llaves y comillas.'; return result; }
    try { await fn(test, expect); }
    catch (e) { result.error = (e.name === 'ReferenceError' ? 'ReferenceError: ' : '') + e.message; return result; }
    if (!tests.length) { result.error = 'No se encontró ningún test. Escribe tu código dentro de test(\'nombre\', async ({ page }) => { ... });'; return result; }
    for (const t of tests) {
      cur = new Run(appDef, root, ui, delay);
      ui?.testStart(t.title);
      const page = makePage(cur);
      const chain = []; for (let s = t.scope; s; s = s.parent) chain.unshift(s);
      const tr = { title: t.title, ok: true, error: null, entries: cur.entries, run: cur };
      try {
        for (const s of chain) for (const h of s.hooks.before) await h({ page, baseURL: BASE });
        await t.fn({ page, baseURL: BASE, request: null });
        for (const s of chain.slice().reverse()) for (const h of s.hooks.after) await h({ page });
        await sleep(30);
        const lost = cur.entries.filter(e => !e.awaited);
        if (lost.length) { tr.ok = false; tr.error = `Falta await en ${lost.length === 1 ? 'esta línea' : 'estas líneas'}:\n` + lost.map(e => '  • ' + e.desc).join('\n') + '\nSin await, el test no espera a que termine la acción y termina antes de tiempo.'; lost.forEach(e => { e.status = 'lost'; ui?.update(e); }); }
        const softFail = cur.entries.find(e => e.soft && e.status === 'fail');
        if (tr.ok && softFail) { tr.ok = false; tr.error = 'Falló una aserción soft:\n' + softFail.error; }
      } catch (e) {
        tr.ok = false; tr.error = e.message;
        const lost = cur.entries.filter(x => !x.awaited);
        lost.forEach(x => { x.status = 'lost'; ui?.update(x); });
        if (lost.length) tr.error = `Falta await en:\n` + lost.map(x => '  • ' + x.desc).join('\n') + '\nEsa acción nunca se esperó, por eso falló lo que venía después:\n' + e.message;
      }
      tr.url = cur.app.url; tr.state = cur.app.state; tr.html = root.innerHTML;
      result.tests.push(tr);
      ui?.testEnd(tr);
    }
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
      if (mode === 'feat') return; // descripción libre de la característica
      f.errors.push(`Línea ${ln}: no entiendo «${line}». ` + (es ? 'Los pasos empiezan con Dado, Cuando, Entonces, Y o Pero.' : 'Los pasos empiezan con Given, When, Then, And o But.'));
    });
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
      if (c === '(') { const j = src.indexOf(')', i); out += '(?:' + reEsc(src.slice(i + 1, j)) + ')?'; i = j + 1; continue; }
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
  function snippet(kw, text) {
    const map = { Dado: 'Given', Dada: 'Given', Dados: 'Given', Dadas: 'Given', Cuando: 'When', Entonces: 'Then', Y: 'Given', E: 'Given', Pero: 'Given', And: 'Given', But: 'Given', '*': 'Given' };
    let n = 0; const params = [];
    const expr = text.replace(/"[^"]*"/g, () => { params.push('texto' + (++n > 1 ? n : '')); return '{string}'; }).replace(/\b\d+\b/g, () => { params.push('numero' + (params.length + 1)); return '{int}'; });
    return `${map[kw] || kw}('${expr.replace(/'/g, "\\'")}', async function (${params.join(', ')}) {\n  // escribe aquí el paso\n});`;
  }
  function prepareMulti(code) {
    return prepare(code)
      .replace(/^\s*(const|let|var)\s+\w+\s*=\s*require\([^)]*\)(\.\w+)?;?\s*$/mg, '')
      .replace(/^\s*module\.exports\s*=.*$/mg, '')
      .replace(/^\s*exports\.\w+\s*=.*$/mg, '');
  }
  async function executeBdd(files, appDef, root, ui, { delay = 160 } = {}) {
    const featureFiles = files.filter(f => f.name.endsWith('.feature'));
    const jsFiles = files.filter(f => f.name.endsWith('.js'));
    const code = jsFiles.map(f => `// ${f.name}\n${f.code}`).join('\n\n');
    const result = { code, files: Object.fromEntries(files.map(f => [f.name, f.code])), tests: [], error: null, feature: null };
    const defs = [], before = [], after = [], beforeAll = [], afterAll = [];
    let World = function () {}; let cur = null;
    const reg = kind => (pattern, a, b) => {
      const fn = typeof a === 'function' ? a : b;
      if (typeof fn !== 'function') throw new PWError(`${kind}('${pattern}') necesita una función como segundo argumento`);
      let c; try { c = compileExpr(pattern); } catch (e) { throw new PWError(`En el step «${pattern}»: ${e.message}`); }
      defs.push({ kind, pattern: String(pattern), fn, ...c });
    };
    const hook = list => (a, b) => list.push(typeof a === 'function' ? a : b);
    const browser = { newContext: async () => ({ newPage: async () => makePage(cur), close: async () => {} }), newPage: async () => makePage(cur), close: async () => {} };
    const chromium = { launch: async () => browser };
    const api = {
      Given: reg('Given'), When: reg('When'), Then: reg('Then'), defineStep: reg('Given'),
      Before: hook(before), After: hook(after), BeforeAll: hook(beforeAll), AfterAll: hook(afterAll),
      setWorldConstructor: W => { World = W; }, setDefaultTimeout: () => {},
      World: function (opts) { this.attach = () => {}; this.parameters = opts?.parameters || {}; },
      chromium, firefox: chromium, webkit: chromium, expect: makeExpect(() => cur)
    };
    const names = Object.keys(api);
    let fn;
    try { fn = new AsyncFunction(...names, prepareMulti(code)); }
    catch (e) { result.error = 'Error de sintaxis en los archivos .js: ' + e.message + '\nRevisa paréntesis, llaves y comillas.'; return result; }
    try { await fn(...names.map(n => api[n])); }
    catch (e) { result.error = e.message; return result; }
    if (!featureFiles.length) { result.error = 'No hay ningún archivo .feature.'; return result; }
    const feat = parseGherkin(featureFiles.map(f => f.code).join('\n'));
    result.feature = feat;
    if (feat.errors.length) { result.error = 'Error en el .feature:\n' + feat.errors.join('\n'); return result; }
    if (!feat.runs.length) { result.error = 'El .feature no tiene ningún Escenario.'; return result; }
    try { for (const h of beforeAll) await h.call({}); } catch (e) { result.error = 'Falló BeforeAll: ' + e.message; return result; }
    for (const sc of feat.runs) {
      cur = new Run(appDef, root, ui, delay);
      ui?.testStart('Escenario: ' + sc.title);
      const tr = { title: sc.title, ok: true, error: null, entries: cur.entries, run: cur, steps: [] };
      let world;
      try { world = new World({ parameters: {} }); } catch (e) { world = {}; tr.ok = false; tr.error = 'Error al crear el World: ' + e.message; }
      const steps = [...feat.background, ...sc.steps];
      try {
        if (tr.ok) for (const h of before) await h.call(world, { pickle: { name: sc.title } });
        if (tr.ok && !world.page) throw new PWError('El World no tiene this.page. En un hook Before crea el navegador y la página, por ejemplo:\n  this.browser = await chromium.launch();\n  this.page = await this.browser.newPage();');
        for (const st of tr.ok ? steps : []) {
          const ge = cur.log({ desc: `${st.kw} ${st.text}`, type: 'gstep', status: 'running', awaited: true, ln: st.ln });
          tr.steps.push(ge);
          const hits = defs.map(d => ({ d, args: matchStep(d, st.text) })).filter(x => x.args);
          if (!hits.length) { ge.status = 'fail'; ge.error = 'Paso sin definir. Puedes definirlo así:\n' + snippet(st.kw, st.text); ui?.update(ge); throw new PWError(`Paso sin definir: «${st.text}»`); }
          if (hits.length > 1) { ge.status = 'fail'; ge.error = 'Paso ambiguo: coincide con\n' + hits.map(h => '  • ' + h.d.pattern).join('\n'); ui?.update(ge); throw new PWError(`Paso ambiguo: «${st.text}»`); }
          const { d, args } = hits[0];
          const extra = st.table ? [{ raw: () => st.table, rows: () => st.table.slice(1), hashes: () => st.table.slice(1).map(r => Object.fromEntries(st.table[0].map((h, i) => [h, r[i]]))) }] : [];
          const n0 = cur.entries.length;
          try {
            await d.fn.apply(world, [...args, ...extra]);
            await sleep(0);
            const lost = cur.entries.slice(n0).filter(e => !e.awaited);
            if (lost.length) { lost.forEach(e => { e.status = 'lost'; ui?.update(e); }); throw new PWError('Falta await dentro del step en:\n' + lost.map(e => '  • ' + e.desc).join('\n') + '\nSin await, el step termina antes de que la acción ocurra.'); }
            ge.status = 'ok'; ui?.update(ge);
          }
          catch (e) {
            ge.status = 'fail';
            let msg = e.message;
            if (e instanceof TypeError && !d.fn.prototype && /undefined/.test(msg)) msg = '¿Usaste una función flecha (=>)? En Cucumber los steps se escriben con async function () { ... } para poder usar this.\n' + e.message;
            ge.error = msg; ui?.update(ge); throw new PWError(msg);
          }
        }
      } catch (e) { tr.ok = false; tr.error = tr.error || e.message; }
      try { for (const h of after) await h.call(world, { result: { status: tr.ok ? 'PASSED' : 'FAILED' } }); } catch (e) { if (tr.ok) { tr.ok = false; tr.error = 'Falló el hook After: ' + e.message; } }
      await sleep(30);
      const lost = cur.entries.filter(e => !e.awaited);
      if (lost.length) { lost.forEach(e => { e.status = 'lost'; ui?.update(e); }); if (tr.ok) { tr.ok = false; tr.error = 'Falta await en:\n' + lost.map(e => '  • ' + e.desc).join('\n'); } }
      tr.url = cur.app.url; tr.state = cur.app.state; tr.html = root.innerHTML;
      result.tests.push(tr); ui?.testEnd(tr);
    }
    try { for (const h of afterAll) await h.call({}); } catch {}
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
    const run = { later: (ms, fn) => setTimeout(fn, ms), ui: { url: onUrl } };
    const host = new AppHost(appDef, root, run);
    host.go(path && appDef.routes[path] ? path : Object.keys(appDef.routes)[0]);
    return host;
  }

  /* ---------- utilidades para revisar requisitos ---------- */
  const H = {
    entries: r => r.tests.flatMap(t => t.entries),
    allOk: r => !r.error && r.tests.length > 0 && r.tests.every(t => t.ok),
    kinds: r => uniq(H.entries(r).flatMap(e => e.loc ? e.loc.kinds : [])),
    noCss: r => !H.kinds(r).includes('locator') && !/page\.(click|fill|check|selectOption|press)\(\s*['"`]/.test(r.code),
    usedAny: (r, ks) => H.kinds(r).some(k => ks.includes(k)),
    find: (r, pred) => H.entries(r).filter(e => e.status === 'ok' && pred(e)),
    has: (r, pred) => H.find(r, pred).length > 0,
    act: (r, name, elPred, val) => H.has(r, e => e.type === 'action' && e.name === name && (!elPred || (e.el && elPred(e.el))) && (val === undefined || (e.args && (val instanceof RegExp ? val.test(e.args[0]) : e.args[0] === val)))),
    assert: (r, matcher, pred) => H.has(r, e => e.type === 'assert' && !e.neg && (Array.isArray(matcher) ? matcher.includes(e.matcher) : e.matcher === matcher) && (!pred || pred(e))),
    code: (r, re) => re.test(r.code.replace(/\/\/.*$/mg, '').replace(/\/\*[\s\S]*?\*\//g, '')),
    noWait: r => !H.code(r, /waitForTimeout/),
    text: el => norm(el?.textContent)
  };

  return { execute, executeBdd, parseGherkin, suggest, pickTarget, explore, H, BASE, norm, fmt };
})();
