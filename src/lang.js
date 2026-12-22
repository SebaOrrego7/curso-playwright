/* ===== Lenguaje del código: TypeScript (por defecto) o JavaScript =====
   El contenido se escribe una sola vez en JavaScript y aquí se muestra en TypeScript:
   imports en vez de require, tipos en las pages, el World y los steps, y archivos .ts.
   El simulador quita los tipos antes de ejecutar (tsstrip.js), así que acepta los dos. */
const Lang = (() => {
  let cur = 'ts';
  const isTS = () => cur === 'ts';

  /* ---------- código ---------- */
  const NUM_PARAM = /^(n|num|numero|cantidad|cant|indice|index|i|precio|monto|total|edad|veces|segundos|ms)$/i;
  const fileRename = t => t
    .replace(/\b([\w./-]*?[\w-]+)\.js\b/g, (m, base) => /(^|\/)(cucumber|node)$/i.test(base) ? m : base + '.ts')
    .replace(/\*\.js\b/g, '*.ts');
  const addNames = (line, names) => {
    const m = line.match(/^(\s*import\s*\{)([^}]*)(\}.*)$/); if (!m) return line;
    const have = m[2].split(',').map(x => x.trim()).filter(Boolean);
    const plain = have.map(x => x.replace(/^type\s+/, ''));
    names.forEach(n => { const p = n.replace(/^type\s+/, ''); if (!plain.includes(p)) { have.push(n); plain.push(p); } });
    return `${m[1]} ${have.join(', ')} ${m[3]}`;
  };
  // Convierte líneas [{t, o}] (o = índice original, -1 = línea agregada). safe: no agrega ni quita líneas.
  function convert(L, safe, bare) {
    const T = () => L.map(x => x.t).join('\n');
    // require → import
    L.forEach(x => {
      x.t = x.t
        .replace(/^(\s*)const \{\s*([^}]*?)\s*\} = require\((['"])([^'"]+)\3\);?\s*$/, '$1import { $2 } from $3$4$3;')
        .replace(/^(\s*)const (\w+) = require\((['"])([^'"]+)\3\);?\s*$/, '$1import $2 from $3$4$3;');
    });
    // module.exports = { A, B }; → export class A
    const exported = new Set();
    if (!safe) for (let i = L.length - 1; i >= 0; i--) {
      const m = L[i].t.match(/^\s*module\.exports\s*=\s*\{\s*([\w\s,]+?)\s*\};?\s*$/);
      if (m) { m[1].split(',').forEach(n => exported.add(n.trim())); L.splice(i, 1); }
    }
    while (!safe && L.length && !L[L.length - 1].t.trim()) L.pop();
    if (exported.size) L.forEach(x => { x.t = x.t.replace(/^(\s*)(class|const|function|async function) (\w+)\b/, (m, i, k, n) => exported.has(n) ? `${i}export ${k} ${n}` : m); });
    // cucumber.js con TypeScript: los steps son .ts y se cargan con tsx, que no necesita tsconfig
    const req = L.findIndex(x => /^\s*require:\s*\[.*\*\*\/\*\.js/.test(x.t));
    if (req >= 0 && !safe) L.splice(req, 0, { t: L[req].t.match(/^\s*/)[0] + "requireModule: ['tsx/cjs'],", o: -1 });
    // World
    const wi = L.findIndex(x => /^\s*(export\s+)?class \w+ extends World\s*\{/.test(x.t));
    const W = wi >= 0 ? L[wi].t.match(/class (\w+)/)[1] : 'CustomWorld';
    const hasCuke = L.some(x => /from ['"]@cucumber\/cucumber['"]/.test(x.t));
    if (wi >= 0) {
      L[wi].t = L[wi].t.replace(/^(\s*)(?!export)class /, '$1export class ');
      const types = {}, imp = new Set();
      L.forEach(x => {
        const m = x.t.match(/^\s*this\.(\w+)\s*=\s*(.+?);?\s*$/); if (!m || types[m[1]]) return;
        const r = m[2];
        const ty = /chromium\.launch|\.launch\(/.test(r) ? 'Browser' : /\.newContext\(/.test(r) ? 'BrowserContext' : /\.newPage\(/.test(r) ? 'Page' : (r.match(/^new (\w+)\(/) || [])[1];
        if (!ty) return;
        types[m[1]] = ty; if (/^(Browser|BrowserContext|Page)$/.test(ty)) imp.add(ty);
      });
      L.forEach(x => { x.t = x.t.replace(/constructor\((\w+)\)/, 'constructor($1: IWorldOptions)'); });
      L.forEach(x => {
        if (/from ['"]@cucumber\/cucumber['"]/.test(x.t)) x.t = addNames(x.t, ['type IWorldOptions']);
        if (/from ['"]playwright['"]/.test(x.t)) x.t = addNames(x.t, [...imp].map(n => 'type ' + n));
      });
      const decl = Object.entries(types).map(([k, v]) => ({ t: `  ${k}!: ${v};`, o: -1 }));
      if (!safe && decl.length) L.splice(wi + 1, 0, ...decl, { t: '', o: -1 });
    }
    // funciones auxiliares guardadas en una const: su parámetro lleva tipo
    let auxPage = false;
    L.forEach(x => { x.t = x.t.replace(/^(\s*const \w+ = (?:async )?)(\w+) =>/, (m, a, p) => { if (p === 'async') return m; if (p === 'page') auxPage = true; return `${a}(${p}: ${p === 'page' ? 'Page' : NUM_PARAM.test(p) ? 'number' : 'string'}) =>`; }); });
    // Hooks y steps reciben el World como this
    let steps = false, needDT = false;
    L.forEach(x => {
      x.t = x.t.replace(/^(\s*)(Before|After)\((async )?function\s*\(([^)]*)\)/, (m, i, k, as, ps) => `${i}${k}(${as || ''}function (this: ${W}${ps.trim() ? ', ' + ps.trim() : ''})`);
      x.t = x.t.replace(/^(\s*)(Given|When|Then|And|But)\((['"`])(.*?)\3,\s*async function\s*\(([^)]*)\)/, (m, ind, kw, q, pat, ps) => {
        steps = true;
        const ph = pat.match(/\{(\w+)\}/g) || [];
        const args = ps.split(',').map(p => p.trim()).filter(Boolean).map((p, k) => /[:=]/.test(p) ? p : k >= ph.length && /:\s*$/.test(pat) ? (needDT = true, `${p}: DataTable`) : `${p}: ${/\{(int|float)\}/.test(ph[k] || '') ? 'number' : 'string'}`);
        return `${ind}${kw}(${q}${pat}${q}, async function (${[`this: ${W}`, ...args].join(', ')})`;
      });
    });
    if (needDT) L.forEach(x => { if (/from ['"]@cucumber\/cucumber['"]/.test(x.t)) x.t = addNames(x.t, ['DataTable']); });
    if ((steps || L.some(x => /^\s*import\s*\{[^}]*\b(Given|When|Then)\b[^}]*\}\s*from ['"]@cucumber/.test(x.t))) && wi < 0 && hasCuke && !safe) {
      let last = -1; L.forEach((x, i) => { if (/^\s*import\b/.test(x.t)) last = i; });
      L.splice(last + 1, 0, { t: `import { ${W} } from '../support/world';`, o: -1 });
    }
    // Page Objects: tipos en el constructor, campos declarados y parámetros de métodos
    const used = new Set(auxPage ? ['Page'] : []);
    for (let ci = 0; ci < L.length; ci++) {
      const cm = L[ci].t.match(/^(\s*)(export\s+)?class (\w+)\s*\{\s*$/); if (!cm) continue;
      let depth = 0, end = ci;
      for (let j = ci; j < L.length; j++) { for (const ch of L[j].t) { if (ch === '{') depth++; else if (ch === '}') depth--; } if (depth <= 0 && j > ci) { end = j; break; } end = j; }
      const body = L.slice(ci + 1, end + 1);
      const ctor = body.find(x => /(?:\[\[)?constructor(?:\]\])?\((\w+)\)/.test(x.t)); if (!ctor) continue;
      const P = ctor.t.match(/(?:\[\[)?constructor(?:\]\])?\((\w+)\)/)[1];
      ctor.t = ctor.t.replace(/((?:\[\[)?constructor(?:\]\])?)\((\w+)\)/, '$1($2: Page)'); used.add('Page'); used.add('Locator');
      const fields = {};
      body.forEach(x => {
        const m = x.t.match(/^\s*this\.(\w+)\s*=\s*(.+?);?\s*$/); if (!m || fields[m[1]]) return;
        const r = m[2].replace(/\[\[|\]\]/g, '');
        const ty = r === P ? 'Page' : new RegExp(`^(this\\.)?${P}\\b[\\s\\S]*(getBy\\w+|locator|frameLocator|filter|first|last|nth)\\(`).test(r) ? 'Locator'
          : (r.match(/^new (\w+)\(/) || [])[1] || (/^['"`]/.test(r) ? 'string' : /^\d/.test(r) ? 'number' : null);
        if (ty) { fields[m[1]] = ty; if (ty === 'Locator') used.add('Locator'); }
      });
      const ind = cm[1] + '  ';
      body.forEach(x => {
        x.t = x.t.replace(/^(\s+)(async\s+)?(?!constructor\b|if\b|for\b|while\b|switch\b|catch\b|function\b|return\b|await\b)(\w+)\(([^)]*)\)(\s*\{)/, (m, sp, as, nm, ps, br) => {
          if (sp !== ind || !ps.trim()) return m;
          const args = ps.split(',').map(p => p.trim()).map(p => /[:=]|^\[\[|^\{/.test(p) ? p : `${p}: ${NUM_PARAM.test(p) ? 'number' : 'string'}`);
          return `${sp}${as || ''}${nm}(${args.join(', ')})${br}`;
        });
      });
      const decl = Object.entries(fields).map(([k, v]) => ({ t: `${ind}readonly ${k}: ${v};`, o: -1 }));
      if (!safe && decl.length) { L.splice(ci + 1, 0, ...decl, { t: '', o: -1 }); ci += decl.length + 1; }
    }
    if (used.size) {
      const names = ['Page', 'Locator'].filter(n => used.has(n)).map(n => 'type ' + n);
      const pi = L.findIndex(x => /^\s*import\s*\{[^}]*\}\s*from ['"]@playwright\/test['"]/.test(x.t));
      if (pi >= 0) L[pi].t = addNames(L[pi].t, names);
      else if (!safe && !bare && !hasCuke) {
        for (const n of ['expect', 'test']) if (L.some(x => new RegExp(`(^|[^\\w.])${n}[.(]`).test(x.t))) names.unshift(n);   // si el fragmento también tiene un test
        const at = L.findIndex(x => x.t.trim() && !/^\s*\/\//.test(x.t));
        L.splice(Math.max(at, 0), 0, { t: `import { ${names.join(', ')} } from '@playwright/test';`, o: -1 }, { t: '', o: -1 });
      } else if (!safe && hasCuke && !L.some(x => /from ['"]@playwright\/test['"]/.test(x.t))) {
        let last = -1; L.forEach((x, i) => { if (/^\s*import\b/.test(x.t)) last = i; });
        L.splice(last + 1, 0, { t: `import { ${names.join(', ')} } from '@playwright/test';`, o: -1 });
      }
    }
    L.forEach(x => { x.t = fileRename(x.t); });
    return L;
  }
  const code = s => typeof s !== 'string' ? s : convert(s.split('\n').map((t, o) => ({ t, o })), false).map(x => x.t).join('\n').replace(/\ben JavaScript\b/g, 'en TypeScript');

  /* ---------- texto (HTML) ---------- */
  const dec = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  const enc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const proseTS = s => fileRename(s).replace(/(\s|>)\.js\b/g, '$1.ts').replace(/\ben JavaScript\b/g, 'en TypeScript');
  const proseJS = s => s.replace(/\.spec\.ts\b/g, '.spec.js')
    .replace(/playwright\.config\.ts\b/g, 'playwright.config.js').replace(/\ben TypeScript\b/g, 'en JavaScript');
  function prose(s) {
    if (typeof s !== 'string') return s;
    s = s.replace(isTS() ? /<!--js-->[\s\S]*?<!--\/js-->|<!--\/?ts-->/g : /<!--ts-->[\s\S]*?<!--\/ts-->|<!--\/?js-->/g, '');   // partes escritas solo para un lenguaje
    if (!isTS()) return proseJS(s);
    // los bloques <pre><code> se convierten como código; el resto como texto
    return s.split(/(<pre><code(?: class="[^"]*")?>[\s\S]*?<\/code><\/pre>)/).map((part, i) => {
      if (!(i % 2)) return proseTS(part);
      const m = part.match(/^(<pre><code(?: class="([^"]*)")?>)([\s\S]*?)(<\/code><\/pre>)$/);
      if (/gherkin/.test(m[2] || '') || /<[a-z]/i.test(m[3])) return proseTS(part);
      return m[1] + enc(code(dec(m[3]))) + m[4];
    }).join('');
  }

  /* ---------- vistas de secciones y preguntas ---------- */
  const CODE = new Set(['start', 'sol', 'starter']), KEEP = new Set(['h', 'a', 'id', 'type', 'app', 'name', 'dir', 'lang', 'q_', 'fixed', 'same']);
  const cache = { ts: new WeakMap(), js: new WeakMap() };
  function view(o, k) {
    if (typeof o === 'string') return CODE.has(k) ? (isTS() ? code(o) : o) : KEEP.has(k) ? o : prose(o);
    if (!o || typeof o !== 'object') return o;
    if (Array.isArray(o)) return o.map(x => view(x, k === 'opts' || k === 'reqs' ? '' : k));
    const c = cache[cur]; if (c.has(o)) return c.get(o);
    const out = { _raw: o }; c.set(o, out);
    for (const [key, v] of Object.entries(o)) {
      if (key === 'q') out.q = o.type === 'code' ? o.q : prose(v);
      else if (key === 'lines' || key === 'items') {
        if (!isTS() || o.lang === 'gherkin') { out[key] = v.map(x => isTS() ? x : proseJS(x)); continue; }
        const L = convert(v.map((t, i) => ({ t, o: i })), key === 'items', true);
        out[key] = L.map(x => x.t);
        if (L.length !== v.length || L.some((x, i) => x.o !== i)) out._map = L.map(x => x.o);
      }
      else if (key === 'code' && o.type === 'blanks') out.code = o.lang === 'gherkin' || !isTS() ? v : code(v);
      else if (key === 'files') out.files = v.map(f => { const c = x => isTS() && !f.name.endsWith('.feature') ? code(x) : x; return { ...f, start: c(f.start), sol: c(f.sol), label: label(f.name) }; });
      else if (typeof v === 'function') out[key] = v;
      else out[key] = view(v, key);
    }
    // "Línea 4" en la explicación sigue a la línea movida
    if (out._map && typeof out.why === 'string') out.why = out.why.replace(/([Ll]íneas?) ([\d, y]+)/g, (m, w, ns) => w + ' ' + ns.replace(/\d+/g, n => out._map.indexOf(+n - 1) + 1));
    return out;
  }
  // código inicial de un ejercicio en el otro lenguaje; f: posición del archivo, si tiene varios
  const otherStart = (q, f) => { const x = f === undefined ? q._raw.start : q._raw.files[f].start; return isTS() || f !== undefined && q._raw.files[f].name.endsWith('.feature') ? x : code(x); };
  const label = n => isTS() ? n.replace(/\.js$/, '.ts') : n;

  function set(l) { cur = l === 'js' ? 'js' : 'ts'; document.documentElement.dataset.lang = cur; }
  const name = () => isTS() ? 'TypeScript' : 'JavaScript';
  return { get: () => cur, set, isTS, name, code, prose, view, label, otherStart, convert };
})();
